import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/catalog";
import { pantryKey } from "@/lib/pantry/match";
import { buildCandidates, type Profile, type Source } from "./candidates";
import { fallback, validate } from "./validate";

const catalog: Source[] = CATALOG.map((c) => ({
  id: `catalogo:${c.slug}`,
  origin: "catalogo",
  title: c.title,
  totalMinutes: c.totalMinutes,
  meals: c.meals,
  ingredients: c.ingredients,
  href: `/catalogo/${c.slug}`,
}));
const livro = (id: string, title: string, minutes: number | null, names: string[]): Source => ({
  id: `livro:${id}`,
  origin: "livro",
  title,
  totalMinutes: minutes,
  ingredients: names.map((name) => ({ name })),
  href: `/receitas/${id}`,
});

const nobody: Profile = { restrictions: { allergens: [], otherAllergies: [] }, diet: null, dislikes: [] };
const jantar40 = { meal: "jantar" as const, minutes: 40, exclude: [] };

describe("agente: candidatos por regra", () => {
  it("nunca deixa passar alérgeno da pessoa", () => {
    const p: Profile = { ...nobody, restrictions: { allergens: ["amendoim", "ovo"], otherAllergies: [] } };
    const c = buildCandidates(catalog, p, [], jantar40, 100);
    expect(c.length).toBeGreaterThan(0);
    expect(c.map((x) => x.id)).not.toContain("catalogo:frango-xadrez");
    expect(c.every((x) => x.check.allergens.length === 0)).toBe(true);
  });

  it("respeita tempo, refeição, dieta e 'não gosto'", () => {
    const p: Profile = { ...nobody, diet: "vegana", dislikes: ["tofu"] };
    const c = buildCandidates(catalog, p, [], { meal: "jantar", minutes: 20, exclude: [] }, 100);
    expect(c.every((x) => (x.totalMinutes ?? 0) <= 20)).toBe(true);
    expect(c.every((x) => x.meals?.includes("jantar"))).toBe(true);
    expect(c.map((x) => x.id)).not.toContain("catalogo:tofu-salteado-com-legumes");
    expect(c.map((x) => x.id)).toContain("catalogo:macarrao-alho-e-oleo-com-brocolis");
  });

  it("despensa e livro pesam na ordem", () => {
    const pantry = ["ovo", "tomate", "cebolinha", "manteiga"].map(pantryKey);
    const c = buildCandidates(catalog, nobody, pantry, jantar40);
    expect(c[0].id).toBe("catalogo:ovos-mexidos-com-tomate");
    const comLivro = buildCandidates(
      [...catalog, livro("11111111-1111-1111-1111-111111111111", "Omelete da vó", 15, ["ovo", "tomate"])],
      nobody,
      pantry,
      jantar40,
    );
    expect(comLivro[0].origin).toBe("livro");
  });

  it("livro sem tempo só entra se faltar opção", () => {
    const semTempo = livro("22222222-2222-2222-2222-222222222222", "Sem tempo", null, ["arroz"]);
    expect(buildCandidates([...catalog, semTempo], nobody, [], jantar40, 100).map((x) => x.id)).not.toContain(semTempo.id);
    expect(buildCandidates([semTempo], nobody, [], jantar40).map((x) => x.id)).toEqual([semTempo.id]);
  });

  it("'mostrar outras' exclui as já mostradas", () => {
    const first = buildCandidates(catalog, nobody, [], jantar40).slice(0, 3).map((x) => x.id);
    const next = buildCandidates(catalog, nobody, [], { ...jantar40, exclude: first });
    expect(next.some((x) => first.includes(x.id))).toBe(false);
  });
});

describe("agente: validador", () => {
  const p: Profile = { ...nobody, restrictions: { allergens: ["amendoim"], otherAllergies: [] } };
  const cands = buildCandidates(catalog, p, [], jantar40, 100);

  it("descarta id inventado, repetido ou fora da lista e limita a 3", () => {
    const ok = cands.slice(0, 4).map((c) => ({ id: c.id, motivo: "Boa." }));
    const out = validate(
      {
        opcoes: [
          { id: "catalogo:nao-existe", motivo: "x" },
          { id: "catalogo:frango-xadrez", motivo: "tem amendoim" }, // fora da lista (alergia)
          ok[0],
          ok[0],
          ...ok.slice(1),
        ],
      },
      cands,
      p,
    );
    expect(out.map((s) => s.id)).toEqual(cands.slice(0, 3).map((c) => c.id));
    expect(out.map((s) => s.id)).not.toContain("catalogo:frango-xadrez");
  });

  it("'usa' e 'falta' vêm da regra, não do modelo", () => {
    const out = validate({ opcoes: [{ id: cands[0].id, motivo: "Use o caviar que você tem." }] }, cands, p);
    expect(out[0].have).toEqual(cands[0].coverage.have);
    expect(out[0].missing).toEqual(cands[0].coverage.missing);
  });

  it("sem IA, devolve as 3 melhores com motivo simples", () => {
    const fb = fallback(cands);
    expect(fb).toHaveLength(3);
    expect(fb[0].reason).toMatch(/min/);
  });
});
