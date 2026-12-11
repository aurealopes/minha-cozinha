import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { RecipeOrigin } from "@/lib/import/schema";

export type RecipeIngredient = {
  rawText: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  dictionaryId: string | null;
};

export type Recipe = {
  id: string;
  origin: RecipeOrigin;
  sourceUrl: string | null;
  sourceName: string | null;
  title: string;
  servings: number | null;
  totalMinutes: number | null;
  steps: string[];
  createdAt: string;
  /** Receita que veio do catálogo base (null para as importadas). */
  catalogSlug: string | null;
  ingredients: RecipeIngredient[];
};

type Row = {
  id: string;
  origin: RecipeOrigin;
  source_url: string | null;
  source_name: string | null;
  title: string;
  servings: number | null;
  total_minutes: number | null;
  steps: string[] | null;
  created_at: string;
  catalog_slug: string | null;
  recipe_ingredients:
    | { raw_text: string; name: string; quantity: number | string | null; unit: string | null; dictionary_id: string | null }[]
    | null;
};

const SELECT =
  "id, origin, source_url, source_name, title, servings, total_minutes, steps, created_at, catalog_slug, recipe_ingredients(raw_text, name, quantity, unit, dictionary_id, position)";

function toRecipe(data: Row): Recipe {
  return {
    id: data.id,
    origin: data.origin,
    sourceUrl: data.source_url,
    sourceName: data.source_name,
    title: data.title,
    servings: data.servings,
    totalMinutes: data.total_minutes,
    steps: data.steps ?? [],
    createdAt: data.created_at,
    catalogSlug: data.catalog_slug,
    ingredients: (data.recipe_ingredients ?? []).map((i) => ({
      rawText: i.raw_text,
      name: i.name,
      quantity: i.quantity === null ? null : Number(i.quantity),
      unit: i.unit,
      dictionaryId: i.dictionary_id,
    })),
  };
}

export function isRecipeId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

/** Uma receita da pessoa logada (o RLS garante que é dela), ou null. */
export async function getRecipe(id: string): Promise<Recipe | null> {
  if (!isRecipeId(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(SELECT)
    .eq("id", id)
    .order("position", { referencedTable: "recipe_ingredients" })
    .maybeSingle();
  if (error) throw new Error(`Não deu para ler a receita: ${error.message}`);
  return data ? toRecipe(data as Row) : null;
}

/** Livro da pessoa, mais recentes primeiro. */
export async function listRecipes(): Promise<Recipe[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .order("position", { referencedTable: "recipe_ingredients" })
    .limit(500);
  if (error) throw new Error(`Não deu para ler o livro: ${error.message}`);
  return ((data ?? []) as Row[]).map(toRecipe);
}

/** Slug do catálogo → id da receita no livro, para as que a pessoa já salvou. */
export async function savedCatalogSlugs(): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select("id, catalog_slug")
    .not("catalog_slug", "is", null)
    .limit(500);
  if (error) throw new Error(`Não deu para ler o livro: ${error.message}`);
  return new Map((data ?? []).map((r) => [r.catalog_slug as string, r.id as string]));
}
