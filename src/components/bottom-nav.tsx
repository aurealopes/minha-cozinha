"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Telas sem barra: antes do login, durante o onboarding e na privacidade (pública).
const HIDDEN = ["/login", "/comecar", "/auth", "/privacidade"];

const TABS: { href: string; label: string; match: string[]; icon: string }[] = [
  { href: "/", label: "Início", match: ["/"], icon: "M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z" },
  { href: "/hoje", label: "Hoje", match: ["/hoje"], icon: "M12 3v2M12 19v2M5 12H3M21 12h-2M7 7L5.6 5.6M18.4 18.4L17 17M7 17l-1.4 1.4M18.4 5.6L17 7M16 12a4 4 0 11-8 0 4 4 0 018 0z" },
  { href: "/despensa", label: "Despensa", match: ["/despensa"], icon: "M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1zM4 10h16M9 6.5h2M9 14h2" },
  {
    href: "/livro",
    label: "Receitas",
    match: ["/livro", "/receitas", "/catalogo", "/importar"],
    icon: "M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11",
  },
  { href: "/perfil", label: "Perfil", match: ["/perfil"], icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0" },
];

function isActive(path: string, match: string[]) {
  return match.some((m) => (m === "/" ? path === "/" : path === m || path.startsWith(`${m}/`)));
}

/** Barra de navegação inferior, fixa, com espaço para o indicador do iPhone. */
export function BottomNav() {
  const path = usePathname();
  if (HIDDEN.some((h) => path === h || path.startsWith(`${h}/`))) return null;

  return (
    <>
      {/* Reserva o espaço da barra no fim da página. */}
      <div aria-hidden="true" className="h-[calc(4.5rem+env(safe-area-inset-bottom))] shrink-0" />
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="mx-auto flex max-w-md justify-between px-3">
          {TABS.map((t) => {
            const on = isActive(path, t.match);
            return (
              <li key={t.href} className="flex-1">
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex flex-col items-center gap-1 py-2 text-xs font-medium transition-colors ${
                    on ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  <span className={`flex h-8 w-14 items-center justify-center rounded-full ${on ? "bg-sage" : ""}`}>
                    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
                      <path d={t.icon} />
                    </svg>
                  </span>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
