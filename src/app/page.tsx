import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { requireRestrictions } from "@/lib/restrictions";
import { ui } from "@/components/ui";

export default async function Home() {
  const user = await getUser();
  // Quem ainda não confirmou as alergias vai para o onboarding (R02).
  await requireRestrictions();

  return (
    <main className={ui.page}>
      <h1 className={ui.h1}>Minha Cozinha</h1>
      <p className={ui.lead}>
        Olá{user?.email ? `, ${user.email}` : ""}. O app ainda está em montagem.
      </p>
      <nav className="flex flex-col gap-2 text-sm underline">
        <Link href="/perfil/restricoes">Minhas restrições</Link>
        <Link href="/diagnostico">Diagnóstico de login e PWA</Link>
        <Link href="/diagnostico/instagram">Teste de leitura do Instagram</Link>
      </nav>
      <form action="/auth/signout" method="post">
        <button className="text-sm text-zinc-500 underline">Sair</button>
      </form>
    </main>
  );
}
