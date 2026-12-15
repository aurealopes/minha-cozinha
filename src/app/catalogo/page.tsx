import Link from "next/link";
import { CATALOG, MEAL_LABEL, type CatalogRecipe } from "@/lib/catalog";
import { applyFilters, parseFilters, type FilteredRow } from "@/lib/filters";
import { savedCatalogSlugs } from "@/lib/recipes";
import { pantryKeys } from "@/lib/pantry";
import { requireRestrictions } from "@/lib/restrictions";
import { BlockedToggle, CoverageLine, FilterPanel } from "@/components/filters/filter-panel";
import { BackLink } from "@/components/back-link";
import { RecipeList, RecipeRow } from "@/components/recipe/recipe-list";
import { Badges } from "@/components/recipe/recipe-badges";
import { ui } from "@/components/ui";

export default async function CatalogoPage({ searchParams }: PageProps<"/catalogo">) {
  const f = parseFilters(await searchParams);
  const r = await requireRestrictions();
  const saved = await savedCatalogSlugs();
  const pantry = f.tenho ? await pantryKeys() : [];
  const { ok, hiddenBlocked, blockedShown } = applyFilters(
    CATALOG,
    f,
    { allergens: r.allergens, otherAllergies: r.otherAllergies },
    pantry,
  );

  const list = (items: FilteredRow<CatalogRecipe>[]) => (
    <RecipeList>
      {items.map(({ item: rec, check, diet, coverage }) => (
        <RecipeRow
          key={rec.slug}
          href={`/catalogo/${rec.slug}`}
          title={rec.title}
          meta={[`${rec.totalMinutes} min`, rec.meals.map((m) => MEAL_LABEL[m]).join(", "), saved.has(rec.slug) && "no seu livro"]
            .filter(Boolean)
            .join(" · ")}
          badges={<Badges check={check} diet={diet} />}
          extra={<CoverageLine coverage={coverage} />}
        />
      ))}
    </RecipeList>
  );

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <BackLink href="/" label="Voltar ao início" />
        <h1 className={ui.h1}>Catálogo</h1>
      </div>
      <div className="flex flex-col gap-1">
        <p className={ui.small}>
          {CATALOG.length} receitas de até 40 minutos, escritas pelo Minha Cozinha. Salve as que quiser no seu livro.
        </p>
      </div>

      <FilterPanel base="/catalogo" f={f} showMeal placeholder="Buscar por nome ou ingrediente" />

      <p className={ui.small} role="status">
        {ok.length} {ok.length === 1 ? "receita" : "receitas"}
        {f.tenho && pantry.length === 0 && (
          <>
            {" · "}
            <Link href="/despensa" className="font-medium text-primary underline underline-offset-4">
              sua despensa está vazia
            </Link>
          </>
        )}
      </p>
      {ok.length === 0 ? (
        <p className={ui.lead}>
          Nada com esses filtros.{" "}
          <Link href="/catalogo" className="font-medium text-primary underline underline-offset-4">
            Limpar tudo
          </Link>
        </p>
      ) : (
        list(ok)
      )}

      <BlockedToggle base="/catalogo" f={f} hidden={hiddenBlocked} />
      {blockedShown.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className={ui.h2}>Com ingredientes que você marcou como alergia ({blockedShown.length})</h2>
          <p className={ui.small}>Essas receitas nunca aparecem como sugestão para você.</p>
          {list(blockedShown)}
        </section>
      )}
    </main>
  );
}
