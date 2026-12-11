import { matchDictionary } from "@/lib/allergy/check";
import { DICTIONARY } from "@/lib/allergy/dictionary";
import { normalize } from "@/lib/allergy/normalize";

// Dieta vegetariana ou vegana (preferência do R02). É preferência, não segurança:
// tira a receita da sugestão, mas não mostra aviso vermelho. Regra em código,
// a partir do dicionário de ingredientes. Ingrediente fora do dicionário não conta.

export type Diet = "vegetariana" | "vegana";

/** Itens do dicionário que são carne, ave, peixe ou frutos do mar. */
const MEAT = new Set([
  "frango",
  "carne-bovina",
  "carne-suina",
  "outras-carnes",
  "embutidos",
  "moluscos",
  "peixe",
  "crustaceos",
  "molho-ingles",
  "gelatina",
]);

/** Nomes que caem num grupo sem carne, mas são de origem animal. */
const MEAT_NAMES = ["caldo de galinha", "caldo de carne", "banha", "banha de porco"].map(normalize);

/** Derivados animais (fora da dieta vegana): tudo que tem leite ou ovo, mais o mel. */
const DERIVED = new Set([
  ...DICTIONARY.filter((e) => e.allergens.some((a) => a === "leite" || a === "lactose" || a === "ovo")).map(
    (e) => e.id,
  ),
  "mel",
]);

export type DietIngredient = { name: string; rawText?: string };

function hasName(text: string, names: string[]) {
  const t = ` ${normalize(text)} `;
  return names.some((n) => t.includes(` ${n} `));
}

/** O que, nesta receita, não cabe na dieta. Vazio = cabe. */
export function dietConflicts(ingredients: DietIngredient[], diet: Diet | null): string[] {
  if (!diet) return [];
  const out: string[] = [];
  for (const ing of ingredients) {
    const texts = [ing.name, ing.rawText ?? ""].filter((t) => t.trim());
    const ids = new Set(texts.flatMap((t) => matchDictionary(t).map((e) => e.id)));
    const meat = [...ids].some((id) => MEAT.has(id)) || texts.some((t) => hasName(t, MEAT_NAMES));
    const derived = [...ids].some((id) => DERIVED.has(id));
    if (meat || (diet === "vegana" && derived)) out.push(ing.rawText || ing.name);
  }
  return out;
}

/** A dieta mais restrita em que a receita cabe. */
export function recipeDiet(ingredients: DietIngredient[]): Diet | null {
  if (dietConflicts(ingredients, "vegana").length === 0) return "vegana";
  if (dietConflicts(ingredients, "vegetariana").length === 0) return "vegetariana";
  return null;
}
