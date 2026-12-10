"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ALLERGEN_IDS } from "@/lib/allergy/allergens";
import { getUser, createClient } from "@/lib/supabase/server";
import { parseList } from "./index";

const modeSchema = z.enum(["onboarding", "editar"]).catch("onboarding");

const confirmSchema = z
  .object({
    noAllergies: z.boolean(),
    allergens: z.array(z.enum(ALLERGEN_IDS)),
    otherAllergies: z.array(z.string().min(1).max(60)).max(10),
  })
  .refine((v) => v.noAllergies !== (v.allergens.length + v.otherAllergies.length > 0), {
    message: "Escolha pelo menos uma alergia ou 'Não tenho'.",
  });

/** Grava as alergias. Só é chamada pelo botão "Confirmar" da tela de confirmação. */
export async function confirmAllergies(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");

  const input = confirmSchema.parse({
    noAllergies: formData.get("nenhuma") === "1",
    allergens: formData.getAll("alergia").map(String),
    otherAllergies: parseList(String(formData.get("outras") ?? ""), 10),
  });
  const mode = modeSchema.parse(formData.get("modo"));

  const supabase = await createClient();
  const { error } = await supabase.from("user_restrictions").upsert(
    {
      user_id: user.sub,
      no_allergies: input.noAllergies,
      allergens: input.allergens,
      other_allergies: input.otherAllergies,
      allergies_confirmed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`Não deu para salvar as alergias: ${error.message}`);

  redirect(mode === "editar" ? "/perfil/restricoes?salvo=alergias" : "/comecar/preferencias");
}

const prefsSchema = z.object({
  dislikes: z.array(z.string().min(1).max(60)).max(30),
  diet: z.enum(["vegetariana", "vegana"]).nullable(),
});

export async function savePreferences(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login");

  const dietRaw = formData.get("dieta");
  const input = prefsSchema.parse({
    dislikes: parseList(String(formData.get("naoGosta") ?? ""), 30),
    diet: dietRaw === "vegetariana" || dietRaw === "vegana" ? dietRaw : null,
  });
  const mode = modeSchema.parse(formData.get("modo"));

  // update (e não upsert): preferências só existem depois das alergias confirmadas.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_restrictions")
    .update({ dislikes: input.dislikes, diet: input.diet, updated_at: new Date().toISOString() })
    .eq("user_id", user.sub)
    .select("user_id");
  if (error) throw new Error(`Não deu para salvar as preferências: ${error.message}`);
  if (!data?.length) redirect("/comecar");

  redirect(mode === "editar" ? "/perfil/restricoes?salvo=preferencias" : "/");
}
