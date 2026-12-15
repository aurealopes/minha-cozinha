import { ui } from "@/components/ui";

// Aparece na hora do toque enquanto o servidor monta a próxima tela.
// Sem ele, o app parece travado até a página chegar.
export default function Loading() {
  return (
    <main className={ui.page} aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="h-7 w-2/3 animate-pulse rounded-lg bg-sage" />
      <div className="h-4 w-full animate-pulse rounded bg-sage" />
      <div className="h-12 w-full animate-pulse rounded-full bg-sage" />
      <div className="h-12 w-full animate-pulse rounded-full bg-sage" />
      <div className="h-12 w-full animate-pulse rounded-full bg-sage" />
    </main>
  );
}
