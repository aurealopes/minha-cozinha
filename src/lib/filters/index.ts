import { checkRecipe, matchDictionary, type RecipeCheck, type Restrictions } from "@/lib/allergy/check";
import { normalize } from "@/lib/allergy/normalize";
import { MEALS, type Meal } from "@/lib/catalog/types";
import { dietConflicts, recipeDiet, type Diet } from "@/lib/diet";
import { coverage, type Coverage, type PantryKey } from "@/lib/pantry/match";

// Filtros do catálogo e do livro. Tudo por regra, a partir do dicionário: nada de IA.
// O estado mora na URL (?refeicao=almoco&tempo=30...), para funcionar sem JavaScript
// e para o "voltar" do iPhone manter o filtro.

export const TIMES = ["15", "20", "30", "40", "mais40"] as const;
export type TimeFilter = (typeof TIMES)[number];
export const TIME_LABEL: Record<TimeFilter, string> = {
  "15": "Até 15 min",
  "20": "Até 20 min",
  "30": "Até 30 min",
  "40": "Até 40 min",
  mais40: "+40 min",
};

export const PROTEINS = ["frango", "carne", "peixe", "ovo", "whey", "vegetal"] as const;
export type Protein = (typeof PROTEINS)[number];
export const PROTEIN_LABEL: Record<Protein, string> = {
  frango: "Frango",
  carne: "Carne",
  peixe: "Peixe e frutos do mar",
  ovo: "Ovo",
  whey: "Whey",
  vegetal: "Só vegetal",
};

/** Itens do dicionário que contam como cada proteína. */
const PROTEIN_ENTRIES: Record<Exclude<Protein, "vegetal">, string[]> = {
  frango: ["frango"],
  carne: ["carne-bovina", "carne-suina", "outras-carnes", "embutidos"],
  peixe: ["peixe", "crustaceos", "moluscos"],
  ovo: ["ovo"],
  whey: ["soro-de-leite"],
};

export const DIETS = ["vegetariana", "vegana"] as const;

export type Filters = {
  q: string;
  refeicao: Meal | null;
  tempo: TimeFilter | null;
  proteina: Protein | null;
  dieta: Diet | null;
  /** Mostrar também as receitas com alergênicos da pessoa (ficam separadas, com aviso). */
  todas: boolean;
  /** Ordenar pelo que a pessoa tem na despensa. */
  tenho: boolean;
};

type SearchParams = Record<string, string | string[] | undefined>;

function one<T extends string>(sp: SearchParams, key: string, allowed: readonly T[]): T | null {
  const v = sp[key];
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

export function parseFilters(sp: SearchParams): Filters {
  return {
    q: typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "",
    refeicao: one(sp, "refeicao", MEALS),
    tempo: one(sp, "tempo", TIMES),
    proteina: one(sp, "proteina", PROTEINS),
    dieta: one(sp, "dieta", DIETS),
    todas: sp.todas === "1",
    tenho: sp.tenho === "1",
  };
}

/** Quantos filtros (fora a busca) estão ligados. */
export function activeCount(f: Filters) {
  return [f.refeicao, f.tempo, f.proteina, f.dieta].filter(Boolean).length;
}

/** URL com um filtro trocado (null desliga). */
export function filterHref(base: string, f: Filters, change: Partial<Filters>) {
  const n = { ...f, ...change };
  const p = new URLSearchParams();
  if (n.q) p.set("q", n.q);
  if (n.refeicao) p.set("refeicao", n.refeicao);
  if (n.tempo) p.set("tempo", n.tempo);
  if (n.proteina) p.set("proteina", n.proteina);
  if (n.dieta) p.set("dieta", n.dieta);
  if (n.todas) p.set("todas", "1");
  if (n.tenho) p.set("tenho", "1");
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

export type Filterable = {
  title: string;
  totalMinutes: number | null;
  ingredients: { name: string; rawText?: string; dictionaryId?: string | null }[];
  /** Só o catálogo tem refeição. Receita sem refeição não passa no filtro de refeição. */
  meals?: Meal[];
};

/** Proteínas da receita, pelo dicionário. "vegetal" = nenhuma proteína animal da lista. */
export function recipeProteins(r: Filterable): Protein[] {
  const ids = new Set(
    r.ingredients.flatMap((i) =>
      [i.name, i.rawText ?? "", i.dictionaryId ?? ""].flatMap((t) => (t ? matchDictionary(t).map((e) => e.id) : [])),
    ),
  );
  const found = (Object.keys(PROTEIN_ENTRIES) as Exclude<Protein, "vegetal">[]).filter((p) =>
    PROTEIN_ENTRIES[p].some((id) => ids.has(id)),
  );
  // Caldo de carne/galinha também tira do "só vegetal".
  if (found.length === 0 && dietConflicts(r.ingredients, "vegetariana").length === 0) return ["vegetal"];
  return found;
}

function matchesTime(minutes: number | null, t: TimeFilter | null) {
  if (!t) return true;
  if (minutes === null) return false;
  return t === "mais40" ? minutes > 40 : minutes <= Number(t);
}

export type FilteredRow<T> = { item: T; check: RecipeCheck; diet: Diet | null; coverage: Coverage | null };

/**
 * Aplica os filtros. Devolve as receitas que a pessoa pode comer e, separadas,
 * as que têm alergênico dela (só preenchidas quando `todas` está ligado ou ela não tem alergia).
 */
export function applyFilters<T extends Filterable>(
  items: T[],
  f: Filters,
  restrictions: Restrictions,
  /** Itens "tenho" da despensa. Só usados com o filtro "Usa o que tenho". */
  pantry: PantryKey[] = [],
) {
  const nq = normalize(f.q);
  const rows: FilteredRow<T>[] = items
    .filter(
      (r) =>
        (!nq ||
          normalize(r.title).includes(nq) ||
          r.ingredients.some((i) => normalize(i.rawText || i.name).includes(nq))) &&
        (!f.refeicao || (r.meals ?? []).includes(f.refeicao)) &&
        matchesTime(r.totalMinutes, f.tempo) &&
        (!f.proteina || recipeProteins(r).includes(f.proteina)) &&
        (!f.dieta || dietConflicts(r.ingredients, f.dieta).length === 0),
    )
    .map((item) => ({
      item,
      check: checkRecipe(item.ingredients, restrictions),
      diet: recipeDiet(item.ingredients),
      coverage: f.tenho ? coverage(item.ingredients, pantry) : null,
    }));
  // "Usa o que tenho": quem usa mais da despensa (e falta menos) vem primeiro.
  if (f.tenho) {
    rows.sort(
      (a, b) =>
        b.coverage!.ratio - a.coverage!.ratio || a.coverage!.missing.length - b.coverage!.missing.length,
    );
  }

  const ok = rows.filter((x) => x.check.severity !== "bloqueio");
  const blocked = rows.filter((x) => x.check.severity === "bloqueio");
  return { ok, blocked, hiddenBlocked: f.todas ? 0 : blocked.length, blockedShown: f.todas ? blocked : [] };
}
