"use client";

import { useState, useTransition } from "react";
import { checkIngredient, checkRecipe, type Restrictions } from "@/lib/allergy/check";
import type { Draft, DraftIngredient, SaveInput } from "@/lib/import/schema";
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

/**
 * Formulário da receita: revisão do que a IA leu (importar) e edição (livro).
 * Nada é salvo até o clique no botão principal; o servidor revalida tudo.
 */
export function RecipeForm({
  draft,
  restrictions,
  onSubmit,
  submitLabel,
  secondary,
  onRestart,
}: {
  draft: Draft;
  restrictions: Restrictions;
  onSubmit: (input: SaveInput) => Promise<{ ok: false; message: string } | void>;
  submitLabel: string;
  secondary: { label: string; onClick: () => void };
  /** Só na importação: volta para colar o texto ou mandar print. */
  onRestart?: () => void;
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
      const result = await onSubmit({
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
      if (result) setError(result.message);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {draft.missing.length > 0 && (
        <div className="rounded-2xl bg-warn-soft p-4 text-sm text-warn">
          <p>
            O conteúdo não trouxe {draft.missing.map((m) => MISSING_LABEL[m]).join(", ")}. Complete à mão
            {onRestart && (
              <>
                {" "}ou{" "}
                <button type="button" onClick={onRestart} className="underline">
                  cole o texto ou mande um print
                </button>
              </>
            )}
            .
          </p>
        </div>
      )}

      <RecipeWarning check={check} />

      <label className="flex flex-col gap-2">
        <span className={ui.label}>Nome</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={ui.input} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-2">
          <span className={ui.label}>Porções</span>
          <input inputMode="numeric" value={servings} onChange={(e) => setServings(e.target.value)} className={ui.input} />
        </label>
        <label className="flex flex-col gap-2">
          <span className={ui.label}>Tempo (min)</span>
          <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={ui.input} />
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={`${ui.label} mb-2`}>Ingredientes</legend>
        {ingredients.map((item, index) => {
          const c = item.rawText.trim()
            ? checkIngredient({ name: item.name || item.rawText, rawText: item.rawText }, restrictions)
            : null;
          return (
            <div key={index} className="flex flex-col gap-2 rounded-2xl bg-card p-4">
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
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-line hover:text-ink"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <label className="flex items-center gap-1">
                  item:
                  <input
                    value={item.name}
                    onChange={(e) => update(index, { name: e.target.value })}
                    className="w-40 border-b border-dashed border-muted/50 bg-transparent text-ink outline-none focus:border-primary"
                  />
                </label>
                {c && <IngredientBadge check={c} />}
              </div>
              {c?.status === "desconhecido" && (
                <p className="text-xs text-warn">
                  Tente o nome mais comum do ingrediente no campo &quot;item&quot; (ex.: &quot;páprica&quot;).
                </p>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setIngredients((list) => [...list, { rawText: "", name: "", quantity: null, unit: null }])}
          className="self-start rounded-full bg-sage px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-line"
        >
          + Adicionar ingrediente
        </button>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className={ui.label}>Modo de preparo</span>
        <textarea rows={8} value={steps} onChange={(e) => setSteps(e.target.value)} className={ui.input} />
        <span className={ui.small}>Um passo por linha.</span>
      </label>

      <label className="flex flex-col gap-2">
        <span className={ui.label}>Fonte</span>
        <input value={sourceName} onChange={(e) => setSourceName(e.target.value)} className={ui.input} />
        {draft.sourceUrl && (
          <a href={draft.sourceUrl} target="_blank" rel="noreferrer" className={ui.link}>
            Abrir original
          </a>
        )}
      </label>

      {error && (
        <p role="alert" className={`${ui.alert} text-sm`}>
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <button type="button" onClick={save} disabled={saving} className={ui.primary}>
          {saving ? "Salvando…" : submitLabel}
        </button>
        <button type="button" onClick={secondary.onClick} className={ui.secondary}>
          {secondary.label}
        </button>
      </div>
    </div>
  );
}
