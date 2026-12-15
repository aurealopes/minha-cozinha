"use client";

import { useActionState, useState, useTransition } from "react";
import { compressImage } from "@/lib/compress-image";
import { confirmPantryAction, readPantryAction, type ReadState } from "@/lib/pantry/actions";
import type { PantryStatus, Proposal } from "@/lib/pantry/schema";
import { ui } from "@/components/ui";

type Row = { name: string; status: PantryStatus; keep: boolean; original: string };

/** Lista proposta pela IA: a pessoa desmarca, corrige e confirma. Nada grava antes disso. */
function ConfirmList({
  kind,
  items,
  onDone,
  onCancel,
}: {
  kind: "texto" | "foto";
  items: Proposal;
  onDone: (saved: number) => void;
  onCancel: () => void;
}) {
  const [rows, setRows] = useState<Row[]>(items.map((i) => ({ ...i, keep: true, original: i.name })));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  function confirm() {
    setError(null);
    const kept = rows.filter((r) => r.keep && r.name.trim());
    start(async () => {
      const res = await confirmPantryAction({
        kind,
        recognized: rows.length,
        edited: rows.filter((r) => !r.keep || r.name.trim() !== r.original).length,
        items: kept.map((r) => ({ name: r.name, status: r.status })),
      });
      if (res.ok) onDone(res.saved);
      else setError(res.message);
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <p className={ui.h2}>Confira antes de salvar</p>
      <p className={ui.small}>Desmarque o que estiver errado e corrija os nomes, se precisar.</p>
      <ul className="flex flex-col gap-3">
        {rows.map((r, i) => (
          <li key={i} className={`flex items-center gap-2 ${r.keep ? "" : "opacity-50"}`}>
            <input
              type="checkbox"
              checked={r.keep}
              onChange={(e) => set(i, { keep: e.target.checked })}
              aria-label={`Incluir ${r.name}`}
              className="size-5 shrink-0 accent-primary"
            />
            <input
              value={r.name}
              onChange={(e) => set(i, { name: e.target.value })}
              className="min-w-0 flex-1 rounded-lg border border-line bg-white/60 px-2 py-1.5 focus:border-primary focus:outline-none"
              aria-label="Nome do item"
              maxLength={80}
            />
            <button
              type="button"
              onClick={() => set(i, { status: r.status === "tenho" ? "acabou" : "tenho" })}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
                r.status === "tenho"
                  ? "bg-lime text-ink"
                  : "bg-sage text-ink"
              }`}
              aria-label={`Estado de ${r.name}: ${r.status}. Tocar para trocar.`}
            >
              {r.status === "tenho" ? "Tenho" : "Acabou"}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}
      <button type="button" onClick={confirm} disabled={pending} className={ui.primary}>
        {pending ? "Salvando…" : `Confirmar ${rows.filter((r) => r.keep).length} itens`}
      </button>
      <button type="button" onClick={onCancel} className="text-sm text-muted underline underline-offset-4">
        Descartar
      </button>
    </div>
  );
}

export function PantryInput({ creditsLeft }: { creditsLeft: number | null }) {
  const [state, formAction, pending] = useActionState<ReadState, FormData>(readPantryAction, { status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [closed, setClosed] = useState(-1);
  const [saved, setSaved] = useState<number | null>(null);
  const [text, setText] = useState("");

  const credits = "creditsLeft" in state && state.creditsLeft !== undefined ? state.creditsLeft : creditsLeft;

  async function submit(formData: FormData) {
    setSaved(null);
    const file = formData.get("imagem");
    if (file instanceof File && file.size > 0) {
      formData.set("modo", "foto");
      try {
        formData.set("imagem", await compressImage(file));
      } catch {
        // Navegador sem suporte: manda o original e o servidor confere o tamanho.
      }
    } else {
      formData.set("modo", "texto");
      formData.delete("imagem");
    }
    setAttempt((n) => n + 1);
    formAction(formData);
  }

  if (state.status === "proposal" && closed !== attempt) {
    return (
      <ConfirmList
        key={attempt}
        kind={state.kind}
        items={state.items}
        onDone={(n) => {
          setSaved(n);
          setText("");
          setClosed(attempt);
        }}
        onCancel={() => setClosed(attempt)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-5">
      <form action={submit} className="flex flex-col gap-3">
        <label htmlFor="texto" className={ui.label}>
          O que mudou na sua cozinha?
        </label>
        <textarea
          id="texto"
          name="texto"
          rows={2}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex.: acabou o leite, comprei frango, tomate e arroz"
          className={ui.input}
        />
        <p className={ui.small}>Dica: no iPhone, toque no microfone do teclado para falar em vez de digitar.</p>
        <button type="submit" disabled={pending || text.trim().length < 2} className={ui.primary}>
          {pending ? "Lendo…" : "Atualizar despensa"}
        </button>
      </form>

      <form action={submit} className="flex flex-col gap-2">
        <label className={`${ui.secondary} cursor-pointer`}>
          {pending ? "Lendo a foto…" : "Foto da compra ou do cupom"}
          <input
            type="file"
            name="imagem"
            accept="image/*"
            className="sr-only"
            disabled={pending}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          />
        </label>
        <p className={ui.small}>
          Foto de itens na bancada, da sacola ou do cupom fiscal. Gasta 1 crédito
          {credits !== null ? ` (você tem ${credits} hoje)` : ""}. A foto não é guardada.
        </p>
      </form>

      {state.status === "error" && closed !== attempt && (
        <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">
          {state.message}
        </p>
      )}
      {saved !== null && (
        <p role="status" className="rounded-2xl bg-lime px-4 py-3 text-sm font-medium">
          {saved} {saved === 1 ? "item salvo" : "itens salvos"} na despensa.
        </p>
      )}
    </div>
  );
}
