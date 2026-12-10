import { ALLERGEN_IDS, ALLERGENS } from "./allergens";
import { DICTIONARY } from "./dictionary";

/** Tabela legível do dicionário, para revisão humana (docs/07-dicionario-alergenicos.md). */
export function dictionaryMarkdown(): string {
  const lines: string[] = [
    "# Minha Cozinha | Dicionário de alergênicos",
    "",
    "> Arquivo gerado a partir de `src/lib/allergy/dictionary.ts`. Não edite à mão: mude o dicionário e rode `npm run dicionario:doc`.",
    "",
    "**Como revisar:** procure ingrediente marcado sem um alergênico que deveria ter (falso negativo, o erro perigoso). Marcação a mais só esconde receitas; marcação a menos pode machucar alguém. ⚠️ = industrializado: varia por marca, então quem tem alergia vê \"confira o rótulo\" e a receita não entra em sugestão.",
    "",
    `Lista fechada: ${ALLERGEN_IDS.map((a) => ALLERGENS[a].label).join(", ")}.`,
    "",
    `${DICTIONARY.length} grupos, ${DICTIONARY.reduce((n, e) => n + e.names.length, 0)} nomes.`,
    "",
    "| Grupo | Alergênicos | Nomes reconhecidos |",
    "|---|---|---|",
  ];
  for (const e of DICTIONARY) {
    const allergens = e.allergens.length
      ? e.allergens.map((a) => ALLERGENS[a].label).join(", ")
      : "nenhum";
    lines.push(`| ${e.id}${e.industrializado ? " ⚠️" : ""} | ${allergens} | ${e.names.join(", ")} |`);
  }
  return lines.join("\n") + "\n";
}
