import { describe, expect, it } from "vitest";
import { checkIngredient, checkRecipe, matchDictionary, type Restrictions } from "./check";
import { ALLERGEN_IDS } from "./allergens";
import { DICTIONARY } from "./dictionary";
import { normalize } from "./normalize";

const none: Restrictions = { allergens: [], otherAllergies: [] };
const r = (allergens: Restrictions["allergens"], otherAllergies: string[] = []): Restrictions => ({
  allergens,
  otherAllergies,
});
const ids = (text: string) => matchDictionary(text).map((e) => e.id).sort();

describe("dicionário", () => {
  it("tem ids únicos e só alergênicos válidos", () => {
    const seen = new Set<string>();
    for (const e of DICTIONARY) {
      expect(seen.has(e.id), e.id).toBe(false);
      seen.add(e.id);
      for (const a of e.allergens) expect(ALLERGEN_IDS).toContain(a);
    }
  });

  it("não tem o mesmo nome em duas entradas", () => {
    const owner = new Map<string, string>();
    for (const e of DICTIONARY) {
      for (const n of e.names) {
        const key = normalize(n);
        const prev = owner.get(key);
        expect(prev === undefined || prev === e.id, `"${n}" em ${prev} e ${e.id}`).toBe(true);
        owner.set(key, e.id);
      }
    }
  });

  it("cobre cada alergênico da lista com pelo menos um ingrediente", () => {
    for (const a of ALLERGEN_IDS) {
      expect(DICTIONARY.some((e) => e.allergens.includes(a)), a).toBe(true);
    }
  });
});

describe("matchDictionary", () => {
  it("ignora acento, maiúscula, hífen e plural simples", () => {
    expect(ids("Ovos")).toEqual(["ovo"]);
    expect(ids("Camarões")).toEqual(["crustaceos"]);
    expect(ids("castanha-do-pará")).toEqual(["castanhas"]);
    expect(ids("PÃES")).toEqual(["pao"]);
  });

  it("o nome mais longo vence o que está dentro dele", () => {
    expect(ids("leite de coco")).toEqual(["coco"]);
    expect(ids("noz-moscada")).toEqual(["noz-moscada"]);
    expect(ids("manteiga de cacau")).toEqual(["manteiga-de-cacau"]);
    expect(ids("manteiga de amendoim")).toEqual(["amendoim"]);
    expect(ids("pão de queijo")).toEqual(["pao-de-queijo"]);
    expect(ids("farinha de milho")).toEqual(["milho"]);
    expect(ids("azeite")).toEqual(["oleo"]);
  });

  it("acha mais de um item na mesma linha", () => {
    expect(ids("queijo e presunto")).toEqual(["embutidos", "queijo"]);
  });

  it("acha item dentro de nome mais descritivo", () => {
    expect(ids("páprica defumada")).toEqual(["especiarias"]);
    expect(ids("farinha de trigo peneirada")).toEqual(["farinha-de-trigo"]);
  });

  it("não confunde palavra parecida", () => {
    expect(ids("azeitona")).toEqual(["conservas"]);
    expect(ids("ovomaltine")).toEqual([]);
    expect(ids("1 peça de picanha")).toEqual(["carne-bovina"]);
  });
});

describe("checkIngredient", () => {
  it("marca o alergênico da pessoa", () => {
    const c = checkIngredient({ name: "requeijão" }, r(["lactose"]));
    expect(c.status).toBe("alergeno");
    expect(c.allergens).toEqual(["lactose"]);
  });

  it("leite sem lactose é problema para alergia a leite, não para intolerância", () => {
    expect(checkIngredient({ name: "leite sem lactose" }, r(["lactose"])).status).toBe("ok");
    expect(checkIngredient({ name: "leite sem lactose" }, r(["leite"])).status).toBe("alergeno");
  });

  it("composto herda todos os alergênicos (shoyu = soja + trigo)", () => {
    expect(checkIngredient({ name: "shoyu" }, r(["gluten"])).allergens).toEqual(["gluten"]);
  });

  it("olha também a linha original", () => {
    const c = checkIngredient(
      { name: "farinha", rawText: "1 xícara de farinha de amêndoas" },
      r(["castanhas"]),
    );
    expect(c.status).toBe("alergeno");
  });

  it("ingrediente desconhecido bloqueia só quem tem alguma alergia", () => {
    expect(checkIngredient({ name: "xyzzy" }, r(["ovo"])).status).toBe("desconhecido");
    expect(checkIngredient({ name: "xyzzy" }, none).status).toBe("ok");
    expect(checkIngredient({ name: "xyzzy" }, none).recognized).toBe(false);
  });

  it("'confira o rótulo' só para quem tem um alergênico que o produto pode ter", () => {
    const f = checkIngredient({ name: "fermento em pó" }, r(["gluten"]));
    expect(f.status).toBe("rotulo");
    expect(f.labelAllergens).toEqual(["gluten"]);
    expect(checkIngredient({ name: "fermento em pó" }, r(["ovo"])).status).toBe("ok");
    expect(checkIngredient({ name: "requeijão" }, r(["gluten"])).status).toBe("ok");
    expect(checkIngredient({ name: "molho de tomate" }, none).status).toBe("ok");
  });

  it("alergia digitada vê o aviso em todo industrializado", () => {
    expect(checkIngredient({ name: "molho de tomate" }, r([], ["kiwi"])).status).toBe("rotulo");
  });

  it("massa fresca tem ovo de fato; massa seca só pode ter", () => {
    expect(checkIngredient({ name: "capeletti" }, r(["ovo"])).status).toBe("alergeno");
    expect(checkIngredient({ name: "espaguete" }, r(["ovo"])).status).toBe("rotulo");
  });

  it("alergia digitada casa pelo nome, inclusive no plural", () => {
    const c = checkIngredient({ name: "kiwis picados" }, r([], ["kiwi"]));
    expect(c.status).toBe("outra");
    expect(c.otherMatches).toEqual(["kiwi"]);
    expect(checkIngredient({ name: "kiwi" }, r([], ["Kiwis"])).status).toBe("outra");
  });

  it("escolha manual na revisão soma, nunca apaga o que foi detectado", () => {
    const c = checkIngredient({ name: "manteiga", dictionaryId: "oleo" }, r(["leite"]));
    expect(c.status).toBe("alergeno");
    const unknown = checkIngredient({ name: "xyzzy", dictionaryId: "especiarias" }, r(["ovo"]));
    expect(unknown.status).toBe("ok");
  });
});

describe("checkRecipe", () => {
  const omelete = [
    { name: "ovo", rawText: "3 ovos" },
    { name: "espinafre" },
    { name: "sal" },
    { name: "azeite" },
  ];

  it("receita sem conflito pode virar sugestão", () => {
    const c = checkRecipe(omelete, r(["amendoim"]));
    expect(c.safeForSuggestion).toBe(true);
    expect(c.showWarning).toBe(false);
  });

  it("receita com alérgeno mostra aviso e não vira sugestão", () => {
    const c = checkRecipe(omelete, r(["ovo"]));
    expect(c.safeForSuggestion).toBe(false);
    expect(c.showWarning).toBe(true);
    expect(c.allergens).toEqual(["ovo"]);
  });

  it("rótulo avisa em amarelo, mas não bloqueia a sugestão", () => {
    const c = checkRecipe([{ name: "farinha de arroz" }, { name: "fermento em pó" }], r(["gluten"]));
    expect(c.safeForSuggestion).toBe(true);
    expect(c.severity).toBe("rotulo");
    expect(c.labelChecks).toEqual([{ rawText: "fermento em pó", allergens: ["gluten"] }]);
  });

  it("alérgeno vence o rótulo", () => {
    const c = checkRecipe([{ name: "ovo" }, { name: "fermento em pó" }], r(["ovo", "gluten"]));
    expect(c.severity).toBe("bloqueio");
  });

  it("pessoa sem alergia: ingrediente desconhecido não bloqueia", () => {
    const c = checkRecipe([...omelete, { name: "ingrediente estranho" }], none);
    expect(c.safeForSuggestion).toBe(true);
  });
});

describe("whey (decisão de 11/12)", () => {
  const whey = [{ name: "whey protein" }];
  const r = (allergens: Restrictions["allergens"]): Restrictions => ({ allergens, otherAllergies: [] });

  it("alergia a leite bloqueia", () => {
    expect(checkRecipe(whey, r(["leite"])).severity).toBe("bloqueio");
  });

  it("lactose e glúten pedem conferir o rótulo, sem bloquear", () => {
    expect(checkRecipe(whey, r(["lactose"])).severity).toBe("rotulo");
    expect(checkRecipe(whey, r(["gluten"])).severity).toBe("rotulo");
  });
});
