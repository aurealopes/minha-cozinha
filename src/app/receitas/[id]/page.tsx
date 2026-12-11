import Link from "next/link";
import { notFound } from "next/navigation";
import { checkRecipe } from "@/lib/allergy/check";
import { getRecipe } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { IngredientBadge, RecipeWarning } from "@/components/recipe/allergy-ui";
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
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  // O aviso é calculado agora, com as restrições de hoje (não é gravado).
  const check = checkRecipe(recipe.ingredients, {
    allergens: r.allergens,
    otherAllergies: r.otherAllergies,
  });

  return (
    <main className={ui.page}>
      <Link href="/livro" className={ui.link}>
        ← Meu livro
      </Link>

      {(sp.salva === "1" || sp.editada === "1") && (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          {sp.salva === "1" ? "Receita salva no seu livro." : "Receita atualizada."}
        </p>
      )}

      <h1 className={ui.h1}>{recipe.title}</h1>
      <p className={ui.small}>
        {[
          recipe.totalMinutes && `${recipe.totalMinutes} min`,
          recipe.servings && `${recipe.servings} ${recipe.servings === 1 ? "porção" : "porções"}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <RecipeWarning check={check} />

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

      {recipe.steps.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-medium">Modo de preparo</h2>
          <ol className="list-decimal space-y-2 pl-5">
            {recipe.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>
      )}

      <section className={ui.small}>
        Fonte: {recipe.sourceName ?? ORIGIN_LABEL[recipe.origin]}
        {recipe.sourceUrl && (
          <>
            {" · "}
            <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="underline">
              ver original
            </a>
          </>
        )}
      </section>

      <div className="flex flex-col gap-3">
        <Link href={`/receitas/${recipe.id}/editar`} className={ui.secondary}>
          Editar
        </Link>
        <DeleteRecipe id={recipe.id} />
      </div>
    </main>
  );
}
