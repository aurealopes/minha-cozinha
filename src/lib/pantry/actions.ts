"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalize } from "@/lib/allergy/normalize";
import { createClient, getUser } from "@/lib/supabase/server";
import { ReadError, readPantry, type ReadInput } from "./ai";
import { confirmSchema, type ConfirmInput, type PantryStatus, type Proposal } from "./schema";

const MAX_TEXT = 500;
const MAX_IMAGE_BYTES = 3_000_000;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type ReadState =
  | { status: "idle" }
  | { status: "error"; message: string; creditsLeft?: number }
  | { status: "proposal"; kind: "texto" | "foto"; items: Proposal; creditsLeft: number | null };

const fail = (message: string, creditsLeft?: number): ReadState => ({ status: "error", message, creditsLeft });

/** Limpa o nome que veio da IA ou da pessoa: espaços, tamanho, primeira letra minúscula. */
function cleanName(name: string) {
  const n = name.trim().replace(/\s+/g, " ").slice(0, 80);
  return n.charAt(0).toLowerCase() + n.slice(1);
}

/** Passo 1: interpreta texto (0 crédito) ou foto (1 crédito) e devolve uma proposta. Não grava nada. */
export async function readPantryAction(_prev: ReadState, formData: FormData): Promise<ReadState> {
  const user = await getUser();
  if (!user) redirect("/login?next=/despensa");
  const supabase = await createClient();
  const kind = formData.get("modo") === "foto" ? "foto" : "texto";

  let input: ReadInput;
  let creditsLeft: number | null = null;
  if (kind === "texto") {
    const text = String(formData.get("texto") ?? "").trim();
    if (text.length < 2) return fail("Escreva o que comprou ou o que acabou.");
    if (text.length > MAX_TEXT) return fail(`Texto longo demais. Use até ${MAX_TEXT} caracteres.`);
    input = { kind: "texto", text };
  } else {
    const { data: left, error } = await supabase.rpc("credits_left");
    if (error) {
      console.error("[despensa] créditos", error.code, error.message);
      return fail("Não deu para conferir seus créditos agora. Tente de novo.");
    }
    if ((left as number) < 1) return fail("Seus créditos de hoje acabaram. Eles voltam à meia-noite.", 0);
    creditsLeft = left as number;
    const file = formData.get("imagem");
    if (!(file instanceof File) || file.size === 0) return fail("Escolha a foto.", creditsLeft);
    if (file.size > MAX_IMAGE_BYTES) return fail("Foto grande demais. Tente de novo.", creditsLeft);
    const mediaType = IMAGE_TYPES.find((t) => t === file.type);
    if (!mediaType) return fail("Use uma foto JPG, PNG ou WebP.", creditsLeft);
    // A foto não é guardada: vai para a IA e é descartada (LGPD e custo).
    input = { kind: "foto", mediaType, base64: Buffer.from(await file.arrayBuffer()).toString("base64") };
  }

  let reading;
  try {
    reading = await readPantry(input);
  } catch (e) {
    if (e instanceof ReadError) return fail(e.message, creditsLeft ?? undefined);
    throw e;
  }

  if (kind === "foto") {
    const { data: after, error } = await supabase.rpc("consume_credit", { p_action: "foto_despensa" });
    if (error) console.error("[despensa] consumir crédito", error.code, error.message);
    else creditsLeft = after as number;
  }

  const seen = new Set<string>();
  const items: Proposal = [];
  for (const it of reading.itens) {
    const name = cleanName(it.nome);
    const key = normalize(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    items.push({ name, status: kind === "foto" ? "tenho" : it.acao });
  }
  if (items.length === 0) {
    return fail(
      kind === "foto"
        ? "Não reconheci ingredientes na foto. Tente mais de perto ou escreva o que comprou."
        : "Não entendi nenhum ingrediente. Ex.: \"acabou o leite, comprei frango e tomate\".",
      creditsLeft ?? undefined,
    );
  }
  return { status: "proposal", kind, items: items.slice(0, 100), creditsLeft };
}

export type ConfirmResult = { ok: false; message: string } | { ok: true; saved: number };

/** Passo 2: só roda no clique em "Confirmar" (regra 5). Revalida tudo no servidor. */
export async function confirmPantryAction(input: ConfirmInput): Promise<ConfirmResult> {
  const user = await getUser();
  if (!user) redirect("/login?next=/despensa");
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Confira os itens." };
  const { kind, recognized, edited, items } = parsed.data;

  // Último estado vence quando o mesmo item aparece duas vezes.
  const rows = new Map<string, { name: string; name_key: string; status: PantryStatus }>();
  for (const it of items) {
    const name = cleanName(it.name);
    const key = normalize(name).slice(0, 80);
    if (key) rows.set(key, { name, name_key: key, status: it.status });
  }

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("pantry_items").upsert(
    [...rows.values()].map((r) => ({ ...r, user_id: user.sub, updated_at: now })),
    { onConflict: "user_id,name_key" },
  );
  if (error) {
    console.error("[despensa] salvar", error.code, error.message);
    return {
      ok: false,
      message: error.message.includes("despensa cheia")
        ? "Sua despensa chegou a 300 itens. Apague alguns antes de adicionar mais."
        : "Não deu para salvar. Tente de novo.",
    };
  }
  const { error: evError } = await supabase
    .from("pantry_events")
    .insert({ kind, recognized, confirmed: rows.size, edited });
  if (evError) console.error("[despensa] evento", evError.code, evError.message);

  revalidatePath("/despensa");
  return { ok: true, saved: rows.size };
}

/** Troca um item entre "tenho" e "acabou" (um toque, sem IA). */
export async function toggleItemAction(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login?next=/despensa");
  const id = Number(formData.get("id"));
  const status = formData.get("status") === "acabou" ? "acabou" : "tenho";
  if (!Number.isInteger(id) || id <= 0) return;
  const supabase = await createClient();
  const { error } = await supabase
    .from("pantry_items")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error("[despensa] trocar", error.code, error.message);
  revalidatePath("/despensa");
}

export async function deleteItemAction(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login?next=/despensa");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const supabase = await createClient();
  const { error } = await supabase.from("pantry_items").delete().eq("id", id);
  if (error) console.error("[despensa] apagar", error.code, error.message);
  revalidatePath("/despensa");
}
