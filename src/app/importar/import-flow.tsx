"use client";

import { useActionState, useState } from "react";
import type { Restrictions } from "@/lib/allergy/check";
import { extractAction, saveRecipeAction, type ExtractState } from "@/lib/import/actions";
import { RecipeForm } from "@/components/recipe/recipe-form";
import { ui } from "@/components/ui";

type Mode = "link" | "texto" | "print";

const TABS: { mode: Mode; label: string }[] = [
  { mode: "link", label: "Link" },
  { mode: "texto", label: "Colar texto" },
  { mode: "print", label: "Print do post" },
];

/** Reduz o print no celular antes de enviar: menos dados e dentro do limite do servidor. */
async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  return blob ? new File([blob], "print.jpg", { type: "image/jpeg" }) : file;
}

export function ImportFlow({
  restrictions,
  creditsLeft,
}: {
  restrictions: Restrictions;
  creditsLeft: number | null;
}) {
  const [state, formAction, pending] = useActionState<ExtractState, FormData>(extractAction, {
    status: "idle",
  });
  const [mode, setMode] = useState<Mode>("link");
  const [link, setLink] = useState("");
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
          formData.set("imagem", await compressImage(file));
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
      <div role="tablist" className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.mode}
            type="button"
            role="tab"
            aria-selected={mode === t.mode}
            onClick={() => setMode(t.mode)}
            className={`rounded-full px-4 py-2 text-sm ${
              mode === t.mode ? "bg-foreground text-background" : "border border-zinc-300 dark:border-zinc-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form action={submit} className="flex flex-col gap-4">
        {mode === "link" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="link" className="font-medium">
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
              <button type="button" onClick={pasteLink} className={`${ui.secondary} px-4`}>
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
            <label htmlFor="texto" className="font-medium">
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
            <label htmlFor="imagem" className="font-medium">
              Print do post com a receita
            </label>
            <input id="imagem" name="imagem" type="file" accept="image/*" required />
            <input name="fonte" placeholder="De onde veio? (opcional, ex.: @perfil)" className={ui.input} />
            <p className={ui.small}>A imagem é usada só para ler a receita e não fica guardada.</p>
          </div>
        )}

        {state.status === "error" && (
          <div role="alert" className="flex flex-col gap-2 text-sm text-red-700 dark:text-red-400">
            <p>{state.message}</p>
            {state.offerFallback && mode === "link" && (
              <div className="flex gap-3">
                <button type="button" className="underline" onClick={() => setMode("texto")}>
                  Colar o texto
                </button>
                <button type="button" className="underline" onClick={() => setMode("print")}>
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
