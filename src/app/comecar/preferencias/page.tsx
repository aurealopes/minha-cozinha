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
      <h1 className={ui.h1}>Preferências</h1>
      <p className={ui.lead}>
        Opcional. Ajuda a escolher o que sugerir, mas não esconde receitas como a alergia.
      </p>

      <form action={savePreferences} className="flex flex-col gap-6">
        <input type="hidden" name="modo" value={mode} />

        <div className="flex flex-col gap-2">
          <label htmlFor="naoGosta" className="font-medium">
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

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">Alimentação</legend>
          {[
            { value: "", label: "Como de tudo" },
            { value: "vegetariana", label: "Vegetariana" },
            { value: "vegana", label: "Vegana" },
          ].map((o) => (
            <label key={o.value} className="flex items-center gap-3">
              <input
                type="radio"
                name="dieta"
                value={o.value}
                defaultChecked={(current.diet ?? "") === o.value}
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
