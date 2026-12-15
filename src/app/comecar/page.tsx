import Link from "next/link";
import { redirect } from "next/navigation";
import { ALLERGEN_IDS, ALLERGENS } from "@/lib/allergy/allergens";
import { getRestrictions } from "@/lib/restrictions";
import { one, readAllergyParams } from "@/lib/restrictions/params";
import { ui } from "@/components/ui";

// R02, passo 1: alergias e intolerâncias. Formulário GET: nada é gravado aqui.
// A gravação só acontece no "Confirmar" da tela seguinte.
export default async function AlergiasPage({ searchParams }: PageProps<"/comecar">) {
  const sp = await searchParams;
  const fromUrl = readAllergyParams(sp);
  const current = await getRestrictions();

  if (current?.confirmedAt && fromUrl.mode === "onboarding" && !one(sp, "voltar")) {
    redirect("/");
  }

  // Volta da confirmação ("corrigir") > o que está salvo > vazio.
  const returning = one(sp, "voltar") === "1";
  const selected = new Set(returning ? fromUrl.allergens : (current?.allergens ?? []));
  const others = returning ? fromUrl.others : (current?.otherAllergies ?? []).join(", ");
  const error = one(sp, "erro") === "vazio";

  return (
    <main className={ui.page}>
      {fromUrl.mode === "onboarding" && <p className={ui.label}>Passo 1 de 3</p>}
      <h1 className={ui.h1}>Você tem alguma alergia ou intolerância alimentar?</h1>
      <p className={ui.lead}>
        Usamos isso só para filtrar receitas: nunca vamos sugerir algo com o que você marcar.
        Dá para mudar depois no Perfil.
      </p>

      <form action="/comecar/confirmar" method="get" className="flex flex-col gap-6">
        <input type="hidden" name="modo" value={fromUrl.mode} />

        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Alergias e intolerâncias</legend>
          {ALLERGEN_IDS.map((id) => (
            <label key={id} className={ui.chip} title={ALLERGENS[id].hint}>
              <input
                type="checkbox"
                name="alergia"
                value={id}
                defaultChecked={selected.has(id)}
                className="sr-only"
              />
              {ALLERGENS[id].label}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="outras" className={ui.label}>
            Outra alergia que não está na lista
          </label>
          <input
            id="outras"
            name="outras"
            defaultValue={others}
            placeholder="Ex.: kiwi, abacaxi"
            className={ui.input}
            autoComplete="off"
          />
          <p className={ui.small}>
            Separe por vírgula. Essas a gente confere só pelo nome do ingrediente: se um produto
            pronto tiver isso na composição sem dizer no nome, o app não vai perceber.
          </p>
        </div>

        {error && (
          <p role="alert" className={`${ui.alert} text-sm`}>
            Marque pelo menos uma opção ou toque em &quot;Não tenho alergia&quot;.
          </p>
        )}

        <div className="flex flex-col gap-3">
          <button type="submit" className={ui.primary}>
            Continuar
          </button>
          <button type="submit" name="nenhuma" value="1" className={ui.secondary}>
            Não tenho alergia nem intolerância
          </button>
          {fromUrl.mode === "editar" && (
            <Link href="/perfil/restricoes" className={`${ui.link} text-center`}>
              Cancelar
            </Link>
          )}
        </div>
      </form>
    </main>
  );
}
