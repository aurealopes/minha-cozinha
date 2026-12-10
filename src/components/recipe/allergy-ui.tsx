import { ALLERGENS, type AllergenId } from "@/lib/allergy/allergens";
import type { IngredientCheck, RecipeCheck } from "@/lib/allergy/check";

// Peças visuais da checagem de alergia, usadas na revisão, no livro e na receita salva.

const lower = (ids: AllergenId[]) => ids.map((a) => ALLERGENS[a].label.toLowerCase()).join(", ");

const RED = "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100";
const AMBER = "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100";

export function IngredientBadge({ check }: { check: IngredientCheck }) {
  const base = "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium";
  switch (check.status) {
    case "alergeno":
      return <span className={`${base} ${RED}`}>Contém {lower(check.allergens)}</span>;
    case "outra":
      return <span className={`${base} ${RED}`}>Pelo nome: {check.otherMatches.join(", ")}</span>;
    case "desconhecido":
      return <span className={`${base} ${AMBER}`}>Não reconhecido</span>;
    case "rotulo":
      return (
        <span className={`${base} ${AMBER}`}>
          Confira o rótulo{check.labelAllergens.length ? `: pode ter ${lower(check.labelAllergens)}` : ""}
        </span>
      );
    default:
      return null;
  }
}

/** Selo curto para a lista do livro. */
export function RecipeBadge({ check }: { check: RecipeCheck }) {
  const base = "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium";
  if (check.severity === "bloqueio") {
    const names = [...check.allergens.map((a) => ALLERGENS[a].label.toLowerCase()), ...check.otherMatches];
    return <span className={`${base} ${RED}`}>{names.length ? `Contém ${names.join(", ")}` : "Não confirmada"}</span>;
  }
  if (check.severity === "rotulo") return <span className={`${base} ${AMBER}`}>Confira o rótulo</span>;
  return null;
}

function LabelList({ check }: { check: RecipeCheck }) {
  return (
    <ul className="mt-2 list-disc space-y-1 pl-5">
      {check.labelChecks.map((l, i) => (
        <li key={i}>
          {l.rawText}
          {l.allergens.length > 0 && <>: algumas marcas têm {lower(l.allergens)}</>}
        </li>
      ))}
    </ul>
  );
}

export function RecipeWarning({ check }: { check: RecipeCheck }) {
  if (check.severity === "nenhuma") return null;

  if (check.severity === "rotulo") {
    return (
      <div
        role="note"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
      >
        <p className="font-medium">Confira o rótulo antes de usar:</p>
        <LabelList check={check} />
      </div>
    );
  }

  const names = [...check.allergens.map((a) => ALLERGENS[a].label.toLowerCase()), ...check.otherMatches];
  return (
    <div
      role="alert"
      className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
    >
      {names.length > 0 ? (
        <p className="font-medium">⚠️ Esta receita tem {names.join(", ")}, que você marcou como alergia.</p>
      ) : (
        <p className="font-medium">⚠️ Não conseguimos confirmar que esta receita é segura para você.</p>
      )}
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {check.hasUnknown && <li>Alguns ingredientes não foram reconhecidos.</li>}
        {check.otherMatches.length > 0 && (
          <li>Alergias fora da lista são conferidas só pelo nome do ingrediente.</li>
        )}
        <li>Ela fica no seu livro, mas nunca vai aparecer como sugestão.</li>
      </ul>
      {check.hasLabelCheck && (
        <>
          <p className="mt-3 font-medium">Confira também o rótulo de:</p>
          <LabelList check={check} />
        </>
      )}
    </div>
  );
}
