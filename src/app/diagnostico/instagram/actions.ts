"use server";

import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { tryLink, type LinkResult } from "@/lib/spikes/instagram";

// Um link por chamada: cada uma leva no máximo ~8 s, longe do limite de
// duração da função na Vercel. O cliente chama em sequência e soma o resultado.
export async function checkInstagramLink(
  link: string,
): Promise<{ result: LinkResult } | { error: string }> {
  if (!(await getUser())) return { error: "Faça login para rodar o teste." };
  const parsed = z.url().safeParse(link.trim());
  if (!parsed.success) return { error: "Link inválido." };
  return { result: await tryLink(parsed.data) };
}
