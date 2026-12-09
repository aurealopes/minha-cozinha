import "server-only";
import { z } from "zod";

// Segredos: só existem no servidor. O import de "server-only" quebra o build
// se algum componente de cliente tentar importar este arquivo.
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(16),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
});

export function serverEnv() {
  return serverSchema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  });
}
