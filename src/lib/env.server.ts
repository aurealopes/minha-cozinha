import "server-only";
import { z } from "zod";

// Segredos: só existem no servidor. O import de "server-only" quebra o build
// se algum componente de cliente tentar importar este arquivo.
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
});

export function serverEnv() {
  return serverSchema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  });
}

/** Chave da Anthropic. Erro claro se faltar na Vercel (lembre do redeploy depois de cadastrar). */
export function anthropicApiKey(): string {
  const key = serverEnv().ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY não está configurada no servidor.");
  return key;
}
