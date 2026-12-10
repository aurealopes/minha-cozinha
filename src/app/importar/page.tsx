import Link from "next/link";
import { requireRestrictions } from "@/lib/restrictions";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/components/ui";
import { ImportFlow } from "./import-flow";

export default async function ImportarPage() {
  const r = await requireRestrictions();
  const supabase = await createClient();
  const { data: left } = await supabase.rpc("credits_left");

  return (
    <main className={ui.page}>
      <Link href="/" className={ui.link}>
        ← Início
      </Link>
      <h1 className={ui.h1}>Importar receita</h1>
      <ImportFlow
        restrictions={{ allergens: r.allergens, otherAllergies: r.otherAllergies }}
        creditsLeft={typeof left === "number" ? left : null}
      />
    </main>
  );
}
