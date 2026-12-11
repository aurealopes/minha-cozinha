"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { CATALOG_SOURCE_NAME, getCatalogRecipe } from "./index";

/**
 * Salva uma receita do catálogo no livro da pessoa (regra 5: só no clique).
 * O conteúdo vem do código, nunca do navegador. Não gasta crédito de IA.
 */
export async function saveCatalogRecipeAction(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const user = await getUser();
  if (!user) redirect(`/login?next=/catalogo/${encodeURIComponent(slug)}`);

  const recipe = getCatalogRecipe(slug);
  if (!recipe) redirect("/catalogo");

  const supabase = await createClient();

  // Já está no livro? Abre a que existe em vez de duplicar.
  const { data: existing } = await supabase
    .from("recipes")
    .select("id")
    .eq("catalog_slug", slug)
    .maybeSingle();
  if (existing) redirect(`/receitas/${existing.id}`);

  const { data: id, error } = await supabase.rpc("save_recipe", {
    p_recipe: {
      origin: "catalogo",
      catalog_slug: recipe.slug,
      source_url: null,
      source_name: CATALOG_SOURCE_NAME,
      title: recipe.title,
      servings: recipe.servings,
      total_minutes: recipe.totalMinutes,
      steps: recipe.steps,
    },
    p_ingredients: recipe.ingredients.map((i) => ({
      raw_text: i.rawText,
      name: i.name,
      quantity: i.quantity,
      unit: i.unit,
    })),
  });
  if (error || !id) {
    // 23505: salvou em outra aba ao mesmo tempo. A receita já está no livro.
    if (error?.code === "23505") redirect("/livro");
    console.error("[catalogo] salvar", error?.code, error?.message);
    throw new Error("Não deu para salvar a receita. Tente de novo.");
  }
  revalidatePath("/livro");
  revalidatePath("/catalogo");
  redirect(`/receitas/${id}?salva=1`);
}
