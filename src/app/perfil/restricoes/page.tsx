import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { ALLERGENS } from "@/lib/allergy/allergens";
import { requireRestrictions } from "@/lib/restrictions";
import { one } from "@/lib/restrictions/params";
import { ui } from "@/components/ui";

export default async function RestricoesPage({ searchParams }: PageProps<"/perfil/restricoes">) {
  const sp = await searchParams;
  const saved = one(sp, "salvo");
  const r = await requireRestrictions();
  const allergies = [...r.allergens.map((a) => ALLERGENS[a].label), ...r.otherAllergies];
  const confirmedAt = r.confirmedAt
    ? new Date(r.confirmedAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
    : null;

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <BackLink href="/perfil" label="Voltar ao perfil" />
        <h1 className={ui.h1}>Minhas restrições</h1>
      </div>

      {saved && (
        <p role="status" className="text-sm text-primary">
          {saved === "alergias" ? "Alergias atualizadas." : "Preferências atualizadas."}
        </p>
      )}

      <section className={`${ui.card} flex flex-col gap-3`}>
        <h2 className={ui.label}>Alergias e intolerâncias</h2>
        {r.noAllergies ? (
          <p className={ui.lead}>Nenhuma.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {allergies.map((a) => (
              <li key={a} className="rounded-full bg-danger-soft px-3 py-1 text-sm font-medium text-danger">
                {a}
              </li>
            ))}
          </ul>
        )}
        {r.otherAllergies.length > 0 && (
          <p className={ui.small}>
            {r.otherAllergies.join(", ")}: conferido só pelo nome do ingrediente.
          </p>
        )}
        {confirmedAt && <p className={ui.small}>Confirmado em {confirmedAt}.</p>}
        <Link href="/comecar?modo=editar" className={ui.secondary}>
          Editar alergias
        </Link>
      </section>

      <section className={`${ui.card} flex flex-col gap-3`}>
        <h2 className={ui.label}>Preferências</h2>
        <p className={ui.lead}>
          Não gosto de: {r.dislikes.length ? r.dislikes.join(", ") : "nada informado"}
        </p>
        <p className={ui.lead}>
          Alimentação:{" "}
          {r.diet === "vegana" ? "vegana" : r.diet === "vegetariana" ? "vegetariana" : "como de tudo"}
        </p>
        <Link href="/comecar/preferencias?modo=editar" className={ui.secondary}>
          Editar preferências
        </Link>
      </section>
    </main>
  );
}
