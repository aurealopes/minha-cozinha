import Link from "next/link";
import { checkRecipe } from "@/lib/allergy/check";
import { normalize } from "@/lib/allergy/normalize";
import { CATALOG, MEAL_LABEL, type CatalogRecipe } from "@/lib/catalog";
import { recipeDiet } from "@/lib/diet";
import { savedCatalogSlugs } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeBadge } from "@/components/recipe/allergy-ui";
import { DietBadge } from "@/components/catalog/diet-badge";
import { ui } from "@/components/ui";

const TIMES = [20, 40] as const;

export default async function CatalogoPage({ searchParams }: PageProps<"/catalogo">) {
  const sp = await searchParams;
  const r = await requireRestrictions();
  const saved = await savedCatalogSlugs();
  const restrictions = { allergens: r.allergens, otherAllergies: r.otherAllergies };

  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const max = sp.ate === "20" ? 20 : 40;
  const nq = normalize(q);
  const matches = (rec: CatalogRecipe) =>
    !nq ||
    normalize(rec.title).includes(nq) ||
    rec.ingredients.some((i) => normalize(i.rawText).includes(nq));

  const rows = CATALOG.filter((rec) => rec.totalMinutes <= max && matches(rec)).map((rec) => ({
    rec,
    check: checkRecipe(rec.ingredients, restrictions),
    diet: recipeDiet(rec.ingredients),
  }));
  // Quem tem alergia vê primeiro o que pode comer; o resto fica separado, com o aviso.
  const ok = rows.filter((x) => x.check.severity !== "bloqueio");
  const blocked = rows.filter((x) => x.check.severity === "bloqueio");

  const href = (params: Record<string, string>) => {
    const u = new URLSearchParams({ ...(q ? { q } : {}), ...(max === 20 ? { ate: "20" } : {}), ...params });
    const s = u.toString();
    return s ? `/catalogo?${s}` : "/catalogo";
  };

  const list = (items: typeof rows) => (
    <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
      {items.map(({ rec, check, diet }) => (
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

      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar por nome ou ingrediente" className={ui.input} aria-label="Buscar no catálogo" />
        {max === 20 && <input type="hidden" name="ate" value="20" />}
        <button className={`${ui.secondary} px-4`}>Buscar</button>
      </form>

      <nav className="flex gap-2" aria-label="Tempo máximo">
        {TIMES.map((t) => (
          <Link
            key={t}
            href={href(t === 20 ? { ate: "20" } : { ate: "40" })}
            aria-current={max === t ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm ${
              max === t
                ? "border-foreground bg-foreground text-background"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            Até {t} min
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className={ui.lead}>
          Nada encontrado.{" "}
          <Link href="/catalogo" className="underline">
            Limpar busca
          </Link>
        </p>
      ) : (
        <>
          {list(ok)}
          {blocked.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-medium">Com ingredientes que você marcou como alergia ({blocked.length})</h2>
              <p className={ui.small}>Essas receitas nunca aparecem como sugestão para você.</p>
              {list(blocked)}
            </section>
          )}
        </>
      )}
    </main>
  );
}
