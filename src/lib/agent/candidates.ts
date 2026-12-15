import { checkRecipe, type RecipeCheck, type Restrictions } from "@/lib/allergy/check";
import { normalize } from "@/lib/allergy/normalize";
import type { Meal } from "@/lib/catalog/types";
import { dietConflicts, type Diet } from "@/lib/diet";
import { coverage, type Coverage, type PantryKey } from "@/lib/pantry/match";

// Etapa 1 do agente, só regra (ADR 001, seção 5): tira tudo que não é seguro ou
// não cabe, e pontua o resto pela despensa. O modelo só vê o que sobrou daqui.

export type Source = {
  /** "livro:<uuid>", "catalogo:<slug>" ou "site:<url>": o id que o modelo devolve. */
  id: string;
  origin: "livro" | "catalogo" | "site";
  title: string;
  totalMinutes: number | null;
  meals?: Meal[];
  ingredients: { name: string; rawText?: string; dictionaryId?: string | null }[];
  href: string;
};

export type Profile = {
  restrictions: Restrictions;
  diet: Diet | null;
  dislikes: string[];
};

export type Candidate = Source & { check: RecipeCheck; coverage: Coverage; score: number; noTime: boolean };

export type Request = { meal: Meal; minutes: number; exclude: string[] };

/** Termo de "não gosto de" aparece em algum ingrediente (palavra inteira). */
export function hasDislike(src: Source, dislikes: string[]) {
  const terms = dislikes.map(normalize).filter(Boolean);
  if (terms.length === 0) return false;
  return src.ingredients.some((i) => {
    const t = ` ${normalize(`${i.name} ${i.rawText ?? ""}`)} `;
    return terms.some((term) => t.includes(` ${term} `) || t.includes(` ${term}s `));
  });
}

/** A MESMA checagem do validador: segura para a pessoa e dentro das regras dela. */
export function passesRules(src: Source, p: Profile): { ok: boolean; check: RecipeCheck } {
  const check = checkRecipe(src.ingredients, p.restrictions);
  const ok =
    check.safeForSuggestion && dietConflicts(src.ingredients, p.diet).length === 0 && !hasDislike(src, p.dislikes);
  return { ok, check };
}

/**
 * Candidatos para o modelo, já filtrados e ordenados. Receita do livro sem tempo
 * informado só entra se faltar opção com tempo (e vai marcada).
 */
export function buildCandidates(
  sources: Source[],
  p: Profile,
  pantry: PantryKey[],
  req: Request,
  max = 12,
): Candidate[] {
  const excluded = new Set(req.exclude);
  const all: Candidate[] = [];
  for (const src of sources) {
    if (excluded.has(src.id)) continue;
    if (src.totalMinutes !== null && src.totalMinutes > req.minutes) continue;
    // Refeição: só o catálogo sabe. Receita do livro vale para qualquer refeição.
    if (src.meals && !src.meals.includes(req.meal)) continue;
    const { ok, check } = passesRules(src, p);
    if (!ok) continue;
    const cov = coverage(src.ingredients, pantry);
    // Despensa pesa mais; livro da pessoa ganha um empurrão (PRD R06: priorizar o livro).
    const score = cov.ratio * 10 - cov.missing.length * 0.5 + (src.origin === "livro" ? 1.5 : 0);
    all.push({ ...src, check, coverage: cov, score, noTime: src.totalMinutes === null });
  }
  all.sort((a, b) => b.score - a.score);
  const timed = all.filter((c) => !c.noTime);
  const untimed = all.filter((c) => c.noTime);
  return [...timed, ...(timed.length < 3 ? untimed : [])].slice(0, max);
}
