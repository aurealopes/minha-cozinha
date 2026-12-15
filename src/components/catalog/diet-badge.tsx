import type { Diet } from "@/lib/diet";

const GREEN = "bg-sage text-primary";

export function DietBadge({ diet }: { diet: Diet | null }) {
  if (!diet) return null;
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${GREEN}`}>
      {diet === "vegana" ? "Vegana" : "Vegetariana"}
    </span>
  );
}
