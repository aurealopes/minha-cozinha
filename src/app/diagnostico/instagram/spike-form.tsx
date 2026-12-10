"use client";

import { useState } from "react";
import type { LinkResult, Method } from "@/lib/spikes/instagram";
import { checkInstagramLink } from "./actions";

const METHODS: Method[] = ["og-browser", "og-crawler", "embed"];

type Row = LinkResult | { input: string; error: string };

export function SpikeForm() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function run(formData: FormData) {
    const links = String(formData.get("links") ?? "")
      .split(/\s+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (links.length === 0 || links.length > 30) {
      setFormError("Cole de 1 a 30 links, um por linha.");
      return;
    }
    setFormError(null);
    setRows([]);
    setTotal(links.length);
    setRunning(true);

    for (const link of links) {
      let row: Row;
      try {
        const res = await checkInstagramLink(link);
        row = "result" in res ? res.result : { input: link, error: res.error };
      } catch (e) {
        row = { input: link, error: `falha na chamada: ${String(e)}` };
      }
      setRows((prev) => [...prev, row]);
      // Pausa entre links para não parecer ataque e não ser bloqueado no meio.
      await new Promise((r) => setTimeout(r, 800));
    }
    setRunning(false);
  }

  const results = rows.filter((r): r is LinkResult => !("error" in r));
  const ok = results.filter((r) => r.ok).length;
  const done = rows.length;
  const rate = done ? ok / done : 0;
  const byMethod = METHODS.map((m) => ({
    method: m,
    ok: results.filter((r) => r.attempts.some((a) => a.method === m && !a.note)).length,
  }));

  const json = {
    total: done,
    ok,
    rate: Math.round(rate * 100) / 100,
    byMethod,
    results: rows.map((r) =>
      "error" in r
        ? r
        : {
            shortcode: r.shortcode,
            ok: r.ok,
            best: r.best?.method ?? null,
            attempts: r.attempts.map((a) => ({
              method: a.method,
              status: a.status,
              ms: a.ms,
              chars: a.caption?.length ?? 0,
              note: a.note,
              start: a.caption?.slice(0, 60),
            })),
          },
    ),
  };

  return (
    <div className="flex flex-col gap-6">
      <form action={run} className="flex flex-col gap-3">
        <textarea
          name="links"
          rows={10}
          required
          placeholder="https://www.instagram.com/p/..."
          className="rounded-md border border-zinc-300 p-3 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          disabled={running}
          className="self-start rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-60"
        >
          {running ? `Testando ${done + 1} de ${total}…` : "Rodar teste"}
        </button>
      </form>

      {formError && (
        <p role="alert" className="text-sm text-red-600">{formError}</p>
      )}

      {done > 0 && (
        <section className="flex flex-col gap-4 text-sm">
          <p className="text-lg font-semibold">
            {ok} de {done} lidos ({Math.round(rate * 100)}%) · meta do ADR: 60%
            {running && ` · em andamento (${done}/${total})`}
          </p>
          <ul>
            {byMethod.map((m) => (
              <li key={m.method}>
                {m.method}: {m.ok}
              </li>
            ))}
          </ul>
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b">
                <th className="py-1">Link</th>
                {METHODS.map((m) => (
                  <th key={m}>{m}</th>
                ))}
                <th>Legenda (início)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) =>
                "error" in r ? (
                  <tr key={i} className="border-b align-top">
                    <td className="py-1 font-mono break-all">{r.input}</td>
                    <td colSpan={4} className="text-red-600">{r.error}</td>
                  </tr>
                ) : (
                  <tr key={i} className="border-b align-top">
                    <td className="py-1 font-mono">{r.shortcode ?? "link inválido"}</td>
                    {METHODS.map((m) => {
                      const a = r.attempts.find((x) => x.method === m);
                      return (
                        <td key={m}>
                          {a
                            ? a.note
                              ? `✗ ${a.status ?? "—"} ${a.note}`
                              : `✓ ${a.caption?.length} car.`
                            : "—"}
                        </td>
                      );
                    })}
                    <td className="max-w-xs whitespace-pre-wrap">
                      {r.best?.caption?.slice(0, 160) ?? "—"}
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
          {!running && (
            <details open>
              <summary className="cursor-pointer">JSON do resultado (copie e cole na conversa)</summary>
              <pre className="mt-2 max-h-96 overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">
                {JSON.stringify(json, null, 2)}
              </pre>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
