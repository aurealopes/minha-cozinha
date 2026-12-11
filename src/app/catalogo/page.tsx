import Link from "next/link";
import { CATALOG, MEAL_LABEL, type CatalogRecipe } from "@/lib/catalog";
import { applyFilters, parseFilters, type FilteredRow } from "@/lib/filters";
import { savedCatalogSlugs } from "@/lib/recipes";
import { pantryKeys } from "@/lib/pantry";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeBadge } from "@/components/recipe/allergy-ui";
import { DietBadge } from "@/components/catalog/diet-badge";
import { BlockedToggle, CoverageLine, FilterPanel } from "@/components/filters/filter-panel";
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
    <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
      {items.map(({ item: rec, check, diet, coverage }) => (
        <li key={rec.slug}>
          <Link href={`/catalogo/${rec.slug}`} className="flex flex-col gap-1 py-3">
            <span className="flex items-start justify-between gap-3">
              <span className="font-medium">{rec.title}</span>
              <span className="flex flex-wrap justify-end gap-1">
                <RecipeBadge check={check} />
                <DietBadge diet={diet} />
              </span>
            </span>
            <span className={ui.small}>
              {[`${rec.totalMinutes} min`, rec.meals.map((m) => MEAL_LABEL[m]).join(", "), saved.has(rec.slug) && "no seu livro"]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <CoverageLine coverage={coverage} />
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <main className={ui.page}>
      <Link href="/" className={ui.link}>
        ← Início
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Catálogo</h1>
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
            <Link href="/despensa" className="underline">
              sua despensa está vazia
            </Link>
          </>
        )}
      </p>
      {ok.length === 0 ? (
        <p className={ui.lead}>
          Nada com esses filtros.{" "}
          <Link href="/catalogo" className="underline">
            Limpar tudo
          </Link>
        </p>
      ) : (
        list(ok)
      )}

      <BlockedToggle base="/catalogo" f={f} hidden={hiddenBlocked} />
      {blockedShown.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-medium">Com ingredientes que você marcou como alergia ({blockedShown.length})</h2>
          <p className={ui.small}>Essas receitas nunca aparecem como sugestão para você.</p>
          {list(blockedShown)}
        </section>
      )}
    </main>
  );
}
