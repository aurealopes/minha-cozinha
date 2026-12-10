// Lista fechada de alergias e intolerâncias do R1.
// Base: RDC 26/2015 da Anvisa + lactose e glúten (intolerâncias) + gergelim e mostarda.
// Mudar esta lista muda o que a pessoa confirmou: trate como mudança de segurança.

export const ALLERGEN_IDS = [
  "leite",
  "lactose",
  "ovo",
  "gluten",
  "soja",
  "amendoim",
  "castanhas",
  "peixe",
  "crustaceos",
  "gergelim",
  "mostarda",
] as const;

export type AllergenId = (typeof ALLERGEN_IDS)[number];

export const ALLERGENS: Record<AllergenId, { label: string; hint: string }> = {
  leite: { label: "Leite", hint: "Alergia à proteína do leite (inclui produtos sem lactose)" },
  lactose: { label: "Lactose", hint: "Intolerância à lactose" },
  ovo: { label: "Ovo", hint: "Ovo e derivados" },
  gluten: { label: "Trigo e glúten", hint: "Trigo, centeio, cevada e aveia" },
  soja: { label: "Soja", hint: "Soja e derivados, como shoyu e tofu" },
  amendoim: { label: "Amendoim", hint: "Amendoim e pasta de amendoim" },
  castanhas: { label: "Castanhas e nozes", hint: "Castanha-de-caju, castanha-do-pará, nozes, amêndoa, avelã e outras" },
  peixe: { label: "Peixe", hint: "Peixes e molhos de peixe" },
  crustaceos: { label: "Crustáceos", hint: "Camarão, lagosta, caranguejo, siri" },
  gergelim: { label: "Gergelim", hint: "Gergelim, tahine e óleo de gergelim" },
  mostarda: { label: "Mostarda", hint: "Mostarda em grão, em pó ou molho" },
};

export function isAllergenId(value: string): value is AllergenId {
  return (ALLERGEN_IDS as readonly string[]).includes(value);
}
