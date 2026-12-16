import Link from "next/link";
import { ALLERGENS } from "@/lib/allergy/allergens";
import { requireRestrictions } from "@/lib/restrictions";
import { getUser } from "@/lib/supabase/server";
import { ui } from "@/components/ui";

const CHEVRON = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export default async function PerfilPage() {
  const r = await requireRestrictions();
  const user = await getUser();
  const name = user?.user_metadata?.full_name as string | undefined;
  const allergies = [...r.allergens.map((a) => ALLERGENS[a].label.toLowerCase()), ...r.otherAllergies];

  return (
    <main className={ui.page}>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Perfil</h1>
        {(name || user?.email) && <p className={ui.small}>{[name, user?.email].filter(Boolean).join(" · ")}</p>}
      </div>

      <Link href="/perfil/restricoes" className={`${ui.card} flex items-center gap-3 transition-colors hover:bg-sage`}>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-medium">Minhas restrições</span>
          <span className="text-sm text-muted">
            {r.noAllergies ? "Sem alergias" : `Alergias: ${allergies.join(", ")}`}
            {r.diet ? ` · ${r.diet}` : ""}
          </span>
        </span>
        {CHEVRON}
      </Link>

      <section className="flex flex-col gap-2">
        <h2 className={ui.label}>Conta</h2>
        <div className="flex flex-col divide-y divide-line rounded-3xl bg-card px-5">
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center justify-between py-4 text-left font-medium">
              Sair
              {CHEVRON}
            </button>
          </form>
          <Link href="/privacidade" className="flex items-center justify-between py-4 font-medium">
            Privacidade
            {CHEVRON}
          </Link>
          <Link href="/perfil/excluir-conta" className="flex items-center justify-between py-4 font-medium text-danger">
            Excluir minha conta
            {CHEVRON}
          </Link>
        </div>
      </section>
    </main>
  );
}
