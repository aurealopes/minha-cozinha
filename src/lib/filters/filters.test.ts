import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/catalog";
import { applyFilters, filterHref, parseFilters, recipeProteins } from "./index";

const none = { allergens: [], otherAllergies: [] };
const slug = (x: { item: { slug: string } }) => x.item.slug;

describe("filtros", () => {
  it("lê a URL e ignora valor inválido", () => {
    const f = parseFilters({ refeicao: "almoco", tempo: "99", proteina: "whey", dieta: "vegana", todas: "1" });
    expect(f).toMatchObject({ refeicao: "almoco", tempo: null, proteina: "whey", dieta: "vegana", todas: true });
  });

  it("monta a URL trocando um filtro", () => {
    const f = parseFilters({ q: "frango", tempo: "20" });
    expect(filterHref("/catalogo", f, { tempo: null })).toBe("/catalogo?q=frango");
    expect(filterHref("/catalogo", f, { proteina: "ovo" })).toBe("/catalogo?q=frango&tempo=20&proteina=ovo");
  });

  it("proteína pelo dicionário", () => {
    const p = (name: string) => recipeProteins({ title: "", totalMinutes: 10, ingredients: [{ name }] });
    expect(p("peito de frango")).toEqual(["frango"]);
    expect(p("bacon")).toEqual(["carne"]);
    expect(p("camarao")).toEqual(["peixe"]);
    expect(p("whey protein")).toEqual(["whey"]);
    expect(p("grao de bico")).toEqual(["vegetal"]);
    expect(p("caldo de galinha")).toEqual([]);
  });

  it("tempo: até X e +40; sem tempo só aparece sem filtro de tempo", () => {
    const items = [
      { title: "a", totalMinutes: 15, ingredients: [{ name: "arroz" }] },
      { title: "b", totalMinutes: 60, ingredients: [{ name: "arroz" }] },
      { title: "c", totalMinutes: null, ingredients: [{ name: "arroz" }] },
    ];
    const t = (tempo: string) => applyFilters(items, parseFilters({ tempo }), none).ok.map((x) => x.item.title);
    expect(t("20")).toEqual(["a"]);
    expect(t("mais40")).toEqual(["b"]);
    expect(applyFilters(items, parseFilters({}), none).ok).toHaveLength(3);
  });

  it("no catálogo: café + ovo traz receitas com ovo do café", () => {
    const r = applyFilters(CATALOG, parseFilters({ refeicao: "cafe", proteina: "ovo" }), none).ok.map(slug);
    expect(r).toContain("ovos-mexidos-com-tomate");
    expect(r).not.toContain("vitamina-de-banana-com-aveia");
  });

  it("vegana tira carne, ovo e leite", () => {
    const r = applyFilters(CATALOG, parseFilters({ dieta: "vegana" }), none).ok;
    expect(r.length).toBeGreaterThanOrEqual(8);
    expect(r.every((x) => x.diet === "vegana")).toBe(true);
  });

  it("alergia: as bloqueadas ficam escondidas, salvo com 'todas'", () => {
    const alergia = { allergens: ["amendoim" as const], otherAllergies: [] };
    const off = applyFilters(CATALOG, parseFilters({}), alergia);
    expect(off.ok.map(slug)).not.toContain("frango-xadrez");
    expect(off.hiddenBlocked).toBeGreaterThan(0);
    expect(off.blockedShown).toEqual([]);
    const on = applyFilters(CATALOG, parseFilters({ todas: "1" }), alergia);
    expect(on.blockedShown.map(slug)).toContain("frango-xadrez");
  });
});

describe("usa o que tenho", () => {
  it("ordena pelo que a pessoa tem e mostra o que falta", async () => {
    const { pantryKey } = await import("@/lib/pantry/match");
    const pantry = ["ovo", "tomate", "cebolinha", "manteiga"].map(pantryKey);
    const r = applyFilters(CATALOG, parseFilters({ tenho: "1" }), none, pantry).ok;
    expect(r[0].item.slug).toBe("ovos-mexidos-com-tomate");
    expect(r[0].coverage?.missing).toEqual([]);
    expect(applyFilters(CATALOG, parseFilters({}), none, pantry).ok[0].coverage).toBeNull();
  });
});
