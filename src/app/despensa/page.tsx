import Link from "next/link";
import { listPantry, type PantryItem } from "@/lib/pantry";
import { deleteItemAction, toggleItemAction } from "@/lib/pantry/actions";
import { requireRestrictions } from "@/lib/restrictions";
import { createClient } from "@/lib/supabase/server";
import { ui } from "@/components/ui";
import { PantryInput } from "./pantry-input";

function ItemRow({ item }: { item: PantryItem }) {
  const next = item.status === "tenho" ? "acabou" : "tenho";
  return (
    <li className="flex items-center justify-between gap-3 py-2">
      <span className={item.status === "acabou" ? "text-zinc-500 line-through" : ""}>{item.name}</span>
      <span className="flex shrink-0 items-center gap-3">
        <form action={toggleItemAction}>
          <input type="hidden" name="id" value={item.id} />
          <input type="hidden" name="status" value={next} />
          <button className="rounded-full border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700">
            {item.status === "tenho" ? "Acabou" : "Comprei"}
          </button>
        </form>
        <form action={deleteItemAction}>
          <input type="hidden" name="id" value={item.id} />
          <button className="text-xs text-zinc-500 underline" aria-label={`Apagar ${item.name}`}>
            Apagar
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
      <Link href="/" className={ui.link}>
        ← Início
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Despensa</h1>
        <p className={ui.small}>
          O que você tem em casa. Sal, açúcar, óleo, azeite e pimenta-do-reino contam como &quot;tem&quot; sempre.
        </p>
      </div>

      <PantryInput creditsLeft={typeof credits === "number" ? credits : null} />

      <section className="flex flex-col gap-1">
        <h2 className="font-medium">Tenho ({tenho.length})</h2>
        {tenho.length === 0 ? (
          <p className={ui.small}>Nada por aqui ainda. Escreva o que comprou ou mande uma foto.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {tenho.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </ul>
        )}
      </section>

      {acabou.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2 className="font-medium">Acabou ({acabou.length})</h2>
          <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
            {acabou.map((i) => (
              <ItemRow key={i.id} item={i} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
