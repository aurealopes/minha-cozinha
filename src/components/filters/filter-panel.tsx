import Link from "next/link";
import { MEALS, MEAL_LABEL } from "@/lib/catalog/types";
import {
  PROTEINS,
  PROTEIN_LABEL,
  TIMES,
  TIME_LABEL,
  activeCount,
  filterHref,
  type Filters,
} from "@/lib/filters";
import type { Coverage } from "@/lib/pantry/match";
import { ui } from "@/components/ui";

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm ${
    on ? "border-foreground bg-foreground text-background" : "border-zinc-300 dark:border-zinc-700"
  }`;

function Group<T extends string>({
  label,
  base,
  f,
  field,
  options,
  labels,
  allLabel,
}: {
  label: string;
  base: string;
  f: Filters;
  field: "refeicao" | "tempo" | "proteina" | "dieta";
  options: readonly T[];
  labels: Record<T, string>;
  allLabel: string;
}) {
  const current = f[field] as T | null;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <Link href={filterHref(base, f, { [field]: null })} className={chip(current === null)} aria-current={current === null || undefined}>
          {allLabel}
        </Link>
        {options.map((o) => (
          <Link
            key={o}
            href={filterHref(base, f, { [field]: o })}
            className={chip(current === o)}
            aria-current={current === o || undefined}
          >
            {labels[o]}
          </Link>
        ))}
      </div>
    </fieldset>
  );
}

/** Busca + painel de filtros (links, sem JavaScript). O estado mora na URL. */
export function FilterPanel({
  base,
  f,
  showMeal,
  placeholder,
}: {
  base: string;
  f: Filters;
  showMeal: boolean;
  placeholder: string;
}) {
  const n = activeCount(f);
  return (
    <div className="flex flex-col gap-3">
      <form className="flex gap-2" role="search" action={base}>
        <input name="q" defaultValue={f.q} placeholder={placeholder} className={ui.input} aria-label={placeholder} />
        {f.refeicao && <input type="hidden" name="refeicao" value={f.refeicao} />}
        {f.tempo && <input type="hidden" name="tempo" value={f.tempo} />}
        {f.proteina && <input type="hidden" name="proteina" value={f.proteina} />}
        {f.dieta && <input type="hidden" name="dieta" value={f.dieta} />}
        {f.todas && <input type="hidden" name="todas" value="1" />}
        {f.tenho && <input type="hidden" name="tenho" value="1" />}
        <button className={`${ui.secondary} px-4`}>Buscar</button>
      </form>

      <Link
        href={filterHref(base, f, { tenho: !f.tenho })}
        className={`${chip(f.tenho)} self-start`}
        aria-current={f.tenho || undefined}
      >
        {f.tenho ? "✓ " : ""}Usa o que tenho
      </Link>

      <details open={n > 0} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
        <summary className="cursor-pointer font-medium">
          Filtros{n > 0 ? ` (${n})` : ""}
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          {showMeal && (
            <Group label="Refeição" base={base} f={f} field="refeicao" options={MEALS} labels={MEAL_LABEL} allLabel="Todas" />
          )}
          <Group label="Tempo" base={base} f={f} field="tempo" options={TIMES} labels={TIME_LABEL} allLabel="Qualquer" />
          <Group label="Proteína" base={base} f={f} field="proteina" options={PROTEINS} labels={PROTEIN_LABEL} allLabel="Todas" />
          <Group
            label="Dieta"
            base={base}
            f={f}
            field="dieta"
            options={["vegetariana", "vegana"] as const}
            labels={{ vegetariana: "Vegetariana", vegana: "Vegana" }}
            allLabel="Todas"
          />
          {n > 0 && (
            <Link href={filterHref(base, f, { refeicao: null, tempo: null, proteina: null, dieta: null })} className={ui.link}>
              Limpar filtros
            </Link>
          )}
        </div>
      </details>
    </div>
  );
}

/** Aviso de quantas receitas ficaram escondidas por alergia, com o link para mostrar. */
export function BlockedToggle({ base, f, hidden }: { base: string; f: Filters; hidden: number }) {
  if (f.todas) {
    return (
      <Link href={filterHref(base, f, { todas: false })} className={ui.link}>
        Esconder as receitas com meus alergênicos
      </Link>
    );
  }
  if (hidden === 0) return null;
  return (
    <p className={ui.small}>
      {hidden} {hidden === 1 ? "receita escondida porque tem" : "receitas escondidas porque têm"} ingrediente que você marcou
      como alergia.{" "}
      <Link href={filterHref(base, f, { todas: true })} className="underline">
        Mostrar mesmo assim
      </Link>
    </p>
  );
}

/** "Você tem 3 de 5 · falta: x, y", mostrado com o filtro "Usa o que tenho". */
export function CoverageLine({ coverage }: { coverage: Coverage | null }) {
  if (!coverage) return null;
  const total = coverage.have.length + coverage.missing.length;
  if (total === 0) return <span className="text-sm text-green-700 dark:text-green-400">Só básicos</span>;
  return (
    <span className="text-sm">
      <span className={coverage.missing.length === 0 ? "text-green-700 dark:text-green-400" : ""}>
        Você tem {coverage.have.length} de {total}
      </span>
      {coverage.missing.length > 0 && (
        <span className="text-zinc-500 dark:text-zinc-400"> · falta: {coverage.missing.join(", ")}</span>
      )}
    </span>
  );
}
