"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteRecipeAction } from "@/lib/recipes/actions";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="rounded-full bg-red-700 px-6 py-3 font-medium text-white disabled:opacity-60">
      {pending ? "Excluindo…" : "Sim, excluir"}
    </button>
  );
}

/** Excluir em dois toques, sem diálogo do navegador. */
export function DeleteRecipe({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-sm text-red-700 underline dark:text-red-400">
        Excluir receita
      </button>
    );
  }
  return (
    <form action={deleteRecipeAction} className="flex flex-col gap-2 rounded-2xl border border-red-300 p-4 dark:border-red-800">
      <p className="text-sm">Excluir esta receita do seu livro? Não dá para desfazer.</p>
      <input type="hidden" name="id" value={id} />
      <ConfirmButton />
      <button type="button" onClick={() => setConfirming(false)} className="text-sm underline">
        Cancelar
      </button>
    </form>
  );
}
