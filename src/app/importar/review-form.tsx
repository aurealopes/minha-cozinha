"use client";

import { useState, useTransition } from "react";
import { checkIngredient, checkRecipe, type Restrictions } from "@/lib/allergy/check";
import { saveRecipeAction } from "@/lib/import/actions";
import type { Draft, DraftIngredient } from "@/lib/import/schema";
import { IngredientBadge, RecipeWarning } from "@/components/recipe/allergy-ui";
import { ui } from "@/components/ui";

const MISSING_LABEL: Record<Draft["missing"][number], string> = {
  ingredientes: "a lista completa de ingredientes",
  preparo: "o modo de preparo",
  tempo: "o tempo de preparo",
  porcoes: "o rendimento",
};

function toInt(v: string): number | null {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Revisão do que a IA leu. Nada é salvo até o clique em "Salvar no livro". */
export function ReviewForm({
  draft,
  restrictions,
  onRestart,
}: {
  draft: Draft;
  restrictions: Restrictions;
  onRestart: () => void;
}) {
  const [title, setTitle] = useState(draft.title);
  const [servings, setServings] = useState(draft.servings?.toString() ?? "");
  const [minutes, setMinutes] = useState(draft.totalMinutes?.toString() ?? "");
  const [ingredients, setIngredients] = useState<DraftIngredient[]>(
    draft.ingredients.length ? draft.ingredients : [{ rawText: "", name: "", quantity: null, unit: null }],
  );
  const [steps, setSteps] = useState(draft.steps.join("\n"));
  const [sourceName, setSourceName] = useState(draft.sourceName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const filled = ingredients.filter((i) => i.rawText.trim());
  const check = checkRecipe(
    filled.map((i) => ({ name: i.name || i.rawText, rawText: i.rawText })),
    restrictions,
  );

  function update(index: number, patch: Partial<DraftIngredient>) {
    setIngredients((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function save() {
    setError(null);
    startSaving(async () => {
      const result = await saveRecipeAction({
        origin: draft.origin,
        sourceUrl: draft.sourceUrl,
        sourceName: sourceName.trim() || null,
        title,
        servings: toInt(servings),
        totalMinutes: toInt(minutes),
        ingredients: filled.map((i) => ({
          rawText: i.rawText.trim(),
          name: (i.name || i.rawText).trim(),
          quantity: i.quantity,
          unit: i.unit,
        })),
        steps: steps.split("\n").map((s) => s.trim()).filter(Boolean),
      });
      // Só volta se deu erro; no sucesso o servidor redireciona para a receita.
      if (result && !result.ok) setError(result.message);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <p className={ui.lead}>Confira o que foi lido e corrija o que precisar antes de salvar.</p>

      {draft.missing.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <p>
            O conteúdo não trouxe {draft.missing.map((m) => MISSING_LABEL[m]).join(", ")}. Complete à mão
            ou{" "}
            <button type="button" onClick={onRestart} className="underline">
              cole o texto ou mande um print
            </button>
            .
          </p>
        </div>
      )}

      <RecipeWarning check={check} />

      <label className="flex flex-col gap-2">
        <span className="font-medium">Nome</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={ui.input} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-2">
          <span className="font-medium">Porções</span>
          <input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value)} className={ui.input} />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-medium">Tempo (min)</span>
          <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={ui.input} />
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-medium">Ingredientes</legend>
        {ingredients.map((item, index) => {
          const c = item.rawText.trim()
            ? checkIngredient({ name: item.name || item.rawText, rawText: item.rawText }, restrictions)
            : null;
          return (
            <div key={index} className="flex flex-col gap-1 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <div className="flex items-start gap-2">
                <input
                  aria-label={`Ingrediente ${index + 1}`}
                  value={item.rawText}
                  onChange={(e) => update(index, { rawText: e.target.value, quantity: null, unit: null })}
                  className="w-full bg-transparent outline-none"
                  placeholder="Ex.: 2 xícaras de farinha de trigo"
                />
                <button
                  type="button"
                  aria-label="Remover ingrediente"
                  onClick={() => setIngredients((list) => list.filter((_, i) => i !== index))}
                  className="text-zinc-400"
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <label className="flex items-center gap-1">
                  item:
                  <input
                    value={item.name}
                    onChange={(e) => update(index, { name: e.target.value })}
                    className="w-40 border-b border-dashed border-zinc-300 bg-transparent outline-none dark:border-zinc-700"
                  />
                </label>
                {c && <IngredientBadge check={c} />}
              </div>
              {c?.status === "desconhecido" && (
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  Tente o nome mais comum do ingrediente no campo &quot;item&quot; (ex.: &quot;páprica&quot;).
                </p>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setIngredients((list) => [...list, { rawText: "", name: "", quantity: null, unit: null }])}
          className={ui.link}
        >
          + Adicionar ingrediente
        </button>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="font-medium">Modo de preparo</span>
        <textarea rows={8} value={steps} onChange={(e) => setSteps(e.target.value)} className={ui.input} />
        <span className={ui.small}>Um passo por linha.</span>
      </label>

      <label className="flex flex-col gap-2">
        <span className="font-medium">Fonte</span>
        <input value={sourceName} onChange={(e) => setSourceName(e.target.value)} className={ui.input} />
        {draft.sourceUrl && (
          <a href={draft.sourceUrl} target="_blank" rel="noreferrer" className={`${ui.small} underline`}>
            Abrir original
          </a>
        )}
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <button type="button" onClick={save} disabled={saving} className={ui.primary}>
          {saving ? "Salvando…" : "Salvar no livro"}
        </button>
        <button type="button" onClick={onRestart} className={ui.secondary}>
          Descartar e importar outra
        </button>
      </div>
    </div>
  );
}
