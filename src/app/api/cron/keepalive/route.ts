import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env.server";

// Teste de risco 3: o plano gratuito do Supabase pausa o projeto após
// 7 dias sem uso. A Vercel chama esta rota uma vez por dia (vercel.json)
// e uma escrita leve no banco mantém o projeto ativo.
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${serverEnv().CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("heartbeat")
    .upsert({ id: 1, pinged_at: new Date().toISOString() });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
