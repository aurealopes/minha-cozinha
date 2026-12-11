import Link from "next/link";
import { applyFilters, parseFilters, type FilteredRow } from "@/lib/filters";
import { listRecipes, type Recipe } from "@/lib/recipes";
import { pantryKeys } from "@/lib/pantry";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeBadge } from "@/components/recipe/allergy-ui";
import { DietBadge } from "@/components/catalog/diet-badge";
import { CoverageLine, FilterPanel } from "@/components/filters/filter-panel";
import { ui } from "@/components/ui";

export default async function LivroPage({ searchParams }: PageProps<"/livro">) {
  const sp = await searchParams;
  // Livro: sem filtro de refeição (receita importada não tem essa informação).
  const f = { ...parseFilters(sp), refeicao: null };
  const r = await requireRestrictions();
  const recipes = await listRecipes();
  // No livro as receitas da pessoa nunca somem: as com alergênico vão para o fim, com aviso.
  const pantry = f.tenho ? await pantryKeys() : [];
  const { ok, blocked } = applyFilters(recipes, f, { allergens: r.allergens, otherAllergies: r.otherAllergies }, pantry);
  const shown = [...ok, ...blocked];

  return (
    <main className={ui.page}>
      <Link href="/" className={ui.link}>
        ← Início
      </Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className={ui.h1}>Meu livro</h1>
        <span className="flex gap-2">
          <Link href="/catalogo" className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium dark:border-zinc-700">
            Catálogo
          </Link>
          <Link href="/importar" className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background">
            + Importar
          </Link>
        </span>
      </div>

      {sp.excluida === "1" && (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          Receita excluída.
        </p>
      )}

      {recipes.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-zinc-300 p-6 text-center dark:border-zinc-700">
          <p className={ui.lead}>Seu livro ainda está vazio.</p>
          <p className={ui.small}>
            Comece pelas receitas do catálogo ou importe uma do Instagram, de um site, de um texto ou de um print.
          </p>
          <Link href="/catalogo" className={ui.primary}>
            Ver o catálogo
          </Link>
          <Link href="/importar" className={ui.secondary}>
            Importar receita
          </Link>
        </div>
      ) : (
        <>
          <FilterPanel base="/livro" f={f} showMeal={false} placeholder="Buscar por nome ou ingrediente" />
          <p className={ui.small} role="status">
            {shown.length} de {recipes.length} {recipes.length === 1 ? "receita" : "receitas"}
            {shown.length === 0 && (
              <>
                {" · "}
                <Link href="/livro" className="underline">
                  limpar
                </Link>
              </>
            )}
          </p>
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {shown.map(({ item: rec, check, diet, coverage }: FilteredRow<Recipe>) => {
              return (
                <li key={rec.id}>
                  <Link href={`/receitas/${rec.id}`} className="flex flex-col gap-1 py-3">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-medium">{rec.title}</span>
                      <span className="flex flex-wrap justify-end gap-1">
                        <RecipeBadge check={check} />
                        <DietBadge diet={diet} />
                      </span>
                    </span>
                    <span className={ui.small}>
                      {[rec.totalMinutes && `${rec.totalMinutes} min`, rec.sourceName]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <CoverageLine coverage={coverage} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
