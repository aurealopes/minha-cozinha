import Link from "next/link";

/** Botão redondo de voltar, usado no topo das telas internas. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sage text-ink transition-colors hover:bg-line"
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </Link>
  );
}
