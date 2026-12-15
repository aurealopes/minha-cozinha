import Link from "next/link";
import { redirect } from "next/navigation";
import { ALLERGENS } from "@/lib/allergy/allergens";
import { confirmAllergies } from "@/lib/restrictions/actions";
import { parseList } from "@/lib/restrictions";
import { readAllergyParams } from "@/lib/restrictions/params";
import { ui } from "@/components/ui";

// R02, passo 2: confirmação explícita. É o único lugar que grava as alergias.
export default async function ConfirmarPage({ searchParams }: PageProps<"/comecar/confirmar">) {
  const sp = await searchParams;
  const { noAllergies, allergens, others, mode } = readAllergyParams(sp);
  const otherList = parseList(others, 10);

  if (!noAllergies && allergens.length === 0 && otherList.length === 0) {
    redirect(`/comecar?erro=vazio&modo=${mode}`);
  }

  const back = new URLSearchParams({ voltar: "1", modo: mode, outras: others });
  allergens.forEach((a) => back.append("alergia", a));
  const names = [...allergens.map((a) => ALLERGENS[a].label.toLowerCase()), ...otherList];

  return (
    <main className={ui.page}>
      {mode === "onboarding" && <p className={ui.label}>Passo 2 de 3</p>}
      <h1 className={ui.h1}>Confirme suas restrições</h1>

      {noAllergies ? (
        <p className={`${ui.card} text-ink`}>
          Você informou que <strong>não tem alergia nem intolerância alimentar</strong>. As
          sugestões não vão filtrar nenhum ingrediente. Se isso mudar, atualize no Perfil.
        </p>
      ) : (
        <div className={ui.alert}>
          <p className="font-medium">Nunca vamos sugerir receitas com:</p>
          <ul className="mt-2 list-disc pl-5">
            {names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            Receitas que você salvar com esses ingredientes vão mostrar um aviso. Ingredientes
            que o app não reconhecer também ficam de fora das sugestões, por segurança.
          </p>
          {otherList.length > 0 && (
            <p className="mt-2 text-sm">
              {otherList.join(", ")}: conferido só pelo nome do ingrediente.
            </p>
          )}
        </div>
      )}

      <form action={confirmAllergies} className="flex flex-col gap-3">
        <input type="hidden" name="modo" value={mode} />
        {noAllergies && <input type="hidden" name="nenhuma" value="1" />}
        {!noAllergies &&
          allergens.map((a) => <input key={a} type="hidden" name="alergia" value={a} />)}
        {!noAllergies && <input type="hidden" name="outras" value={otherList.join(", ")} />}
        <button type="submit" className={ui.primary}>
          Confirmar
        </button>
        <Link href={`/comecar?${back}`} className={ui.secondary}>
          Voltar e corrigir
        </Link>
      </form>
    </main>
  );
}
