import { BackLink } from "@/components/back-link";
import { requireRestrictions } from "@/lib/restrictions";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/components/ui";
import { ImportFlow } from "./import-flow";

export default async function ImportarPage({ searchParams }: PageProps<"/importar">) {
  const r = await requireRestrictions();
  const params = await searchParams;
  // Vem da busca em sites do "O que cozinho hoje?": o link já chega preenchido.
  const url = typeof params.url === "string" && /^https?:\/\//.test(params.url) ? params.url.slice(0, 2000) : "";
  const supabase = await createClient();
  const { data: left } = await supabase.rpc("credits_left");

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <BackLink href="/" label="Voltar ao início" />
        <h1 className={ui.h1}>Importar receita</h1>
      </div>
      <ImportFlow
        restrictions={{ allergens: r.allergens, otherAllergies: r.otherAllergies }}
        creditsLeft={typeof left === "number" ? left : null}
        initialLink={url}
      />
    </main>
  );
}
