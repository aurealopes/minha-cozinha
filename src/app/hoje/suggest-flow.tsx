"use client";

import { useState, useTransition } from "react";
import { ALLERGENS } from "@/lib/allergy/allergens";
import { chooseAction, suggestAction, type SuggestResult } from "@/lib/agent/actions";
import { MINUTES, type Suggestion } from "@/lib/agent/schema";
import { searchSitesAction, type SiteSearchResult } from "@/lib/sites/actions";
import { siteOf } from "@/lib/sites/recipes";
import { MEALS, MEAL_LABEL, type Meal } from "@/lib/catalog/types";
import { SubmitButton } from "@/components/submit-button";
import { ui } from "@/components/ui";

const chip = (on: boolean) =>
  `rounded-full px-4 py-2 text-sm transition-colors ${on ? "bg-ink text-canvas" : "bg-sage text-ink hover:bg-line"}`;

export function SuggestFlow({ creditsLeft, initialMeal }: { creditsLeft: number | null; initialMeal: Meal }) {
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [minutes, setMinutes] = useState<(typeof MINUTES)[number]>(40);
  const [result, setResult] = useState<SuggestResult | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const [sites, setSites] = useState<SiteSearchResult | null>(null);
  const [pending, start] = useTransition();

  const credits = sites?.creditsLeft ?? result?.creditsLeft ?? creditsLeft;

  function ask(more: boolean) {
    const exclude = more ? shown : [];
    start(async () => {
      const res = await suggestAction({ meal, minutes, exclude });
      setResult(res);
      setSites(null);
      if (res.status === "ok") setShown([...exclude, ...res.suggestions.map((s) => s.id)]);
      else if (!more) setShown([]);
    });
  }

  function searchSites() {
    start(async () => {
      setSites(await searchSitesAction({ meal, minutes, exclude: [] }));
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className={`${ui.label} mb-2`}>Qual refeição?</legend>
        <div className="flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <button key={m} type="button" onClick={() => setMeal(m)} className={chip(meal === m)} aria-pressed={meal === m}>
              {MEAL_LABEL[m]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className={`${ui.label} mb-2`}>Quanto tempo você tem?</legend>
        <div className="flex flex-wrap gap-2">
          {MINUTES.map((t) => (
            <button key={t} type="button" onClick={() => setMinutes(t)} className={chip(minutes === t)} aria-pressed={minutes === t}>
              {t === 60 ? "1 hora" : `${t} min`}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" onClick={() => ask(false)} disabled={pending} className={ui.primary}>
        {pending ? "Pensando…" : "Ver sugestões"}
      </button>
      <p className={ui.small}>
        Cada pedido gasta 1 crédito{credits !== null ? ` (você tem ${credits} hoje)` : ""}. Alergias e preferências são
        aplicadas antes, por regra.
      </p>

      {result?.status === "erro" && (
        <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-sm text-danger">
          {result.message}
        </p>
      )}
      {result?.status === "vazio" && (
        <div role="status" className="flex flex-col gap-3 rounded-3xl bg-card p-5">
          <p className="font-medium">{result.message}</p>
          {sites?.status !== "ok" && (
            <>
              <p className={ui.small}>
                Posso procurar em sites de receita (TudoGostoso, Panelinha e outros). As mesmas regras de alergia e
                tempo valem. Usa 2 créditos, só se eu achar alguma opção.
              </p>
              <button type="button" onClick={searchSites} disabled={pending} className={ui.secondary}>
                {pending ? "Procurando nos sites…" : "Buscar em sites"}
              </button>
            </>
          )}
          {sites && sites.status !== "ok" && (
            <p role="alert" className="text-sm text-ink">
              {sites.message}
            </p>
          )}
        </div>
      )}
      {result?.status === "vazio" && sites?.status === "ok" && (
        <section className="flex flex-col gap-4" aria-live="polite">
          <p className={ui.small}>
            Achei nestes sites. Confira a receita no site antes de cozinhar; para guardar, ela passa pela revisão da
            importação.
          </p>
          <ol className="flex flex-col gap-4">
            {sites.suggestions.map((s) => (
              <SuggestionCard key={s.id} s={s}>
                <div className="flex flex-col gap-2">
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className={`${ui.secondary} w-full`}>
                    Ver no site
                  </a>
                  <a href={`/importar?url=${encodeURIComponent(s.href)}`} className={`${ui.link} text-center`}>
                    Salvar no meu livro
                  </a>
                </div>
              </SuggestionCard>
            ))}
          </ol>
        </section>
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
              <SuggestionCard key={s.id} s={s}>
                <form action={chooseAction}>
                  <input type="hidden" name="evento" value={result.eventId ?? ""} />
                  <input type="hidden" name="posicao" value={i} />
                  <input type="hidden" name="href" value={s.href} />
                  <SubmitButton className={`${i === 0 ? ui.primary : ui.secondary} w-full`} pendingText="Abrindo…">
                    Cozinhar esta
                  </SubmitButton>
                </form>
              </SuggestionCard>
            ))}
          </ol>
          <button type="button" onClick={() => ask(true)} disabled={pending} className={ui.secondary}>
            {pending ? "Buscando…" : "Nenhuma serve? Outras ideias"}
          </button>
        </section>
      )}
    </div>
  );
}

function originLabel(s: Suggestion) {
  if (s.origin === "livro") return "Do seu livro";
  if (s.origin === "catalogo") return "Do catálogo";
  return `Do site ${siteOf(s.href)?.name ?? "externo"}`;
}

function Check() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-primary">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function SuggestionCard({ s, children }: { s: Suggestion; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <span className={`${ui.label} ${s.origin === "livro" ? "text-primary" : ""}`}>{originLabel(s)}</span>
          <span className={ui.small}>{s.totalMinutes ? `${s.totalMinutes} min` : "tempo não informado"}</span>
        </div>
        <span className="text-xl font-medium tracking-tight">{s.title}</span>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl bg-canvas p-4 text-sm">
        <span className="font-semibold">Por que essa</span>
        <p>{s.reason}</p>
        {s.have.length > 0 && (
          <span className="flex gap-2">
            <Check />
            <span>Usa o que você tem: {s.have.join(", ")}</span>
          </span>
        )}
        {s.missing.length > 0 && <span className="text-muted">Falta: {s.missing.join(", ")}</span>}
      </div>
      {s.labelChecks.length > 0 && (
        <div className="rounded-2xl bg-warn-soft p-3 text-sm text-warn">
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
      {children}
    </li>
  );
}
