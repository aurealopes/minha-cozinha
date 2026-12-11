"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { ExtractError, extractRecipe, type ExtractInput } from "./extract";
import { FetchError, fetchPage } from "./fetch-page";
import { findJsonLdRecipe, htmlToText, jsonLdToText, metaContent, parseShortcode } from "./html";
import { getInstagramCaption } from "./instagram";
import { saveSchema, type Draft, type Origin, type SaveInput } from "./schema";

type ErrorState = { status: "error"; message: string; offerFallback: boolean; creditsLeft?: number };

export type ExtractState =
  | { status: "idle" }
  | ErrorState
  | { status: "draft"; draft: Draft; creditsLeft: number };

const MAX_TEXT = 15_000;
const MAX_IMAGE_BYTES = 3_000_000;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

type Source = {
  origin: Origin;
  input: ExtractInput;
  sourceUrl: string | null;
  sourceName: string | null;
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function logEvent(supabase: Supabase, kind: Origin, outcome: string, started: number) {
  const { error } = await supabase
    .from("import_events")
    .insert({ kind, outcome, ms: Date.now() - started });
  if (error) console.error("[import] evento", error.code, error.message);
}

function fail(message: string, offerFallback = false): ErrorState {
  return { status: "error", message, offerFallback };
}

/** Lê o link, o texto colado ou o print. Não chama IA nem cobra crédito. */
async function readSource(formData: FormData): Promise<Source | ErrorState> {
  const mode = String(formData.get("modo") ?? "link");

  if (mode === "texto") {
    const text = String(formData.get("texto") ?? "").trim();
    if (text.length < 30) return fail("Cole o texto da receita (ingredientes e modo de preparo).");
    return {
      origin: "texto",
      input: { kind: "text", text: text.slice(0, MAX_TEXT) },
      sourceUrl: null,
      sourceName: String(formData.get("fonte") ?? "").trim().slice(0, 200) || null,
    };
  }

  if (mode === "print") {
    const file = formData.get("imagem");
    if (!(file instanceof File) || file.size === 0) return fail("Escolha o print do post.");
    if (file.size > MAX_IMAGE_BYTES) return fail("Imagem grande demais. Tente um print menor.");
    const mediaType = IMAGE_TYPES.find((t) => t === file.type);
    if (!mediaType) return fail("Use uma imagem JPG, PNG ou WebP.");
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    // A imagem não é guardada: vai para a IA e é descartada (LGPD e custo).
    return {
      origin: "print",
      input: { kind: "image", mediaType, base64 },
      sourceUrl: null,
      sourceName: String(formData.get("fonte") ?? "").trim().slice(0, 200) || null,
    };
  }

  const raw = String(formData.get("link") ?? "").trim();
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail("Cole um link completo, começando com https://");
  }

  const shortcode = /(^|\.)instagram\.com$|(^|\.)instagr\.am$/.test(url.hostname)
    ? parseShortcode(url.toString())
    : null;
  if (/(^|\.)instagram\.com$/.test(url.hostname) && !shortcode) {
    return fail("Esse link do Instagram não é de um post ou reel.");
  }

  if (shortcode) {
    const r = await getInstagramCaption(shortcode);
    if (!r.ok) {
      return fail(
        r.reason === "sem_legenda"
          ? "Esse post não tem a receita na legenda. Cole o texto ou mande um print."
          : "O Instagram não deixou ler esse post agora. Cole a legenda ou mande um print.",
        true,
      );
    }
    return {
      origin: "instagram",
      input: { kind: "text", text: r.caption.slice(0, MAX_TEXT) },
      sourceUrl: `https://www.instagram.com/p/${shortcode}/`,
      sourceName: r.author ? `@${r.author}` : "Instagram",
    };
  }

  let page;
  try {
    page = await fetchPage(url.toString());
  } catch (e) {
    if (e instanceof FetchError) return fail(e.message);
    console.error("[import] site", String(e));
    return fail("Não consegui abrir esse site. Cole o texto da receita.", true);
  }
  if (page.status >= 400) return fail("O site não deixou ler a página. Cole o texto da receita.", true);

  const ld = findJsonLdRecipe(page.html);
  const text = ld ? jsonLdToText(ld) : htmlToText(page.html, MAX_TEXT);
  if (text.length < 100) return fail("Não achei uma receita nessa página. Cole o texto.", true);

  const siteName = metaContent(page.html, "og:site_name") ?? new URL(page.finalUrl).hostname.replace(/^www\./, "");
  return {
    origin: "site",
    input: { kind: "text", text },
    sourceUrl: page.finalUrl,
    sourceName: siteName,
  };
}

/** Passo 1 da importação: lê a fonte, extrai com IA e devolve um rascunho para revisão. */
export async function extractAction(_prev: ExtractState, formData: FormData): Promise<ExtractState> {
  const user = await getUser();
  if (!user) redirect("/login?next=/importar");
  const supabase = await createClient();
  const started = Date.now();

  const { data: left, error: creditsError } = await supabase.rpc("credits_left");
  if (creditsError) {
    console.error("[import] créditos", creditsError.code, creditsError.message);
    return fail("Não deu para conferir seus créditos agora. Tente de novo.");
  }
  if ((left ?? 0) < 1) {
    return { ...fail("Você usou os 20 créditos de IA de hoje. Eles voltam à meia-noite."), creditsLeft: 0 };
  }

  const source = await readSource(formData);
  if ("status" in source) {
    const mode = String(formData.get("modo") ?? "link");
    if (mode === "link") {
      const kind = /instagr(am\.com|\.am)/.test(String(formData.get("link") ?? "")) ? "instagram" : "site";
      await logEvent(supabase, kind, "leitura_falhou", started);
    }
    return source;
  }

  let extraction;
  try {
    extraction = await extractRecipe(source.input);
  } catch (e) {
    await logEvent(supabase, source.origin, "ia_erro", started);
    if (e instanceof ExtractError) return fail(e.message, source.origin !== "texto");
    console.error("[import] extração", String(e));
    return fail("Algo deu errado na leitura. Tente de novo.");
  }

  // Cobra só depois que a IA respondeu.
  const { data: remaining, error: consumeError } = await supabase.rpc("consume_credit", {
    p_action: "importar",
  });
  if (consumeError) console.error("[import] consumo", consumeError.code, consumeError.message);

  if (!extraction.e_receita || extraction.ingredientes.length === 0) {
    await logEvent(supabase, source.origin, "nao_receita", started);
    return {
      ...fail("Não encontrei uma receita aí. Cole o texto ou mande um print do post.", true),
      creditsLeft: typeof remaining === "number" ? remaining : undefined,
    };
  }

  await logEvent(supabase, source.origin, extraction.faltando.length ? "incompleta" : "ok", started);

  return {
    status: "draft",
    creditsLeft: typeof remaining === "number" ? remaining : Math.max(0, Number(left) - 1),
    draft: {
      origin: source.origin,
      sourceUrl: source.sourceUrl,
      sourceName: source.sourceName,
      title: extraction.titulo,
      servings: extraction.porcoes && extraction.porcoes > 0 ? extraction.porcoes : null,
      totalMinutes:
        extraction.tempo_total_min && extraction.tempo_total_min > 0 ? extraction.tempo_total_min : null,
      ingredients: extraction.ingredientes.map((i) => ({
        rawText: i.texto,
        name: i.nome,
        quantity: i.quantidade,
        unit: i.unidade,
      })),
      steps: extraction.preparo,
      missing: extraction.faltando,
    },
  };
}

export type SaveResult = { ok: false; message: string };

/** Passo 2: só roda no clique em "Salvar no livro" (regra 5). Revalida tudo no servidor. */
export async function saveRecipeAction(input: SaveInput): Promise<SaveResult | void> {
  const user = await getUser();
  if (!user) redirect("/login?next=/importar");

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Confira os campos." };
  }
  const r = parsed.data;
  if (r.origin === "catalogo") return { ok: false, message: "Origem inválida." };

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("save_recipe", {
    p_recipe: {
      origin: r.origin,
      source_url: r.sourceUrl,
      source_name: r.sourceName,
      title: r.title,
      servings: r.servings,
      total_minutes: r.totalMinutes,
      steps: r.steps,
    },
    p_ingredients: r.ingredients.map((i) => ({
      raw_text: i.rawText,
      name: i.name,
      quantity: i.quantity,
      unit: i.unit,
    })),
  });
  if (error || !id) {
    console.error("[import] salvar", error?.code, error?.message);
    return { ok: false, message: "Não deu para salvar. Tente de novo." };
  }
  revalidatePath("/livro");
  redirect(`/receitas/${id}?salva=1`);
}
