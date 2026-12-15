import { listPantry, type PantryItem } from "@/lib/pantry";
import { deleteItemAction, toggleItemAction } from "@/lib/pantry/actions";
import { requireRestrictions } from "@/lib/restrictions";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/components/ui";
import { BackLink } from "@/components/back-link";
import { PantryInput } from "./pantry-input";

function ItemRow({ item }: { item: PantryItem }) {
  const next = item.status === "tenho" ? "acabou" : "tenho";
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <span className={`flex min-w-0 items-center gap-2 ${item.status === "acabou" ? "text-muted line-through" : ""}`}>
        {item.status === "tenho" && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-primary" />}
        <span className="truncate">{item.name}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <form action={toggleItemAction}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="status" value={next} />
          <button className={`rounded-full px-3 py-1.5 text-xs font-semibold ${item.status === "tenho" ? "bg-sage text-ink" : "bg-lime text-ink"}`}>
            {item.status === "tenho" ? "Acabou" : "Comprei"}
          </button>
        </form>
        <form action={deleteItemAction}>
          <input type="hidden" name="id" value={item.id} />
          <button
            className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-sage hover:text-danger"
            aria-label={`Apagar ${item.name}`}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </svg>
          </button>
        </form>
      </span>
    </li>
  );
}

export default async function DespensaPage() {
  await requireRestrictions();
  const items = await listPantry();
  const supabase = await createClient();
  const { data: credits } = await supabase.rpc("credits_left");
  const tenho = items.filter((i) => i.status === "tenho").sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const acabou = items.filter((i) => i.status === "acabou");

  return (
    <main className={ui.page}>
      <div className="flex items-center gap-3">
        <BackLink href="/" label="Voltar ao início" />
        <h1 className={ui.h1}>Despensa</h1>
      </div>
      <div className="flex flex-col gap-1">
        <p className={ui.small}>
          O que você tem em casa. Sal, açúcar, óleo, azeite e pimenta-do-reino contam como &quot;tem&quot; sempre.
        </p>
      </div>

      <PantryInput creditsLeft={typeof credits === "number" ? credits : null} />

      <section className="flex flex-col gap-3">
        <h2 className={ui.h2}>Tem em casa ({tenho.length})</h2>
        {tenho.length === 0 ? (
          <p className={ui.small}>Nada por aqui ainda. Escreva o que comprou ou mande uma foto.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-3xl bg-card px-5">
            {tenho.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </ul>
        )}
      </section>

      {acabou.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className={ui.h2}>Acabou ({acabou.length})</h2>
          <ul className="flex flex-col divide-y divide-line rounded-3xl bg-card px-5">
            {acabou.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
