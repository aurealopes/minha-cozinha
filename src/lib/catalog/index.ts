import { CATALOG } from "./recipes";
import type { CatalogRecipe } from "./types";

export { CATALOG };
export * from "./types";

const BY_SLUG = new Map(CATALOG.map((r) => [r.slug, r]));

export function getCatalogRecipe(slug: string): CatalogRecipe | null {
  return BY_SLUG.get(slug) ?? null;
}

/** Fonte mostrada no livro para receitas que vieram do catálogo. */
export const CATALOG_SOURCE_NAME = "Receita do Minha Cozinha";
