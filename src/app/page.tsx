import Link from "next/link";
import { getUser, createClient } from "@/lib/supabase/server";
import { requireRestrictions } from "@/lib/restrictions";
import { listPantry } from "@/lib/pantry";
import { CATALOG } from "@/lib/catalog";
import { ui } from "@/components/ui";

const MAX_CHIPS = 6;

/** Saudação pelo horário de Brasília (o servidor roda em UTC). */
function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(now),
  );
  if (hour < 5) return "Boa noite";
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Tile({ href, title, detail, icon }: { href: string; title: string; detail: string; icon: string }) {
  return (
    <Link href={href} className="flex flex-col gap-2 rounded-3xl bg-card p-4 text-ink transition-colors hover:bg-sage">
      <span className="text-primary">
        <Icon d={icon} />
      </span>
      <span className="font-semibold">{title}</span>
      <span className={ui.small}>{detail}</span>
    </Link>
  );
}

export default async function Home() {
  const user = await getUser();
  // Quem ainda não confirmou as alergias vai para o onboarding (R02).
  await requireRestrictions();

  const supabase = await createClient();
  const [pantry, { count: recipeCount }] = await Promise.all([
    listPantry(),
    supabase.from("recipes").select("id", { count: "exact", head: true }),
  ]);
  const have = pantry.filter((i) => i.status === "tenho");
  const firstName = (user?.user_metadata?.full_name as string | undefined)?.split(" ")[0];

  return (
    <main className={ui.page}>
      <header className="flex items-center justify-between">
        <div className="flex flex-col">
          <span className={ui.small}>
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </span>
          <h1 className={ui.h1}>Minha Cozinha</h1>
        </div>
        <Link
          href="/perfil/restricoes"
          aria-label="Minhas restrições"
          className="flex size-11 items-center justify-center rounded-full bg-sage text-ink"
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
        </Link>
      </header>

      <Link href="/hoje" className="flex flex-col gap-3 rounded-3xl bg-primary p-6 text-white">
        <span className="text-3xl font-medium tracking-tight">O que cozinho hoje?</span>
        <span className="text-white/80">
          Até 3 ideias com o que você tem em casa, em até 40 min, sem os seus alérgenos.
        </span>
        <span className="mt-1 self-start rounded-full bg-lime px-5 py-2.5 font-semibold text-ink">Ver sugestões</span>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Tile href="/despensa" title="Despensa" detail={plural(have.length, "item", "itens")} icon="M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zM4 10h16M9 6.5h2M9 14h2" />
        <Tile href="/livro" title="Meu livro" detail={plural(recipeCount ?? 0, "receita", "receitas")} icon="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11" />
        <Tile href="/catalogo" title="Catálogo" detail={`${CATALOG.length} receitas rápidas`} icon="M4 7h16M4 12h16M4 17h10" />
        <Tile href="/importar" title="Importar" detail="Link, Instagram ou print" icon="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className={ui.h2}>Tem em casa</h2>
          <Link href="/despensa" className={ui.link}>
            {have.length ? "Atualizar" : "Adicionar"}
          </Link>
        </div>
        {have.length ? (
          <ul className="flex flex-wrap gap-2">
            {have.slice(0, MAX_CHIPS).map((i) => (
              <li key={i.id} className={ui.have}>
                {i.name}
              </li>
            ))}
            {have.length > MAX_CHIPS && <li className={ui.tag}>+{have.length - MAX_CHIPS}</li>}
          </ul>
        ) : (
          <p className={ui.small}>Sua despensa está vazia. Tire uma foto das compras ou escreva o que tem.</p>
        )}
      </section>

      <nav className="mt-auto flex flex-col gap-3 border-t border-line pt-4 text-sm">
        <Link href="/perfil/restricoes" className="text-ink underline underline-offset-4">
          Minhas restrições
        </Link>
        <form action="/auth/signout" method="post">
          <button className="text-muted underline underline-offset-4">Sair</button>
        </form>
        <Link href="/perfil/excluir-conta" className="text-muted underline underline-offset-4">
          Excluir minha conta
        </Link>
      </nav>
    </main>
  );
}
