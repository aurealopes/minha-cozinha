import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Recipe = {
  id: string;
  origin: "site" | "instagram" | "texto" | "print";
  sourceUrl: string | null;
  sourceName: string | null;
  title: string;
  servings: number | null;
  totalMinutes: number | null;
  steps: string[];
  createdAt: string;
  ingredients: { rawText: string; name: string; dictionaryId: string | null }[];
};

/** Uma receita da pessoa logada (o RLS garante que é dela), ou null. */
export async function getRecipe(id: string): Promise<Recipe | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, origin, source_url, source_name, title, servings, total_minutes, steps, created_at, recipe_ingredients(raw_text, name, dictionary_id, position)",
    )
    .eq("id", id)
    .order("position", { referencedTable: "recipe_ingredients" })
    .maybeSingle();
  if (error) throw new Error(`Não deu para ler a receita: ${error.message}`);
  if (!data) return null;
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
    ingredients: (data.recipe_ingredients ?? []).map(
      (i: { raw_text: string; name: string; dictionary_id: string | null }) => ({
        rawText: i.raw_text,
        name: i.name,
        dictionaryId: i.dictionary_id,
      }),
    ),
  };
}
