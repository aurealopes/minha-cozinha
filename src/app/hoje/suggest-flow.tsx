"use client";

import { useState, useTransition } from "react";
import { ALLERGENS } from "@/lib/allergy/allergens";
import { chooseAction, suggestAction, type SuggestResult } from "@/lib/agent/actions";
import { MINUTES } from "@/lib/agent/schema";
import { MEALS, MEAL_LABEL, type Meal } from "@/lib/catalog/types";
import { SubmitButton } from "@/components/submit-button";
import { ui } from "@/components/ui";

const chip = (on: boolean) =>
  `rounded-full border px-4 py-2 text-sm ${
    on ? "border-foreground bg-foreground text-background" : "border-zinc-300 dark:border-zinc-700"
  }`;

export function SuggestFlow({ creditsLeft, initialMeal }: { creditsLeft: number | null; initialMeal: Meal }) {
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [minutes, setMinutes] = useState<(typeof MINUTES)[number]>(40);
  const [result, setResult] = useState<SuggestResult | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const [pending, start] = useTransition();

  const credits = result?.creditsLeft ?? creditsLeft;

  function ask(more: boolean) {
    const exclude = more ? shown : [];
    start(async () => {
      const res = await suggestAction({ meal, minutes, exclude });
      setResult(res);
      if (res.status === "ok") setShown([...exclude, ...res.suggestions.map((s) => s.id)]);
      else if (!more) setShown([]);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Qual refeição?</legend>
        <div className="flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <button key={m} type="button" onClick={() => setMeal(m)} className={chip(meal === m)} aria-pressed={meal === m}>
              {MEAL_LABEL[m]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Quanto tempo você tem?</legend>
        <div className="flex flex-wrap gap-2">
          {MINUTES.map((t) => (
            <button key={t} type="button" onClick={() => setMinutes(t)} className={chip(minutes === t)} aria-pressed={minutes === t}>
              {t === 60 ? "1 hora" : `${t} min`}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" onClick={() => ask(false)} disabled={pending} className={ui.primary}>
        {pending ? "Pensando…" : "Sugerir"}
      </button>
      <p className={ui.small}>
        Cada pedido gasta 1 crédito{credits !== null ? ` (você tem ${credits} hoje)` : ""}. Alergias e preferências são
        aplicadas antes, por regra.
      </p>

      {result?.status === "erro" && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {result.message}
        </p>
      )}
      {result?.status === "vazio" && (
        <div role="status" className="rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
          <p className="font-medium">{result.message}</p>
        </div>
      )}

      {result?.status === "ok" && (
        <section className="flex flex-col gap-4" aria-live="polite">
          {result.mode === "regra" && (
            <p className={ui.small}>
              {credits === 0
                ? "Seus créditos de hoje acabaram: estas são as melhores opções pela sua despensa, sem a explicação da IA."
                : "A IA não respondeu agora: estas são as melhores opções pela sua despensa."}
            </p>
          )}
          <ol className="flex flex-col gap-4">
            {result.suggestions.map((s, i) => (
              <li key={s.id} className="flex flex-col gap-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
                <div className="flex flex-col gap-1">
                  <span className="text-lg font-medium">{s.title}</span>
                  <span className={ui.small}>
                    {[s.totalMinutes ? `${s.totalMinutes} min` : "tempo não informado", s.origin === "livro" ? "do seu livro" : "do catálogo"].join(" · ")}
                  </span>
                </div>
                <p>{s.reason}</p>
                <div className="flex flex-col gap-1 text-sm">
                  {s.have.length > 0 && <span>✓ Usa: {s.have.join(", ")}</span>}
                  {s.missing.length > 0 && <span className="text-zinc-600 dark:text-zinc-400">Falta: {s.missing.join(", ")}</span>}
                </div>
                {s.labelChecks.length > 0 && (
                  <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    Confira o rótulo:{" "}
                    {s.labelChecks
                      .map((l) =>
                        l.allergens.length
                          ? `${l.rawText} (pode ter ${l.allergens.map((a) => ALLERGENS[a].label.toLowerCase()).join(", ")})`
                          : l.rawText,
                      )
                      .join("; ")}
                  </div>
                )}
                <form action={chooseAction}>
                  <input type="hidden" name="evento" value={result.eventId ?? ""} />
                  <input type="hidden" name="posicao" value={i} />
                  <input type="hidden" name="href" value={s.href} />
                  <SubmitButton className={`${ui.secondary} w-full`} pendingText="Abrindo…">
                    Quero esta
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => ask(true)} disabled={pending} className="text-sm underline">
            {pending ? "Buscando…" : "Mostrar outras"}
          </button>
        </section>
      )}
    </div>
  );
}
