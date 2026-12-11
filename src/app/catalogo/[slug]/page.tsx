import Link from "next/link";
import { notFound } from "next/navigation";
import { checkRecipe } from "@/lib/allergy/check";
import { CATALOG_SOURCE_NAME, MEAL_LABEL, getCatalogRecipe } from "@/lib/catalog";
import { saveCatalogRecipeAction } from "@/lib/catalog/actions";
import { recipeDiet } from "@/lib/diet";
import { savedCatalogSlugs } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { IngredientBadge, RecipeWarning } from "@/components/recipe/allergy-ui";
import { DietBadge } from "@/components/catalog/diet-badge";
import { SubmitButton } from "@/components/submit-button";
import { ui } from "@/components/ui";

export default async function CatalogoReceitaPage({ params }: PageProps<"/catalogo/[slug]">) {
  const { slug } = await params;
  const recipe = getCatalogRecipe(slug);
  if (!recipe) notFound();

  const r = await requireRestrictions();
  const savedId = (await savedCatalogSlugs()).get(recipe.slug);
  const check = checkRecipe(recipe.ingredients, { allergens: r.allergens, otherAllergies: r.otherAllergies });

  return (
    <main className={ui.page}>
      <Link href="/catalogo" className={ui.link}>
        ← Catálogo
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className={ui.h1}>{recipe.title}</h1>
        <p className={ui.lead}>{recipe.summary}</p>
        <p className={`${ui.small} flex flex-wrap items-center gap-2`}>
          <span>
            {[
              `${recipe.totalMinutes} min`,
              `${recipe.servings} ${recipe.servings === 1 ? "porção" : "porções"}`,
              recipe.meals.map((m) => MEAL_LABEL[m]).join(", "),
            ].join(" · ")}
          </span>
          <DietBadge diet={recipeDiet(recipe.ingredients)} />
        </p>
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

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Ingredientes</h2>
        <ul className="flex flex-col gap-2">
          {recipe.ingredients.map((ing, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span>{ing.rawText}</span>
              <IngredientBadge check={check.ingredients[i]} />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-medium">Modo de preparo</h2>
        <ol className="list-decimal space-y-2 pl-5">
          {recipe.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </section>

      <p className={ui.small}>
        {CATALOG_SOURCE_NAME}. Texto escrito pelo projeto, com ajuda de IA; tempos e quantidades são uma
        referência.
      </p>
    </main>
  );
}
