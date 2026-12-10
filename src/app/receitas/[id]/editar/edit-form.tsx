"use client";

import { useRouter } from "next/navigation";
import type { Restrictions } from "@/lib/allergy/check";
import type { SaveInput } from "@/lib/import/schema";
import type { Recipe } from "@/lib/recipes";
import { updateRecipeAction } from "@/lib/recipes/actions";
import { RecipeForm } from "@/components/recipe/recipe-form";

export function EditForm({ recipe, restrictions }: { recipe: Recipe; restrictions: Restrictions }) {
  const router = useRouter();
  return (
    <RecipeForm
      draft={{
        origin: recipe.origin,
        sourceUrl: recipe.sourceUrl,
        sourceName: recipe.sourceName,
        title: recipe.title,
        servings: recipe.servings,
        totalMinutes: recipe.totalMinutes,
        ingredients: recipe.ingredients.map((i) => ({
          rawText: i.rawText,
          name: i.name,
          quantity: i.quantity,
          unit: i.unit,
        })),
        steps: recipe.steps,
        missing: [],
      }}
      restrictions={restrictions}
      onSubmit={(input: SaveInput) => updateRecipeAction(recipe.id, input)}
      submitLabel="Salvar alterações"
      secondary={{ label: "Cancelar", onClick: () => router.push(`/receitas/${recipe.id}`) }}
    />
  );
}
