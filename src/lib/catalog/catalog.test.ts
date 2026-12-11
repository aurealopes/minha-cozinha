import { describe, expect, it } from "vitest";
import { ALLERGEN_IDS } from "@/lib/allergy/allergens";
import { checkRecipe, matchDictionary } from "@/lib/allergy/check";
import { recipeDiet } from "@/lib/diet";
import { CATALOG, getCatalogRecipe } from "./index";

// Trava de qualidade do catálogo base (PRD R07): se alguém mexer numa receita
// e quebrar uma destas regras, o CI falha.

describe("catálogo base", () => {
  it("tem entre 30 e 50 receitas", () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(30);
    expect(CATALOG.length).toBeLessThanOrEqual(50);
  });

  it("slugs únicos e em formato de URL", () => {
    const slugs = CATALOG.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(CATALOG.map((r) => [r.slug, r] as const))("%s: até 40 min, completa", (_, r) => {
    expect(r.totalMinutes).toBeGreaterThan(0);
    expect(r.totalMinutes).toBeLessThanOrEqual(40);
    expect(r.servings).toBeGreaterThan(0);
    expect(r.meals.length).toBeGreaterThan(0);
    expect(r.ingredients.length).toBeGreaterThan(0);
    expect(r.steps.length).toBeGreaterThanOrEqual(2);
  });

  it.each(CATALOG.map((r) => [r.slug, r] as const))(
    "%s: todo ingrediente está no dicionário",
    (_, r) => {
      const unknown = r.ingredients.filter((i) => matchDictionary(i.name).length === 0).map((i) => i.name);
      expect(unknown).toEqual([]);
      // Para quem tem todas as alergias, nada pode ficar como "desconhecido".
      const check = checkRecipe(r.ingredients, { allergens: [...ALLERGEN_IDS], otherAllergies: [] });
      expect(check.hasUnknown).toBe(false);
    },
  );

  it("cobre os 11 alergênicos ao menos uma vez (para testar o filtro)", () => {
    const all = { allergens: [...ALLERGEN_IDS], otherAllergies: [] };
    const seen = new Set(CATALOG.flatMap((r) => checkRecipe(r.ingredients, all).allergens));
    expect([...seen].sort()).toEqual([...ALLERGEN_IDS].sort());
  });

  it("tem receitas sem nenhum dos 11 alergênicos e receitas veganas", () => {
    const all = { allergens: [...ALLERGEN_IDS], otherAllergies: [] };
    expect(CATALOG.filter((r) => checkRecipe(r.ingredients, all).severity === "nenhuma").length).toBeGreaterThanOrEqual(5);
    expect(CATALOG.filter((r) => recipeDiet(r.ingredients) === "vegana").length).toBeGreaterThanOrEqual(8);
  });

  it("acha receita pelo slug", () => {
    expect(getCatalogRecipe("frango-xadrez")?.title).toBe("Frango xadrez");
    expect(getCatalogRecipe("nao-existe")).toBeNull();
  });
});
