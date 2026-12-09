import { getUser } from "@/lib/supabase/server";
import { DisplayMode } from "./display-mode";

// Tela do teste de risco 1: login Google na PWA instalada no iPhone.
export default async function DiagnosticoPage() {
  const user = await getUser();
  const loginAt =
    typeof user?.iat === "number"
      ? new Date(user.iat * 1000).toLocaleString("pt-BR", {
          timeZone: "America/Sao_Paulo",
        })
      : "—";

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Diagnóstico</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="font-medium">Logada</dt>
        <dd>{user ? "sim" : "não"}</dd>
        <dt className="font-medium">E-mail</dt>
        <dd>{user?.email ?? "—"}</dd>
        <dt className="font-medium">Token emitido em</dt>
        <dd>{loginAt}</dd>
      </dl>
      <DisplayMode />
    </main>
  );
}
