"use client";

import { useSyncExternalStore } from "react";

type Info = { standalone: boolean; iosStandalone: boolean; userAgent: string };

let cached: Info | null = null;
function read(): Info {
  if (!cached) {
    cached = {
      standalone: window.matchMedia("(display-mode: standalone)").matches,
      iosStandalone:
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
      userAgent: navigator.userAgent,
    };
  }
  return cached;
}

export function DisplayMode() {
  const info = useSyncExternalStore(
    () => () => {},
    read,
    () => null,
  );
  if (!info) return <p>Lendo o dispositivo…</p>;

  const installed = info.standalone || info.iosStandalone;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      <dt className="font-medium">Aberto como app instalado</dt>
      <dd>{installed ? "sim" : "não (navegador)"}</dd>
      <dt className="font-medium">Navegador</dt>
      <dd className="break-all text-zinc-500">{info.userAgent}</dd>
    </dl>
  );
}
