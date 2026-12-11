import "server-only";
import { CATALOG } from "@/lib/catalog";
import type { Recipe } from "@/lib/recipes";
import type { Source } from "./candidates";

/** Livro + catálogo. Receita do catálogo já salva aparece uma vez só, como do livro. */
export function buildSources(recipes: Recipe[]): Source[] {
  const saved = new Set(recipes.map((r) => r.catalogSlug).filter(Boolean));
  const livro: Source[] = recipes.map((r) => ({
    id: `livro:${r.id}`,
    origin: "livro",
    title: r.title,
    totalMinutes: r.totalMinutes,
    // Receita salva do catálogo mantém a refeição de lá.
    meals: r.catalogSlug ? CATALOG.find((c) => c.slug === r.catalogSlug)?.meals : undefined,
    ingredients: r.ingredients,
    href: `/receitas/${r.id}`,
  }));
  const catalogo: Source[] = CATALOG.filter((c) => !saved.has(c.slug)).map((c) => ({
    id: `catalogo:${c.slug}`,
    origin: "catalogo",
    title: c.title,
    totalMinutes: c.totalMinutes,
    meals: c.meals,
    ingredients: c.ingredients,
    href: `/catalogo/${c.slug}`,
  }));
  return [...livro, ...catalogo];
}
