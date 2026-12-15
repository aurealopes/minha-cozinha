import type { RecipeCheck } from "@/lib/allergy/check";
import type { Diet } from "@/lib/diet";
import { RecipeBadge } from "@/components/recipe/allergy-ui";
import { DietBadge } from "@/components/catalog/diet-badge";

/** Selos de alergia e dieta abaixo do nome, sem apertar o título. */
export function Badges({ check, diet }: { check: RecipeCheck; diet: Diet | null }) {
  if (check.severity === "nenhuma" && !diet) return null;
  return (
    <span className="flex flex-wrap gap-1">
      <RecipeBadge check={check} />
      <DietBadge diet={diet} />
    </span>
  );
}
