import { ALLERGENS } from "@/lib/allergy/allergens";
import type { IngredientCheck, RecipeCheck } from "@/lib/allergy/check";

// Peças visuais da checagem de alergia, usadas na revisão e na receita salva.

export function IngredientBadge({ check }: { check: IngredientCheck }) {
  const base = "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium";
  switch (check.status) {
    case "alergeno":
      return (
        <span className={`${base} bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100`}>
          Contém {check.allergens.map((a) => ALLERGENS[a].label.toLowerCase()).join(", ")}
        </span>
      );
    case "outra":
      return (
        <span className={`${base} bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100`}>
          Pelo nome: {check.otherMatches.join(", ")}
        </span>
      );
    case "desconhecido":
      return (
        <span className={`${base} bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100`}>
          Não reconhecido
        </span>
      );
    case "rotulo":
      return (
        <span className={`${base} bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100`}>
          Confira o rótulo
        </span>
      );
    default:
      return null;
  }
}

export function RecipeWarning({ check }: { check: RecipeCheck }) {
  if (!check.showWarning) return null;
  const names = [
    ...check.allergens.map((a) => ALLERGENS[a].label.toLowerCase()),
    ...check.otherMatches,
  ];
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
        {check.hasLabelCheck && <li>Alguns ingredientes são industrializados: confira o rótulo.</li>}
        {check.otherMatches.length > 0 && (
          <li>Alergias fora da lista são conferidas só pelo nome do ingrediente.</li>
        )}
        <li>Ela fica no seu livro, mas nunca vai aparecer como sugestão.</li>
      </ul>
    </div>
  );
}
