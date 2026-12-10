import Link from "next/link";
import { notFound } from "next/navigation";
import { getRecipe } from "@/lib/recipes";
import { requireRestrictions } from "@/lib/restrictions";
import { ui } from "@/components/ui";
import { EditForm } from "./edit-form";

export default async function EditarReceitaPage({ params }: PageProps<"/receitas/[id]/editar">) {
  const { id } = await params;
  const r = await requireRestrictions();
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  return (
    <main className={ui.page}>
      <Link href={`/receitas/${recipe.id}`} className={ui.link}>
        ← Voltar
      </Link>
      <h1 className={ui.h1}>Editar receita</h1>
      <EditForm
        recipe={recipe}
        restrictions={{ allergens: r.allergens, otherAllergies: r.otherAllergies }}
      />
    </main>
  );
}
