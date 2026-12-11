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
        Olá{user?.email ? `, ${user.email}` : ""}.
      </p>
      <Link href="/hoje" className={ui.primary}>
        O que cozinho hoje?
      </Link>
      <Link href="/livro" className={ui.secondary}>
        Meu livro
      </Link>
      <Link href="/despensa" className={ui.secondary}>
        Despensa
      </Link>
      <Link href="/catalogo" className={ui.secondary}>
        Catálogo de receitas
      </Link>
      <Link href="/importar" className={ui.secondary}>
        Importar receita
      </Link>
      <nav className="flex flex-col gap-2 text-sm underline">
        <Link href="/perfil/restricoes">Minhas restrições</Link>
        <Link href="/perfil/excluir-conta" className="text-zinc-500">
          Excluir minha conta
        </Link>
      </nav>
      <form action="/auth/signout" method="post">
        <button className="text-sm text-zinc-500 underline">Sair</button>
      </form>
    </main>
  );
}
