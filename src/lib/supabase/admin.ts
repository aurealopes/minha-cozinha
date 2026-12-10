import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";

// Cliente com a chave secreta: IGNORA o RLS. Use só em tarefas de sistema
// (cron, manutenção, cache de dado público como as legendas do Instagram),
// nunca para ler ou gravar dados em nome da pessoa.
export function createAdminClient() {
  return createClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv().SUPABASE_SECRET_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
