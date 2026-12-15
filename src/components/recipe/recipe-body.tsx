import type { IngredientCheck } from "@/lib/allergy/check";
import { isBasic, itemMatches, type PantryKey } from "@/lib/pantry/match";
import { IngredientBadge } from "@/components/recipe/allergy-ui";
import { ui } from "@/components/ui";

type Ingredient = { name: string; rawText: string };

/** Ingredientes com o aviso de alergia e o que a pessoa tem em casa (regra de match.ts). */
export function IngredientList({
  ingredients,
  checks,
  pantry,
}: {
  ingredients: Ingredient[];
  checks: IngredientCheck[];
  pantry: PantryKey[];
}) {
  const hasPantry = pantry.length > 0;
  return (
    <section className="flex flex-col gap-3">
      <h2 className={ui.h2}>Ingredientes</h2>
      <ul className="flex flex-col divide-y divide-line rounded-3xl bg-card px-5">
        {ingredients.map((ing, i) => {
          const have = hasPantry && !isBasic(ing.name) && pantry.some((p) => itemMatches(p, ing.name));
          const missing = hasPantry && !isBasic(ing.name) && !have;
          return (
            <li key={i} className="flex items-start justify-between gap-3 py-3">
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                <span>{ing.rawText}</span>
                <IngredientBadge check={checks[i]} />
              </span>
              {have && <span className="mt-0.5 shrink-0 rounded-full bg-lime px-2 py-0.5 text-xs font-semibold">Tem em casa</span>}
              {missing && <span className="mt-1 shrink-0 text-xs font-semibold text-muted">Falta</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function StepList({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className={ui.h2}>Modo de preparo</h2>
      <ol className="flex flex-col gap-4">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-lime">
              {i + 1}
            </span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
