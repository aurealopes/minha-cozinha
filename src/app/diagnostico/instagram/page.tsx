import { SpikeForm } from "./spike-form";

// Teste de risco 2: leitura da legenda do Instagram pelo link (ADR 001, seção 2).
export const maxDuration = 30;

export default function InstagramSpikePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Teste: legenda do Instagram</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Cole uns 20 links de receitas (posts e reels, de perfis diferentes), um por linha.
        O servidor testa um link de cada vez, por três caminhos. Leva de 2 a 10 segundos
        por link. Deixe esta tela aberta até terminar (melhor no computador).
      </p>
      <SpikeForm />
    </main>
  );
}
