import { ui } from "@/components/ui";

// Aparece na hora do toque enquanto o servidor monta a próxima tela.
// Sem ele, o app parece travado até a página chegar.
export default function Loading() {
  return (
    <main className={ui.page} aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      <div className="h-7 w-2/3 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-4 w-full animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-12 w-full animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-12 w-full animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-12 w-full animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900" />
    </main>
  );
}
