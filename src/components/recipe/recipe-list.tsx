import Link from "next/link";
import type { ReactNode } from "react";

/** Lista de receitas em cartão (livro e catálogo). */
export function RecipeList({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col divide-y divide-line rounded-3xl bg-card px-5">{children}</ul>;
}

export function RecipeRow({
  href,
  title,
  meta,
  badges,
  extra,
}: {
  href: string;
  title: string;
  meta: string;
  badges?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 py-4">
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span className="font-medium leading-snug">{title}</span>
          {meta && <span className="text-sm text-muted">{meta}</span>}
          {badges}
          {extra}
        </span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </Link>
    </li>
  );
}
