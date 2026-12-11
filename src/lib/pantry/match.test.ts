import { describe, expect, it } from "vitest";
import { getCatalogRecipe } from "@/lib/catalog";
import { coverage, isBasic, itemMatches, pantryKey } from "./match";

const m = (pantry: string, ing: string) => itemMatches(pantryKey(pantry), ing);

describe("casamento despensa ↔ ingrediente", () => {
  it("nome contido no mesmo grupo casa", () => {
    expect(m("frango", "peito de frango")).toBe(true);
    expect(m("peito de frango", "frango desfiado")).toBe(true); // grupo de sinônimos
    expect(m("tomate", "tomate")).toBe(true);
    expect(m("queijo", "queijo minas")).toBe(true);
    expect(m("ovos", "ovo")).toBe(true);
    expect(m("aipim", "mandioca")).toBe(true);
  });

  it("grupo largo não confunde itens diferentes", () => {
    expect(m("alface", "espinafre")).toBe(false);
    expect(m("abobrinha", "berinjela")).toBe(false);
    expect(m("leite", "leite de coco")).toBe(false);
    expect(m("batata", "batata doce")).toBe(true); // "batata" genérica serve
    expect(m("batata doce", "batata")).toBe(true);
  });

  it("fora do dicionário compara pelo nome", () => {
    expect(m("tempero da vó", "tempero da vó")).toBe(true);
    expect(m("tempero da vó", "frango")).toBe(false);
  });

  it("básicos não contam", () => {
    expect(isBasic("sal")).toBe(true);
    expect(isBasic("azeite")).toBe(true);
    expect(isBasic("pimenta do reino")).toBe(true);
    expect(isBasic("tomate")).toBe(false);
  });

  it("cobertura de uma receita do catálogo", () => {
    const r = getCatalogRecipe("ovos-mexidos-com-tomate")!;
    const c = coverage(r.ingredients, ["ovo", "tomate"].map(pantryKey));
    expect(c.have).toEqual(["ovo", "tomate"]);
    expect(c.missing).toEqual(["cebolinha", "manteiga"]);
    expect(c.ratio).toBe(0.5);
  });
});
