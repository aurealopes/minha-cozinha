"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginButton({ next }: { next: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const redirectTo = new URL("/auth/callback", window.location.origin);
    redirectTo.searchParams.set("next", next);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectTo.toString(),
        // Sempre mostra o seletor de contas do Google, em vez de entrar
        // direto na última conta usada no aparelho.
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={signIn}
        disabled={loading}
        className="rounded-full bg-foreground px-6 py-3 font-medium text-background disabled:opacity-60"
      >
        {loading ? "Abrindo o Google…" : "Entrar com Google"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          Não deu para entrar: {error}
        </p>
      )}
    </div>
  );
}
