"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveSchema, type SaveInput } from "@/lib/import/schema";
import { createClient, getUser } from "@/lib/supabase/server";
import { isRecipeId } from "./index";

export type ActionResult = { ok: false; message: string };

/** Salva a edição da receita. Revalida tudo no servidor. */
export async function updateRecipeAction(id: string, input: SaveInput): Promise<ActionResult> {
  const user = await getUser();
  if (!user) redirect("/login?next=/livro");
  if (!isRecipeId(id)) return { ok: false, message: "Receita inválida." };

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Confira os campos." };
  }
  const r = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_recipe", {
    p_id: id,
    p_recipe: {
      source_name: r.sourceName,
      title: r.title,
      servings: r.servings,
      total_minutes: r.totalMinutes,
      steps: r.steps,
    },
    p_ingredients: r.ingredients.map((i) => ({
      raw_text: i.rawText,
      name: i.name,
      quantity: i.quantity,
      unit: i.unit,
    })),
  });
  if (error) {
    console.error("[receita] editar", error.code, error.message);
    return { ok: false, message: "Não deu para salvar. Tente de novo." };
  }
  revalidatePath("/livro");
  redirect(`/receitas/${id}?editada=1`);
}

export async function deleteRecipeAction(formData: FormData) {
  const user = await getUser();
  if (!user) redirect("/login?next=/livro");
  const id = String(formData.get("id") ?? "");
  if (!isRecipeId(id)) redirect("/livro");

  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) {
    console.error("[receita] excluir", error.code, error.message);
    throw new Error("Não deu para excluir a receita.");
  }
  revalidatePath("/livro");
  redirect("/livro?excluida=1");
}
