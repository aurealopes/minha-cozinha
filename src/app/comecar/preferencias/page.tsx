import Link from "next/link";
import { requireRestrictions } from "@/lib/restrictions";
import { savePreferences } from "@/lib/restrictions/actions";
import { one } from "@/lib/restrictions/params";
import { ui } from "@/components/ui";

// R02, passo 3: preferências. Opcionais e nunca bloqueiam receita.
// Os outros tipos de dieta (low carb, sem glúten etc.) ficam no R2 (R12).
export default async function PreferenciasPage({
  searchParams,
}: PageProps<"/comecar/preferencias">) {
  const sp = await searchParams;
  const mode = one(sp, "modo") === "editar" ? "editar" : "onboarding";
  const current = await requireRestrictions();
  const skipHref = mode === "editar" ? "/perfil/restricoes" : "/";

  return (
    <main className={ui.page}>
      {mode === "onboarding" && <p className={ui.label}>Passo 3 de 3</p>}
      <h1 className={ui.h1}>Preferências</h1>
      <p className={ui.lead}>
        Opcional. Ajuda a escolher o que sugerir, mas não esconde receitas como a alergia.
      </p>

      <form action={savePreferences} className="flex flex-col gap-6">
        <input type="hidden" name="modo" value={mode} />

        <div className="flex flex-col gap-2">
          <label htmlFor="naoGosta" className={ui.label}>
            O que você não come ou não gosta
          </label>
          <input
            id="naoGosta"
            name="naoGosta"
            defaultValue={current.dislikes.join(", ")}
            placeholder="Ex.: coentro, fígado, berinjela"
            className={ui.input}
            autoComplete="off"
          />
          <p className={ui.small}>Separe por vírgula.</p>
        </div>

        <fieldset className="flex flex-wrap gap-2">
          <legend className={`${ui.label} mb-2`}>Alimentação</legend>
          {[
            { value: "", label: "Como de tudo" },
            { value: "vegetariana", label: "Vegetariana" },
            { value: "vegana", label: "Vegana" },
          ].map((o) => (
            <label
              key={o.value}
              className="cursor-pointer rounded-full bg-sage px-4 py-2 text-sm transition-colors hover:bg-line has-[:checked]:bg-ink has-[:checked]:text-canvas has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
            >
              <input
                type="radio"
                name="dieta"
                value={o.value}
                defaultChecked={(current.diet ?? "") === o.value}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-3">
          <button type="submit" className={ui.primary}>
            Salvar
          </button>
          <Link href={skipHref} className={ui.secondary}>
            {mode === "editar" ? "Cancelar" : "Pular"}
          </Link>
        </div>
      </form>
    </main>
  );
}
