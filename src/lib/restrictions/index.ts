import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ALLERGEN_IDS, type AllergenId } from "@/lib/allergy/allergens";
import { createClient } from "@/lib/supabase/server";

export type UserRestrictions = {
  noAllergies: boolean;
  allergens: AllergenId[];
  otherAllergies: string[];
  confirmedAt: string | null;
  dislikes: string[];
  diet: "vegetariana" | "vegana" | null;
};

const rowSchema = z.object({
  no_allergies: z.boolean(),
  allergens: z.array(z.enum(ALLERGEN_IDS)),
  other_allergies: z.array(z.string()),
  allergies_confirmed_at: z.string().nullable(),
  dislikes: z.array(z.string()),
  diet: z.enum(["vegetariana", "vegana"]).nullable(),
});

/** Restrições da pessoa logada, ou null se ela ainda não passou pelo onboarding. */
export async function getRestrictions(): Promise<UserRestrictions | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_restrictions")
    .select("no_allergies, allergens, other_allergies, allergies_confirmed_at, dislikes, diet")
    .maybeSingle();
  if (error) throw new Error(`Não deu para ler as restrições: ${error.message}`);
  if (!data) return null;
  const row = rowSchema.parse(data);
  return {
    noAllergies: row.no_allergies,
    allergens: row.allergens,
    otherAllergies: row.other_allergies,
    confirmedAt: row.allergies_confirmed_at,
    dislikes: row.dislikes,
    diet: row.diet,
  };
}

/** Para telas do app: sem alergias confirmadas, a pessoa volta para o onboarding. */
export async function requireRestrictions(): Promise<UserRestrictions> {
  const r = await getRestrictions();
  if (!r?.confirmedAt) redirect("/comecar");
  return r;
}

/** Texto livre separado por vírgula ou quebra de linha → lista limpa, sem repetidos. */
export function parseList(input: string, max: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of input.split(/[,;\n]/)) {
    const item = part.trim().replace(/\s+/g, " ").slice(0, 60);
    const key = item.toLowerCase();
    if (item && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out.slice(0, max);
}
