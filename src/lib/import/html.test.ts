import { describe, expect, it } from "vitest";
import { findJsonLdRecipe, htmlToText, jsonLdToText, metaContent, parseInstagramOg, parseShortcode } from "./html";

const recipeLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebPage", name: "Página" },
    {
      "@type": ["Recipe"],
      name: "Bolo de cenoura",
      recipeYield: ["8 porções"],
      totalTime: "PT50M",
      author: { "@type": "Person", name: "Ana" },
      recipeIngredient: ["3 cenouras médias", "3 ovos", "2 xícaras de farinha de trigo"],
      recipeInstructions: [
        { "@type": "HowToSection", name: "Massa", itemListElement: [{ "@type": "HowToStep", text: "Bata no liquidificador." }] },
        { "@type": "HowToStep", text: "Asse por 40 minutos &amp; sirva." },
      ],
    },
  ],
};

describe("findJsonLdRecipe", () => {
  it("acha Recipe dentro de @graph, com seções e entidades", () => {
    const html = `<html><head><script type="application/ld+json">{bad json</script>
      <script type="application/ld+json">${JSON.stringify(recipeLd)}</script></head></html>`;
    const r = findJsonLdRecipe(html);
    expect(r?.name).toBe("Bolo de cenoura");
    expect(r?.ingredients).toHaveLength(3);
    expect(r?.steps).toEqual(["Bata no liquidificador.", "Asse por 40 minutos & sirva."]);
    expect(r?.yield).toBe("8 porções");
    expect(r?.author).toBe("Ana");
    expect(jsonLdToText(r!)).toContain("- 3 ovos");
  });

  it("ignora página sem receita", () => {
    expect(findJsonLdRecipe(`<script type="application/ld+json">{"@type":"Article"}</script>`)).toBeNull();
  });
});

describe("htmlToText", () => {
  it("tira script, estilo e tags", () => {
    const t = htmlToText("<style>x{}</style><p>Ingredientes</p><script>alert(1)</script><ul><li>2 ovos</li></ul>");
    expect(t).toBe("Ingredientes\n2 ovos");
  });
});

describe("Instagram", () => {
  it("extrai o código de post, reel e link com parâmetros", () => {
    expect(parseShortcode("https://www.instagram.com/p/ABC123/")).toBe("ABC123");
    expect(parseShortcode("https://www.instagram.com/reel/XyZ_-9/?igsh=abc")).toBe("XyZ_-9");
    expect(parseShortcode("https://instagram.com/perfil/p/QWE/")).toBe("QWE");
    expect(parseShortcode("https://www.instagram.com/perfil/")).toBeNull();
  });

  it("lê legenda e perfil do og:description", () => {
    const html = `<meta property="og:description" content="1,234 likes, 56 comments - cozinhadaana on January 2, 2026: &quot;Bolo fácil!\nIngredientes: 2 ovos&quot;." />`;
    const og = metaContent(html, "og:description")!;
    const { caption, author } = parseInstagramOg(og);
    expect(author).toBe("cozinhadaana");
    expect(caption).toBe("Bolo fácil!\nIngredientes: 2 ovos");
  });
});
