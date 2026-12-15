import Link from "next/link";
import { notFound } from "next/navigation";
import { checkRecipe } from "@/lib/allergy/check";
import { CATALOG_SOURCE_NAME, MEAL_LABEL, getCatalogRecipe } from "@/lib/catalog";
import { saveCatalogRecipeAction } from "@/lib/catalog/actions";
import { recipeDiet } from "@/lib/diet";
import { savedCatalogSlugs } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeWarning } from "@/components/recipe/allergy-ui";
import { IngredientList, StepList } from "@/components/recipe/recipe-body";
import { BackLink } from "@/components/back-link";
import { pantryKeys } from "@/lib/pantry";
import { DietBadge } from "@/components/catalog/diet-badge";
import { SubmitButton } from "@/components/submit-button";
import { ui } from "@/components/ui";

export default async function CatalogoReceitaPage({ params }: PageProps<"/catalogo/[slug]">) {
  const { slug } = await params;
  const recipe = getCatalogRecipe(slug);
  if (!recipe) notFound();

  const r = await requireRestrictions();
  const [saved, pantry] = await Promise.all([savedCatalogSlugs(), pantryKeys()]);
  const savedId = saved.get(recipe.slug);
  const check = checkRecipe(recipe.ingredients, { allergens: r.allergens, otherAllergies: r.otherAllergies });

  return (
    <main className={ui.page}>
      <BackLink href="/catalogo" label="Voltar ao catálogo" />

      <div className="flex flex-col gap-2">
        <h1 className={ui.h1}>{recipe.title}</h1>
        <p className={ui.lead}>{recipe.summary}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className={ui.tag}>{recipe.totalMinutes} min</span>
          <span className={ui.tag}>
            {recipe.servings} {recipe.servings === 1 ? "porção" : "porções"}
          </span>
          <span className={ui.tag}>{recipe.meals.map((m) => MEAL_LABEL[m]).join(", ")}</span>
          <DietBadge diet={recipeDiet(recipe.ingredients)} />
        </div>
      </div>

      <RecipeWarning check={check} />

      {savedId ? (
        <Link href={`/receitas/${savedId}`} className={ui.secondary}>
          Já está no seu livro · abrir
        </Link>
      ) : (
        <form action={saveCatalogRecipeAction}>
          <input type="hidden" name="slug" value={recipe.slug} />
          <SubmitButton className={`${ui.primary} w-full`} pendingText="Salvando…">
            Salvar no meu livro
          </SubmitButton>
        </form>
      )}

      <IngredientList ingredients={recipe.ingredients} checks={check.ingredients} pantry={pantry} />
      <StepList steps={recipe.steps} />

      <p className={ui.small}>
        {CATALOG_SOURCE_NAME}. Texto escrito pelo projeto, com ajuda de IA; tempos e quantidades são uma
        referência.
      </p>
    </main>
  );
}
