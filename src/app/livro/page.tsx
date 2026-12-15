import Link from "next/link";
import { applyFilters, parseFilters, type FilteredRow } from "@/lib/filters";
import { listRecipes, type Recipe } from "@/lib/recipes";
import { pantryKeys } from "@/lib/pantry";
import { requireRestrictions } from "@/lib/restrictions";
import { Badges } from "@/components/recipe/recipe-badges";
import { CoverageLine, FilterPanel } from "@/components/filters/filter-panel";
import { BackLink } from "@/components/back-link";
import { RecipeList, RecipeRow } from "@/components/recipe/recipe-list";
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
      <div className="flex items-center gap-3">
        <BackLink href="/" label="Voltar ao início" />
        <h1 className={`${ui.h1} flex-1`}>Meu livro</h1>
      </div>
      <div className="flex gap-2">
        <Link href="/importar" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-lime hover:bg-primary-hover">
          + Importar
        </Link>
        <Link href="/catalogo" className="rounded-full bg-sage px-4 py-2 text-sm font-medium hover:bg-line">
          Ver o catálogo
        </Link>
      </div>

      {sp.excluida === "1" && (
        <p role="status" className="text-sm text-primary">
          Receita excluída.
        </p>
      )}

      {recipes.length === 0 ? (
        <div className={`${ui.card} flex flex-col gap-3 text-center`}>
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
                <Link href="/livro" className="font-medium text-primary underline underline-offset-4">
                  limpar
                </Link>
              </>
            )}
          </p>
          {shown.length > 0 && (
            <RecipeList>
              {shown.map(({ item: rec, check, diet, coverage }: FilteredRow<Recipe>) => (
                <RecipeRow
                  key={rec.id}
                  href={`/receitas/${rec.id}`}
                  title={rec.title}
                  meta={[rec.totalMinutes && `${rec.totalMinutes} min`, rec.sourceName].filter(Boolean).join(" · ")}
                  badges={<Badges check={check} diet={diet} />}
                  extra={<CoverageLine coverage={coverage} />}
                />
              ))}
            </RecipeList>
          )}
        </>
      )}
    </main>
  );
}
