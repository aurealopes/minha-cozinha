import type { AllergenId } from "@/lib/allergy/allergens";
import { MEAL_LABEL } from "@/lib/catalog/types";
import type { JsonLdRecipe } from "@/lib/import/html";
import type { Profile, Request, Source } from "@/lib/agent/candidates";
import { MAX_LINKS, SITES } from "./config";

// Parte de regra da busca em sites: sem rede e sem IA, testada em sites.test.ts.

/** Nome do site pelo endereço, ou null se não for um dos sites da lista. */
export function siteOf(url: string): { domain: string; name: string } | null {
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    host = u.hostname.toLowerCase();
  } catch {
    return null;
  }
  return SITES.find((s) => host === s.domain || host.endsWith(`.${s.domain}`)) ?? null;
}

/** Só links dos sites da lista, sem repetir, no máximo MAX_LINKS. */
export function pickLinks(urls: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of urls) {
    if (!siteOf(raw)) continue;
    const u = new URL(raw);
    u.hash = "";
    const key = u.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length === MAX_LINKS) break;
  }
  return out;
}

/** "PT1H10M", "PT40M", "PT20M + PT15M" → minutos. null se não der para ler. */
export function parseIsoMinutes(value: string): number | null {
  const parts = value.match(/P(?:\d+D)?T?(?:\d+H)?(?:\d+M)?/gi);
  if (!parts) return null;
  let total = 0;
  let found = false;
  for (const p of parts) {
    const d = /(\d+)D/i.exec(p);
    const h = /T.*?(\d+)H/i.exec(p);
    const m = /T.*?(\d+)M/i.exec(p);
    if (!d && !h && !m) continue;
    found = true;
    total += (d ? Number(d[1]) * 1440 : 0) + (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
  }
  return found && total > 0 ? total : null;
}

/**
 * Receita lida do site como fonte do agente. Cada linha de ingrediente vai
 * inteira para a checagem de alergia: o dicionário acha o item na frase, e o
 * que ele não conhece fica "desconhecido" (bloqueia quem tem alergia).
 */
export function toSiteSource(url: string, r: JsonLdRecipe): Source | null {
  if (!siteOf(url) || !r.name || r.ingredients.length === 0) return null;
  return {
    id: `site:${url}`,
    origin: "site",
    title: r.name.slice(0, 140),
    totalMinutes: parseIsoMinutes(r.totalTime),
    ingredients: r.ingredients.slice(0, 60).map((line) => ({ name: line, rawText: line })),
    href: url,
  };
}

const SEM: Partial<Record<AllergenId, string>> = {
  leite: "sem leite",
  lactose: "sem lactose",
  ovo: "sem ovo",
  gluten: "sem glúten",
  soja: "sem soja",
  amendoim: "sem amendoim",
  castanhas: "sem castanhas",
  peixe: "sem peixe",
  crustaceos: "sem frutos do mar",
};

/**
 * Consulta da busca, montada por regra. Leva no máximo 2 restrições, sem nada
 * que identifique a pessoa. A busca só aproxima: quem decide é a checkRecipe.
 */
export function buildQuery(req: Request, p: Profile): string {
  const parts = ["receita", MEAL_LABEL[req.meal].toLowerCase(), "rápida", `${req.minutes} minutos`];
  if (p.diet) parts.push(p.diet);
  for (const a of p.restrictions.allergens) {
    const s = SEM[a];
    if (s) parts.push(s);
    if (parts.length >= 7) break;
  }
  return parts.join(" ");
}
