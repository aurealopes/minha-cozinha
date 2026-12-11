"use server";

import { redirect } from "next/navigation";
import { listRecipes } from "@/lib/recipes";
import { listPantry } from "@/lib/pantry";
import { pantryKey } from "@/lib/pantry/match";
import { getRestrictions } from "@/lib/restrictions";
import { createClient, getUser } from "@/lib/supabase/server";
import { AgentError, askAgent } from "./ai";
import { buildCandidates, type Profile } from "./candidates";
import { requestSchema, type Suggestion } from "./schema";
import { buildSources } from "./sources";
import { fallback, validate } from "./validate";

export type SuggestResult =
  | { status: "ok"; eventId: number | null; suggestions: Suggestion[]; mode: "ia" | "regra"; creditsLeft: number | null }
  | { status: "vazio"; message: string; creditsLeft: number | null }
  | { status: "erro"; message: string; creditsLeft: number | null };

/**
 * "O que cozinho hoje?": regra → Sonnet → validador.
 * 1 crédito por pedido (e por "mostrar outras"), só quando a IA respondeu.
 */
export async function suggestAction(input: unknown): Promise<SuggestResult> {
  const user = await getUser();
  if (!user) redirect("/login?next=/hoje");
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { status: "erro", message: "Escolha a refeição e o tempo.", creditsLeft: null };
  const req = parsed.data;

  const r = await getRestrictions();
  if (!r?.confirmedAt) redirect("/comecar");
  const profile: Profile = {
    restrictions: { allergens: r.allergens, otherAllergies: r.otherAllergies },
    diet: r.diet,
    dislikes: r.dislikes,
  };

  const supabase = await createClient();
  const [recipes, pantry, credits] = await Promise.all([listRecipes(), listPantry(), supabase.rpc("credits_left")]);
  const creditsLeft = typeof credits.data === "number" ? credits.data : null;
  const tenho = pantry.filter((i) => i.status === "tenho");

  const candidates = buildCandidates(buildSources(recipes), profile, tenho.map((i) => pantryKey(i.name)), req);

  async function log(mode: "ia" | "regra" | "nenhuma", suggestions: Suggestion[]) {
    const { data, error } = await supabase
      .from("suggestion_events")
      .insert({
        meal: req.meal,
        minutes: req.minutes,
        mode,
        options: suggestions.map((s) => ({ id: s.id, origin: s.origin, title: s.title, reason: s.reason })),
      })
      .select("id")
      .single();
    if (error) console.error("[agente] evento", error.code, error.message);
    return (data?.id as number | undefined) ?? null;
  }

  // Nada seguro com esse tempo: avisa, sem gastar crédito (PRD R08).
  if (candidates.length === 0) {
    await log("nenhuma", []);
    return {
      status: "vazio",
      message:
        req.exclude.length > 0
          ? "Não tenho outras opções seguras com esse tempo. Tente aumentar o tempo ou outra refeição."
          : "Não achei uma opção segura para você com esse tempo. Tente aumentar o tempo ou outra refeição.",
      creditsLeft,
    };
  }

  // Sem crédito: ainda mostra as melhores pela regra, sem IA.
  if (creditsLeft !== null && creditsLeft < 1) {
    const suggestions = fallback(candidates);
    return { status: "ok", eventId: await log("regra", suggestions), suggestions, mode: "regra", creditsLeft: 0 };
  }

  let suggestions: Suggestion[] = [];
  let mode: "ia" | "regra" = "ia";
  let left = creditsLeft;
  try {
    const output = await askAgent(candidates, req, tenho.map((i) => i.name));
    suggestions = validate(output, candidates, profile);
    const { data: after, error } = await supabase.rpc("consume_credit", { p_action: "sugestao" });
    if (error) console.error("[agente] consumir crédito", error.code, error.message);
    else left = after as number;
  } catch (e) {
    if (!(e instanceof AgentError)) throw e;
  }
  // IA falhou ou o validador reprovou tudo: as melhores pela regra.
  if (suggestions.length === 0) {
    suggestions = fallback(candidates);
    mode = "regra";
  }
  return { status: "ok", eventId: await log(mode, suggestions), suggestions, mode, creditsLeft: left };
}

/** "Quero esta": marca a escolha (métrica) e abre a receita. */
export async function chooseAction(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login?next=/hoje");
  const eventId = Number(formData.get("evento"));
  const chosen = Number(formData.get("posicao"));
  const href = String(formData.get("href") ?? "");
  // Só abre caminhos internos do app.
  const safeHref = /^\/(receitas\/[0-9a-f-]{36}|catalogo\/[a-z0-9-]+)$/.test(href) ? href : "/livro";
  if (Number.isInteger(eventId) && eventId > 0 && [0, 1, 2].includes(chosen)) {
    const supabase = await createClient();
    const { error } = await supabase.from("suggestion_events").update({ chosen }).eq("id", eventId);
    if (error) console.error("[agente] escolha", error.code, error.message);
  }
  redirect(safeHref);
}
