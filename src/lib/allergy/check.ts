import { ALLERGEN_IDS, type AllergenId } from "./allergens";
import { DICTIONARY, type DictionaryEntry } from "./dictionary";
import { normalize, singularVariants } from "./normalize";

// Checagem de alergia: a MESMA função serve à revisão da importação, ao livro,
// ao filtro antes do agente e ao validador depois dele (ADR 001, seção 5).
// Nada aqui chama IA.

export type Restrictions = {
  allergens: AllergenId[];
  /** Alergias fora da lista, digitadas pela pessoa. Checadas só pelo nome do ingrediente. */
  otherAllergies: string[];
};

export type IngredientInput = {
  /** Nome normalizado (ex.: "farinha de trigo"). */
  name: string;
  /** Linha original (ex.: "2 xícaras de farinha de trigo peneirada"). */
  rawText?: string;
  /** Item do dicionário escolhido pela pessoa na revisão. Soma, nunca substitui o que foi detectado. */
  dictionaryId?: string | null;
};

export type IngredientStatus =
  | "ok"
  | "alergeno" // contém um alergênico da pessoa (da lista)
  | "outra" // casou pelo nome com uma alergia digitada pela pessoa
  | "rotulo" // industrializado: a composição varia por marca
  | "desconhecido"; // fora do dicionário

export type IngredientCheck = {
  status: IngredientStatus;
  entries: string[];
  /** Alergênicos da pessoa encontrados neste ingrediente. */
  allergens: AllergenId[];
  /** Termos digitados pela pessoa que casaram com este ingrediente. */
  otherMatches: string[];
  recognized: boolean;
  industrializado: boolean;
};

export type RecipeCheck = {
  ingredients: IngredientCheck[];
  allergens: AllergenId[];
  otherMatches: string[];
  hasUnknown: boolean;
  hasLabelCheck: boolean;
  /** true = pode entrar como sugestão do agente. */
  safeForSuggestion: boolean;
  /** true = a receita precisa mostrar aviso para esta pessoa. */
  showWarning: boolean;
};

type Compiled = { entry: DictionaryEntry; words: string[] };

const COMPILED: Compiled[] = DICTIONARY.flatMap((entry) =>
  entry.names.map((n) => ({ entry, words: normalize(n).split(" ").filter(Boolean) })),
);
const BY_ID = new Map(DICTIONARY.map((e) => [e.id, e]));

function tokenMatches(token: string, word: string) {
  return token === word || singularVariants(token).includes(word);
}

type Span = { start: number; end: number };

/** Posições em que a sequência `words` aparece em `tokens`. */
function findSpans(tokens: string[], words: string[]): Span[] {
  const spans: Span[] = [];
  for (let i = 0; i + words.length <= tokens.length; i++) {
    if (words.every((w, j) => tokenMatches(tokens[i + j], w))) {
      spans.push({ start: i, end: i + words.length });
    }
  }
  return spans;
}

/** Itens do dicionário encontrados no texto. Um nome contido em outro mais longo é ignorado. */
export function matchDictionary(text: string): DictionaryEntry[] {
  const tokens = normalize(text).split(" ").filter(Boolean);
  if (tokens.length === 0) return [];
  const hits: (Span & { entry: DictionaryEntry })[] = [];
  for (const c of COMPILED) {
    for (const span of findSpans(tokens, c.words)) hits.push({ ...span, entry: c.entry });
  }
  const maximal = hits.filter(
    (h) =>
      !hits.some(
        (o) => o !== h && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start,
      ),
  );
  return [...new Map(maximal.map((h) => [h.entry.id, h.entry])).values()];
}

function matchesTerm(text: string, term: string) {
  const tokens = normalize(text).split(" ").filter(Boolean);
  const words = normalize(term).split(" ").filter(Boolean);
  if (words.length === 0) return false;
  // Também aceita a palavra digitada no plural ("kiwis") ou no singular.
  const variants = [words, words.map((w) => singularVariants(w).at(-1) ?? w)];
  return variants.some((v) => findSpans(tokens, v).length > 0);
}

export function hasAnyAllergy(r: Restrictions) {
  return r.allergens.length > 0 || r.otherAllergies.length > 0;
}

export function checkIngredient(ing: IngredientInput, r: Restrictions): IngredientCheck {
  const texts = [ing.name, ing.rawText ?? ""].filter((t) => t.trim());
  const found = new Map<string, DictionaryEntry>();
  for (const t of texts) for (const e of matchDictionary(t)) found.set(e.id, e);
  const chosen = ing.dictionaryId ? BY_ID.get(ing.dictionaryId) : undefined;
  if (chosen) found.set(chosen.id, chosen);

  const entries = [...found.values()];
  const personal = new Set(r.allergens);
  const allergens = ALLERGEN_IDS.filter((a) =>
    personal.has(a) && entries.some((e) => e.allergens.includes(a)),
  );
  const otherMatches = r.otherAllergies.filter((term) => texts.some((t) => matchesTerm(t, term)));
  const recognized = entries.length > 0;
  const industrializado = entries.some((e) => e.industrializado);
  const anyAllergy = hasAnyAllergy(r);

  let status: IngredientStatus = "ok";
  if (allergens.length > 0) status = "alergeno";
  else if (otherMatches.length > 0) status = "outra";
  else if (anyAllergy && !recognized) status = "desconhecido";
  else if (anyAllergy && industrializado) status = "rotulo";

  return { status, entries: entries.map((e) => e.id), allergens, otherMatches, recognized, industrializado };
}

export function checkRecipe(ingredients: IngredientInput[], r: Restrictions): RecipeCheck {
  const checks = ingredients.map((i) => checkIngredient(i, r));
  const allergens = ALLERGEN_IDS.filter((a) => checks.some((c) => c.allergens.includes(a)));
  const otherMatches = [...new Set(checks.flatMap((c) => c.otherMatches))];
  const hasUnknown = checks.some((c) => c.status === "desconhecido");
  const hasLabelCheck = checks.some((c) => c.status === "rotulo");
  const safeForSuggestion = checks.every((c) => c.status === "ok");
  return {
    ingredients: checks,
    allergens,
    otherMatches,
    hasUnknown,
    hasLabelCheck,
    safeForSuggestion,
    showWarning: !safeForSuggestion,
  };
}
