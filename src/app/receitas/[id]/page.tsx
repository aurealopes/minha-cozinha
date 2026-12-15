import Link from "next/link";
import { notFound } from "next/navigation";
import { checkRecipe } from "@/lib/allergy/check";
import { getRecipe } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeWarning } from "@/components/recipe/allergy-ui";
import { IngredientList, StepList } from "@/components/recipe/recipe-body";
import { BackLink } from "@/components/back-link";
import { pantryKeys } from "@/lib/pantry";
import { ui } from "@/components/ui";
import { DeleteRecipe } from "./delete-recipe";

const ORIGIN_LABEL = {
  site: "Site",
  instagram: "Instagram",
  texto: "Texto colado",
  print: "Print",
  catalogo: "Receita do Minha Cozinha",
};

export default async function ReceitaPage({ params, searchParams }: PageProps<"/receitas/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const r = await requireRestrictions();
  const [recipe, pantry] = await Promise.all([getRecipe(id), pantryKeys()]);
  if (!recipe) notFound();

  // O aviso é calculado agora, com as restrições de hoje (não é gravado).
  const check = checkRecipe(recipe.ingredients, {
    allergens: r.allergens,
    otherAllergies: r.otherAllergies,
  });

  return (
    <main className={ui.page}>
      <BackLink href="/livro" label="Voltar ao meu livro" />

      {(sp.salva === "1" || sp.editada === "1") && (
        <p role="status" className="rounded-2xl bg-lime px-4 py-3 text-sm font-medium">
          {sp.salva === "1" ? "Receita salva no seu livro." : "Receita atualizada."}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <h1 className={ui.h1}>{recipe.title}</h1>
        <div className="flex flex-wrap gap-2">
          {recipe.totalMinutes && <span className={ui.tag}>{recipe.totalMinutes} min</span>}
          {recipe.servings && (
            <span className={ui.tag}>
              {recipe.servings} {recipe.servings === 1 ? "porção" : "porções"}
            </span>
          )}
          <span className={ui.tag}>{recipe.sourceName ?? ORIGIN_LABEL[recipe.origin]}</span>
        </div>
      </div>

      <RecipeWarning check={check} />

      <IngredientList ingredients={recipe.ingredients} checks={check.ingredients} pantry={pantry} />
      <StepList steps={recipe.steps} />

      {recipe.sourceUrl && (
        <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className={ui.link}>
          Ver a receita original
        </a>
      )}

      <div className="flex flex-col gap-3 border-t border-line pt-5">
        <Link href={`/receitas/${recipe.id}/editar`} className={ui.secondary}>
          Editar
        </Link>
        <DeleteRecipe id={recipe.id} />
      </div>
    </main>
  );
}
