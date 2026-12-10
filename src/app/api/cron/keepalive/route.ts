import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Teste de risco 3: o plano gratuito do Supabase pausa o projeto após
// 7 dias sem uso. Um Schedule da Vercel (vercel.json) chama esta rota uma
// vez por dia, e uma escrita leve no banco mantém o projeto ativo.
// Os erros vão para o log da função (Vercel > Logs) sem expor valores.
export async function GET(request: NextRequest) {
  const missing = ["CRON_SECRET", "SUPABASE_SECRET_KEY"].filter(
    (name) => !process.env[name],
  );
  if (missing.length) {
    console.error("[keepalive] variáveis ausentes:", missing.join(", "));
    return NextResponse.json({ ok: false, step: "env", missing }, { status: 500 });
  }

  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    console.error("[keepalive] authorization inválido ou ausente");
    return NextResponse.json({ ok: false, step: "auth" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("heartbeat")
    .upsert({ id: 1, pinged_at: new Date().toISOString() });

  if (error) {
    console.error("[keepalive] erro no Supabase:", error.code, error.message);
    return NextResponse.json(
      { ok: false, step: "db", code: error.code, error: error.message },
      { status: 500 },
    );
  }
  console.log("[keepalive] ok");
  return NextResponse.json({ ok: true });
}
