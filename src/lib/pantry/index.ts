import "server-only";
import { createClient } from "@/lib/supabase/server";
import { pantryKey, type PantryKey } from "./match";
import type { PantryStatus } from "./schema";

export type PantryItem = { id: number; name: string; status: PantryStatus; updatedAt: string };

/** Despensa da pessoa logada (o RLS garante que é a dela). */
export async function listPantry(): Promise<PantryItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pantry_items")
    .select("id, name, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(`Não deu para ler a despensa: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id as number,
    name: r.name as string,
    status: r.status as PantryStatus,
    updatedAt: r.updated_at as string,
  }));
}

/** Só o que a pessoa tem agora, pronto para comparar com receitas. */
export async function pantryKeys(): Promise<PantryKey[]> {
  return (await listPantry()).filter((i) => i.status === "tenho").map((i) => pantryKey(i.name));
}
