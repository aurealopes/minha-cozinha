"use server";

import { redirect } from "next/navigation";
import { buildCandidates } from "@/lib/agent/candidates";
import { loadProfile } from "@/lib/agent/profile";
import { requestSchema, type Suggestion } from "@/lib/agent/schema";
import { fallback } from "@/lib/agent/validate";
import { fetchPage } from "@/lib/import/fetch-page";
import { findJsonLdRecipe } from "@/lib/import/html";
import { listPantry } from "@/lib/pantry";
import { pantryKey } from "@/lib/pantry/match";
import { createClient, getUser } from "@/lib/supabase/server";
import { buildQuery, pickLinks, siteOf, toSiteSource } from "./recipes";
import { SiteSearchError, searchRecipeLinks } from "./search";

const COST = 2;

export type SiteSearchResult =
  | { status: "ok"; suggestions: Suggestion[]; creditsLeft: number | null }
  | { status: "vazio" | "erro"; message: string; creditsLeft: number | null };

/**
 * Fallback do "O que cozinho hoje?" (ADR 001, seção 4): 1 busca nos sites da
 * lista → leitura por JSON-LD → as MESMAS regras do agente (alergia, dieta,
 * não gosto, tempo). 2 créditos, cobrados só se aparecer alguma opção.
 */
export async function searchSitesAction(input: unknown): Promise<SiteSearchResult> {
  const user = await getUser();
  if (!user) redirect("/login?next=/hoje");
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { status: "erro", message: "Escolha a refeição e o tempo.", creditsLeft: null };
  const req = { ...parsed.data, exclude: [] };
  const profile = await loadProfile();

  const supabase = await createClient();
  const [pantry, credits] = await Promise.all([listPantry(), supabase.rpc("credits_left")]);
  let creditsLeft = typeof credits.data === "number" ? credits.data : null;
  if (creditsLeft !== null && creditsLeft < COST) {
    return { status: "erro", message: `A busca em sites usa ${COST} créditos, e os de hoje acabaram.`, creditsLeft };
  }

  const query = buildQuery(req, profile);
  let links: string[];
  try {
    links = pickLinks(await searchRecipeLinks(query));
  } catch (e) {
    if (e instanceof SiteSearchError) return { status: "erro", message: e.message, creditsLeft };
    throw e;
  }

  // Lê cada página no servidor. Sem JSON-LD, a receita não entra: não
  // adivinhamos ingrediente em texto solto.
  const pages = await Promise.allSettled(
    links.map(async (url) => {
      const page = await fetchPage(url);
      if (page.status >= 400 || !siteOf(page.finalUrl)) return null;
      const recipe = findJsonLdRecipe(page.html);
      return recipe ? toSiteSource(page.finalUrl, recipe) : null;
    }),
  );
  const sources = pages.flatMap((p) => (p.status === "fulfilled" && p.value ? [p.value] : []));
  const tenho = pantry.filter((i) => i.status === "tenho").map((i) => pantryKey(i.name));
  const suggestions = fallback(buildCandidates(sources, profile, tenho, req));

  let charged = false;
  if (suggestions.length > 0) {
    const { data, error } = await supabase.rpc("consume_credit", { p_action: "fallback_sites" });
    if (error) console.error("[sites] consumir crédito", error.code, error.message);
    else {
      charged = true;
      creditsLeft = data as number;
    }
  }

  const { error } = await supabase.from("site_search_events").insert({
    meal: req.meal,
    minutes: req.minutes,
    query,
    links: links.length,
    readable: sources.length,
    options: suggestions.map((s) => ({ id: s.id, title: s.title, href: s.href })),
    charged,
  });
  if (error) console.error("[sites] evento", error.code, error.message);

  if (suggestions.length === 0) {
    return {
      status: "vazio",
      message:
        links.length === 0
          ? "A busca não trouxe receitas desses sites agora. Nada foi cobrado."
          : "Achei receitas, mas nenhuma é segura para você ou cabe no tempo. Nada foi cobrado.",
      creditsLeft,
    };
  }
  return { status: "ok", suggestions, creditsLeft };
}
