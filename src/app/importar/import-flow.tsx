"use client";

import { useActionState, useState } from "react";
import type { Restrictions } from "@/lib/allergy/check";
import { extractAction, saveRecipeAction, type ExtractState } from "@/lib/import/actions";
import { RecipeForm } from "@/components/recipe/recipe-form";
import { compressImage } from "@/lib/compress-image";
import { ui } from "@/components/ui";

type Mode = "link" | "texto" | "print";

const TABS: { mode: Mode; label: string }[] = [
  { mode: "link", label: "Link" },
  { mode: "texto", label: "Colar texto" },
  { mode: "print", label: "Print do post" },
];

export function ImportFlow({
  restrictions,
  creditsLeft,
  initialLink = "",
}: {
  restrictions: Restrictions;
  creditsLeft: number | null;
  initialLink?: string;
}) {
  const [state, formAction, pending] = useActionState<ExtractState, FormData>(extractAction, {
    status: "idle",
  });
  const [mode, setMode] = useState<Mode>("link");
  const [link, setLink] = useState(initialLink);
  const [attempt, setAttempt] = useState(0);
  const [restarted, setRestarted] = useState(-1);

  const showDraft = state.status === "draft" && restarted !== attempt;
  if (showDraft) {
    return (
      <div className="flex flex-col gap-6">
        <p className={ui.lead}>Confira o que foi lido e corrija o que precisar antes de salvar.</p>
        <RecipeForm
          draft={state.draft}
          restrictions={restrictions}
          onSubmit={saveRecipeAction}
          submitLabel="Salvar no livro"
          secondary={{ label: "Descartar e importar outra", onClick: () => setRestarted(attempt) }}
          onRestart={() => setRestarted(attempt)}
        />
      </div>
    );
  }

  const credits = "creditsLeft" in state && state.creditsLeft !== undefined ? state.creditsLeft : creditsLeft;

  async function submit(formData: FormData) {
    formData.set("modo", mode);
    if (mode === "print") {
      const file = formData.get("imagem");
      if (file instanceof File && file.size > 0) {
        try {
          formData.set("imagem", await compressImage(file, "print.jpg"));
        } catch {
          // Navegador sem suporte: manda o original e o servidor confere o tamanho.
        }
      }
    }
    setAttempt((n) => n + 1);
    formAction(formData);
  }

  async function pasteLink() {
    try {
      setLink((await navigator.clipboard.readText()).trim());
    } catch {
      // Sem permissão para ler a área de transferência: a pessoa cola à mão.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" className="flex gap-1 rounded-full bg-sage p-1">
        {TABS.map((t) => (
          <button
            key={t.mode}
            type="button"
            role="tab"
            aria-selected={mode === t.mode}
            onClick={() => setMode(t.mode)}
            className={`flex-1 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
              mode === t.mode ? "bg-ink text-canvas" : "text-ink hover:bg-line"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form action={submit} className="flex flex-col gap-4">
        <div className={`${ui.card} flex flex-col gap-4`}>
        {mode === "link" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="link" className={ui.label}>
              Link do Instagram ou de um site de receitas
            </label>
            <div className="flex gap-2">
              <input
                id="link"
                name="link"
                type="url"
                inputMode="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://www.instagram.com/p/…"
                className={ui.input}
                required
              />
              <button
                type="button"
                onClick={pasteLink}
                className="shrink-0 rounded-full bg-sage px-4 text-sm font-medium text-ink transition-colors hover:bg-line"
              >
                Colar
              </button>
            </div>
            <p className={ui.small}>
              No Instagram: toque em ••• ou no avião de papel, depois em &quot;Copiar link&quot;.
            </p>
          </div>
        )}

        {mode === "texto" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="texto" className={ui.label}>
              Texto da receita
            </label>
            <textarea
              id="texto"
              name="texto"
              rows={8}
              className={ui.input}
              placeholder="Cole aqui a legenda ou o texto com ingredientes e modo de preparo"
              required
            />
            <input name="fonte" placeholder="De onde veio? (opcional, ex.: @perfil)" className={ui.input} />
          </div>
        )}

        {mode === "print" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="imagem" className={ui.label}>
              Print do post com a receita
            </label>
            <input id="imagem" name="imagem" type="file" accept="image/*" required className="text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-sage file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink" />
            <input name="fonte" placeholder="De onde veio? (opcional, ex.: @perfil)" className={ui.input} />
            <p className={ui.small}>A imagem é usada só para ler a receita e não fica guardada.</p>
          </div>
        )}

        </div>

        {state.status === "error" && (
          <div role="alert" className={`${ui.alert} flex flex-col gap-2 text-sm`}>
            <p>{state.message}</p>
            {state.offerFallback && mode === "link" && (
              <div className="flex gap-3">
                <button type="button" className="font-medium underline underline-offset-4" onClick={() => setMode("texto")}>
                  Colar o texto
                </button>
                <button type="button" className="font-medium underline underline-offset-4" onClick={() => setMode("print")}>
                  Mandar print
                </button>
              </div>
            )}
          </div>
        )}

        <button type="submit" disabled={pending || credits === 0} className={ui.primary}>
          {pending ? "Lendo a receita…" : "Ler receita"}
        </button>
        {credits !== null && (
          <p className={`${ui.small} text-center`}>
            Cada leitura usa 1 crédito de IA. Restam {credits} de 20 hoje.
          </p>
        )}
      </form>
    </div>
  );
}
