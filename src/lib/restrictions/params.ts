import { ALLERGEN_IDS, type AllergenId } from "@/lib/allergy/allergens";

type SearchParams = Record<string, string | string[] | undefined>;

function all(sp: SearchParams, key: string): string[] {
  const v = sp[key];
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
}

export function one(sp: SearchParams, key: string): string | undefined {
  return all(sp, key)[0];
}

/** Lê as escolhas da tela de alergias a partir da URL (formulário GET). */
export function readAllergyParams(sp: SearchParams) {
  const allergens = all(sp, "alergia").filter((a): a is AllergenId =>
    (ALLERGEN_IDS as readonly string[]).includes(a),
  );
  return {
    noAllergies: one(sp, "nenhuma") === "1",
    allergens: [...new Set(allergens)],
    others: one(sp, "outras") ?? "",
    mode: one(sp, "modo") === "editar" ? ("editar" as const) : ("onboarding" as const),
  };
}
