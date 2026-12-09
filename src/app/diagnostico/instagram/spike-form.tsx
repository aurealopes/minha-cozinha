"use client";

import { useActionState } from "react";
import { runInstagramSpike } from "./actions";

export function SpikeForm() {
  const [state, action, pending] = useActionState(runInstagramSpike, null);

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-3">
        <textarea
          name="links"
          rows={10}
          required
          placeholder="https://www.instagram.com/p/..."
          className="rounded-md border border-zinc-300 p-3 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          disabled={pending}
          className="self-start rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-60"
        >
          {pending ? "Testando…" : "Rodar teste"}
        </button>
      </form>

      {state && "error" in state && (
        <p role="alert" className="text-sm text-red-600">{state.error}</p>
      )}

      {state && "report" in state && state.report && (
        <section className="flex flex-col gap-4 text-sm">
          <p className="text-lg font-semibold">
            {state.report.ok} de {state.report.total} lidos (
            {Math.round(state.report.rate * 100)}%) · meta do ADR: 60%
          </p>
          <ul>
            {state.report.byMethod.map((m) => (
              <li key={m.method}>
                {m.method}: {m.ok}
              </li>
            ))}
          </ul>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b">
                <th className="py-1">Link</th>
                <th>og-browser</th>
                <th>og-crawler</th>
                <th>embed</th>
                <th>Legenda (início)</th>
              </tr>
            </thead>
            <tbody>
              {state.report.results.map((r) => (
                <tr key={r.input} className="border-b align-top">
                  <td className="py-1 font-mono">{r.shortcode ?? "link inválido"}</td>
                  {(["og-browser", "og-crawler", "embed"] as const).map((m) => {
                    const a = r.attempts.find((x) => x.method === m);
                    return (
                      <td key={m}>
                        {a ? (a.note ? `✗ ${a.status ?? "—"} ${a.note}` : `✓ ${a.caption?.length} car.`) : "—"}
                      </td>
                    );
                  })}
                  <td className="max-w-xs whitespace-pre-wrap">
                    {r.best?.caption?.slice(0, 160) ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <details>
            <summary className="cursor-pointer">JSON completo (para colar na conversa)</summary>
            <pre className="mt-2 max-h-96 overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">
              {JSON.stringify(
                {
                  ...state.report,
                  results: state.report.results.map((r) => ({
                    ...r,
                    attempts: r.attempts.map((a) => ({ ...a, caption: a.caption?.slice(0, 80) })),
                    best: r.best?.method ?? null,
                  })),
                },
                null,
                2,
              )}
            </pre>
          </details>
        </section>
      )}
    </div>
  );
}
