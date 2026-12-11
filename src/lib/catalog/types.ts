// Catálogo base do R1 (PRD R07, decisão 7): receitas escritas pelo projeto,
// sem copiar texto ou foto de sites. Fica em código, versionado como o dicionário.
// Os alergênicos NÃO são marcados aqui: saem do dicionário, pela mesma checkRecipe
// usada no livro. O teste do catálogo garante que todo ingrediente é reconhecido.

export const MEALS = ["cafe", "almoco", "jantar", "lanche"] as const;
export type Meal = (typeof MEALS)[number];

export const MEAL_LABEL: Record<Meal, string> = {
  cafe: "Café da manhã",
  almoco: "Almoço",
  jantar: "Jantar",
  lanche: "Lanche",
};

export type CatalogIngredient = {
  /** Linha como aparece na receita, com quantidade. */
  rawText: string;
  /** Nome que casa com o dicionário (ex.: "peito de frango"). */
  name: string;
  quantity: number | null;
  unit: string | null;
};

export type CatalogRecipe = {
  slug: string;
  title: string;
  /** Uma frase sobre o prato. */
  summary: string;
  meals: Meal[];
  totalMinutes: number;
  servings: number;
  ingredients: CatalogIngredient[];
  steps: string[];
};

/** Atalho para escrever ingredientes: i("2 ovos", "ovo", 2). */
export function i(rawText: string, name: string, quantity: number | null = null, unit: string | null = null): CatalogIngredient {
  return { rawText, name, quantity, unit };
}
