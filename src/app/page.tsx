import Link from "next/link";
import { getUser } from "@/lib/supabase/server";

export default async function Home() {
  const user = await getUser();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Minha Cozinha</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Olá{user?.email ? `, ${user.email}` : ""}. O app ainda está em montagem.
      </p>
      <nav className="flex flex-col gap-2 text-sm underline">
        <Link href="/diagnostico">Diagnóstico de login e PWA</Link>
        <Link href="/diagnostico/instagram">Teste de leitura do Instagram</Link>
      </nav>
      <form action="/auth/signout" method="post">
        <button className="text-sm text-zinc-500 underline">Sair</button>
      </form>
    </main>
  );
}
