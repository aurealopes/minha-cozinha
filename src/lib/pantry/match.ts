import { matchDictionary } from "@/lib/allergy/check";
import { normalize, singularVariants } from "@/lib/allergy/normalize";

// Casamento despensa ↔ ingrediente da receita. Regra em código, sem IA.
// O dicionário agrupa itens parecidos ("folhas" = alface, espinafre, couve...),
// então o grupo sozinho não basta: alface na despensa não pode contar como espinafre.
// Por isso a regra é: mesmo grupo do dicionário E nome que se contém
// ("frango" ↔ "peito de frango"), ou grupo em que qualquer nome serve (SINONIMOS).

/** Grupos em que todos os nomes são o mesmo ingrediente na prática. */
const SINONIMOS = new Set(["frango", "ovo", "leite", "manteiga", "mandioca", "alho", "sal", "acucar", "agua"]);

/** Básicos que contam como "tem" para todo mundo (plano do bloco 2). */
const BASICOS_IDS = new Set(["sal", "agua", "acucar", "oleo"]);
const BASICOS_NOMES = ["pimenta do reino", "pimenta"].map(normalize);

export type PantryKey = { key: string; ids: string[]; tokens: string[] };

function tokens(text: string) {
  return normalize(text).split(" ").filter((t) => t && !["de", "da", "do", "e", "em"].includes(t));
}

function tokenEq(a: string, b: string) {
  return a === b || singularVariants(a).includes(b) || singularVariants(b).includes(a);
}

/** Todas as palavras de `small` aparecem em `big`. */
function contained(small: string[], big: string[]) {
  return small.length > 0 && small.every((s) => big.some((b) => tokenEq(s, b)));
}

/** Chave usada para guardar e comparar um item da despensa. */
export function pantryKey(name: string): PantryKey {
  return { key: normalize(name), ids: matchDictionary(name).map((e) => e.id), tokens: tokens(name) };
}

export function isBasic(name: string) {
  const ids = matchDictionary(name).map((e) => e.id);
  if (ids.length > 0 && ids.every((id) => BASICOS_IDS.has(id))) return true;
  return BASICOS_NOMES.includes(normalize(name));
}

/** O item da despensa serve para este ingrediente? */
export function itemMatches(item: PantryKey, ingredientName: string): boolean {
  const ing = pantryKey(ingredientName);
  const overlap = contained(item.tokens, ing.tokens) || contained(ing.tokens, item.tokens);
  if (item.ids.length > 0 && ing.ids.length > 0) {
    const shared = item.ids.filter((id) => ing.ids.includes(id));
    if (shared.length === 0) return false; // "leite" não serve para "leite de coco"
    return overlap || shared.some((id) => SINONIMOS.has(id));
  }
  return overlap;
}

export type Coverage = {
  /** Ingredientes que a pessoa tem (sem contar os básicos). */
  have: string[];
  /** Ingredientes que faltam. */
  missing: string[];
  /** have / (have + missing), de 0 a 1. Receita só com básicos = 1. */
  ratio: number;
};

/** Quanto da receita a pessoa já tem em casa. */
export function coverage(ingredients: { name: string; rawText?: string }[], pantry: PantryKey[]): Coverage {
  const have: string[] = [];
  const missing: string[] = [];
  for (const ing of ingredients) {
    if (isBasic(ing.name)) continue;
    const label = ing.name;
    if (pantry.some((p) => itemMatches(p, ing.name))) have.push(label);
    else missing.push(label);
  }
  const total = have.length + missing.length;
  return { have, missing, ratio: total === 0 ? 1 : have.length / total };
}
