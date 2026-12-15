import { describe, expect, it } from "vitest";
import { buildCandidates, type Profile } from "@/lib/agent/candidates";
import { fallback } from "@/lib/agent/validate";
import { findJsonLdRecipe } from "@/lib/import/html";
import { pantryKey } from "@/lib/pantry/match";
import { buildQuery, parseIsoMinutes, pickLinks, siteOf, toSiteSource } from "./recipes";

const nobody: Profile = { restrictions: { allergens: [], otherAllergies: [] }, diet: null, dislikes: [] };
const jantar30 = { meal: "jantar" as const, minutes: 30, exclude: [] };

function page(name: string, time: string, ingredients: string[]) {
  const ld = { "@context": "https://schema.org", "@graph": [{ "@type": "Recipe", name, totalTime: time, recipeIngredient: ingredients }] };
  return `<html><script type="application/ld+json">${JSON.stringify(ld)}</script></html>`;
}

describe("busca em sites: links", () => {
  it("só aceita os sites da lista", () => {
    expect(siteOf("https://www.tudogostoso.com.br/receita/1")?.name).toBe("TudoGostoso");
    expect(siteOf("https://panelinha.com.br/receita/x")?.name).toBe("Panelinha");
    expect(siteOf("https://tudogostoso.com.br.golpe.com/x")).toBeNull();
    expect(siteOf("https://exemplo.com/x")).toBeNull();
    expect(siteOf("javascript:alert(1)")).toBeNull();
  });

  it("tira repetidos e fica com no máximo 5", () => {
    const urls = [
      "https://exemplo.com/a",
      "https://www.tudogostoso.com.br/r/1#comentarios",
      "https://www.tudogostoso.com.br/r/1",
      ...[2, 3, 4, 5, 6, 7].map((n) => `https://www.panelinha.com.br/r/${n}`),
    ];
    const out = pickLinks(urls);
    expect(out).toHaveLength(5);
    expect(out[0]).toBe("https://www.tudogostoso.com.br/r/1");
  });
});

describe("busca em sites: leitura e regras", () => {
  it("lê o tempo em ISO 8601", () => {
    expect(parseIsoMinutes("PT40M")).toBe(40);
    expect(parseIsoMinutes("PT1H10M")).toBe(70);
    expect(parseIsoMinutes("PT10M + PT15M")).toBe(25);
    expect(parseIsoMinutes("")).toBeNull();
    expect(parseIsoMinutes("rápido")).toBeNull();
  });

  it("aplica alergia, tempo e despensa como no agente", () => {
    const a = toSiteSource(
      "https://www.tudogostoso.com.br/r/1",
      findJsonLdRecipe(page("Omelete", "PT15M", ["3 ovos", "sal a gosto", "1 tomate picado"]))!,
    )!;
    const b = toSiteSource(
      "https://www.panelinha.com.br/r/2",
      findJsonLdRecipe(page("Panqueca", "PT20M", ["1 xícara de farinha de trigo", "1 ovo", "1 xícara de leite"]))!,
    )!;
    const c = toSiteSource(
      "https://www.cybercook.com.br/r/3",
      findJsonLdRecipe(page("Assado", "PT1H30M", ["1 kg de lagarto", "sal"]))!,
    )!;
    expect(a.origin).toBe("site");

    const semGluten: Profile = { ...nobody, restrictions: { allergens: ["gluten", "lactose"], otherAllergies: [] } };
    const ids = buildCandidates([a, b, c], semGluten, [], jantar30).map((x) => x.id);
    expect(ids).toEqual([a.id]); // b tem trigo e leite; c passa do tempo

    const out = fallback(buildCandidates([a, b, c], nobody, ["ovo", "tomate"].map(pantryKey), jantar30));
    expect(out[0].id).toBe(a.id);
    expect(out[0].href).toBe("https://www.tudogostoso.com.br/r/1");
  });

  it("não aceita receita de fora da lista nem sem ingrediente", () => {
    const r = findJsonLdRecipe(page("X", "PT10M", ["1 ovo"]))!;
    expect(toSiteSource("https://exemplo.com/r", r)).toBeNull();
    expect(toSiteSource("https://www.tudogostoso.com.br/r", { ...r, ingredients: [] })).toBeNull();
  });

  it("monta a consulta por regra, com no máximo 2 restrições e sem dado pessoal", () => {
    const p: Profile = {
      restrictions: { allergens: ["gluten", "lactose", "ovo"], otherAllergies: ["kiwi"] },
      diet: "vegetariana",
      dislikes: ["coentro"],
    };
    expect(buildQuery(jantar30, p)).toBe("receita jantar rápida 30 minutos vegetariana sem glúten sem lactose");
  });
});
