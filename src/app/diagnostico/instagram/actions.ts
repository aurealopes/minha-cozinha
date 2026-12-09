"use server";

import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { runSpike } from "@/lib/spikes/instagram";

const input = z
  .string()
  .transform((s) => s.split(/\s+/).map((l) => l.trim()).filter(Boolean))
  .pipe(z.array(z.url()).min(1).max(30));

export async function runInstagramSpike(_prev: unknown, formData: FormData) {
  if (!(await getUser())) return { error: "Faça login para rodar o teste." };
  const parsed = input.safeParse(formData.get("links"));
  if (!parsed.success) return { error: "Cole de 1 a 30 links, um por linha." };
  return { report: await runSpike(parsed.data) };
}
