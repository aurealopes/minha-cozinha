// Leitura de páginas sem IA: JSON-LD de receita (schema.org) e texto visível.
// Funções puras, testadas em html.test.ts.

export function decodeEntities(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

type Json = unknown;

function isRecipe(node: Json): node is Record<string, Json> {
  if (!node || typeof node !== "object") return false;
  const t = (node as Record<string, Json>)["@type"];
  return t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
}

function findRecipeNode(node: Json): Record<string, Json> | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipeNode(n);
      if (r) return r;
    }
    return null;
  }
  if (!node || typeof node !== "object") return null;
  if (isRecipe(node)) return node;
  const obj = node as Record<string, Json>;
  for (const key of ["@graph", "mainEntity", "itemListElement"]) {
    if (obj[key]) {
      const r = findRecipeNode(obj[key]);
      if (r) return r;
    }
  }
  return null;
}

function text(v: Json): string {
  if (typeof v === "string") return decodeEntities(v.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(text).filter(Boolean).join(", ");
  if (v && typeof v === "object") {
    const o = v as Record<string, Json>;
    return text(o.text ?? o.name ?? "");
  }
  return "";
}

function instructions(v: Json): string[] {
  if (typeof v === "string") return [text(v)].filter(Boolean);
  if (Array.isArray(v)) return v.flatMap(instructions);
  if (v && typeof v === "object") {
    const o = v as Record<string, Json>;
    if (o["@type"] === "HowToSection") return instructions(o.itemListElement);
    return [text(o.text ?? o.name ?? "")].filter(Boolean);
  }
  return [];
}

export type JsonLdRecipe = {
  name: string;
  ingredients: string[];
  steps: string[];
  yield: string;
  totalTime: string;
  author: string;
};

/** Procura um Recipe em <script type="application/ld+json">. */
export function findJsonLdRecipe(html: string): JsonLdRecipe | null {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    let data: Json;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const r = findRecipeNode(data);
    if (!r) continue;
    const ingredients = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : [])
      .map(text)
      .filter(Boolean);
    if (ingredients.length === 0) continue;
    return {
      name: text(r.name),
      ingredients,
      steps: instructions(r.recipeInstructions),
      yield: text(r.recipeYield),
      totalTime: text(r.totalTime) || [text(r.prepTime), text(r.cookTime)].filter(Boolean).join(" + "),
      author: text(r.author),
    };
  }
  return null;
}

export function jsonLdToText(r: JsonLdRecipe): string {
  return [
    `Título: ${r.name}`,
    r.yield && `Rendimento: ${r.yield}`,
    r.totalTime && `Tempo (ISO 8601): ${r.totalTime}`,
    "Ingredientes:",
    ...r.ingredients.map((i) => `- ${i}`),
    "Modo de preparo:",
    ...r.steps.map((s, i) => `${i + 1}. ${s}`),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Texto visível da página, sem scripts, estilos e navegação. */
export function htmlToText(html: string, maxChars = 20_000): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n\s*\n+/g, "\n")
    .trim()
    .slice(0, maxChars);
}

export function metaContent(html: string, property: string): string | null {
  const p = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m =
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']*)["']`, "i")) ??
    html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${p}["']`, "i"));
  return m ? decodeEntities(m[1]).trim() : null;
}

// ---- Instagram -------------------------------------------------------------

export function parseShortcode(url: string): string | null {
  const m = url.match(/instagram\.com\/(?:[^/?#]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  return m?.[1] ?? null;
}

/** og:description do Instagram: '123 likes, 4 comments - perfil on 1 de jan: "legenda..."'. */
export function parseInstagramOg(og: string): { caption: string; author: string | null } {
  const quoted = og.match(/:\s*"([\s\S]*)"\.?\s*$/);
  const author = og.match(/-\s*([A-Za-z0-9._]+)\s+(?:on|em)\s/)?.[1] ?? null;
  return { caption: (quoted?.[1] ?? og).trim(), author };
}
