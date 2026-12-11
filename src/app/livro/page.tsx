import Link from "next/link";
import { checkRecipe } from "@/lib/allergy/check";
import { listRecipes } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { RecipeBadge } from "@/components/recipe/allergy-ui";
import { ui } from "@/components/ui";

export default async function LivroPage({ searchParams }: PageProps<"/livro">) {
  const sp = await searchParams;
  const r = await requireRestrictions();
  const recipes = await listRecipes();
  const restrictions = { allergens: r.allergens, otherAllergies: r.otherAllergies };
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const shown = q
    ? recipes.filter(
        (rec) =>
          rec.title.toLowerCase().includes(q) ||
          rec.ingredients.some((i) => i.rawText.toLowerCase().includes(q)),
      )
    : recipes;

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
          <form className="flex gap-2" role="search">
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nome ou ingrediente"
              className={ui.input}
              aria-label="Buscar receitas"
            />
            <button className={`${ui.secondary} px-4`}>Buscar</button>
          </form>
          {q && (
            <p className={ui.small}>
              {shown.length} {shown.length === 1 ? "receita" : "receitas"} para &quot;{q}&quot; ·{" "}
              <Link href="/livro" className="underline">
                limpar
              </Link>
            </p>
          )}
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {shown.map((rec) => {
              const check = checkRecipe(rec.ingredients, restrictions);
              return (
                <li key={rec.id}>
                  <Link href={`/receitas/${rec.id}`} className="flex flex-col gap-1 py-3">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-medium">{rec.title}</span>
                      <RecipeBadge check={check} />
                    </span>
                    <span className={ui.small}>
                      {[rec.totalMinutes && `${rec.totalMinutes} min`, rec.sourceName]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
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
