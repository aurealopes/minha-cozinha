import "server-only";
import { redirect } from "next/navigation";
import { getRestrictions } from "@/lib/restrictions";
import type { Profile } from "./candidates";

/** Restrições e preferências da pessoa logada, como o agente usa. */
export async function loadProfile(): Promise<Profile> {
  const r = await getRestrictions();
  if (!r?.confirmedAt) redirect("/comecar");
  return {
    restrictions: { allergens: r.allergens, otherAllergies: r.otherAllergies },
    diet: r.diet,
    dislikes: r.dislikes,
  };
}
