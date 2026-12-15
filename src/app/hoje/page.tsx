import Link from "next/link";
import { requireRestrictions } from "@/lib/restrictions";
import { createClient } from "@/lib/supabase/server";
import type { Meal } from "@/lib/catalog/types";
import { ui } from "@/components/ui";
import { SuggestFlow } from "./suggest-flow";

/** Refeição mais provável pela hora de Brasília. */
function mealNow(): Meal {
  const h = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()),
  );
  if (h < 10) return "cafe";
  if (h < 15) return "almoco";
  if (h < 18) return "lanche";
  return "jantar";
}

export default async function HojePage() {
  await requireRestrictions();
  const supabase = await createClient();
  const { data: credits } = await supabase.rpc("credits_left");

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <Link href="/" aria-label="Voltar ao início" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage text-ink">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </Link>
        <h1 className={ui.h1}>O que cozinho hoje?</h1>
      </div>
      <div className="flex flex-col gap-1">
        <p className={ui.small}>
          Cruzo seu livro, o catálogo e sua{" "}
          <Link href="/despensa" className="text-primary underline underline-offset-4">
            despensa
          </Link>{" "}
          e sugiro até 3 opções. Você decide.
        </p>
      </div>
      <SuggestFlow creditsLeft={typeof credits === "number" ? credits : null} initialMeal={mealNow()} />
    </main>
  );
}
