import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const UA_BROWSER =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const MAX_BYTES = 3_000_000;

export class FetchError extends Error {}

function isPrivate(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivate(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 ||
    a === 127 ||
    a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

/** Garante http(s) e host público (evita que o servidor seja usado para acessar a rede interna). */
async function assertPublicUrl(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new FetchError("Só links http ou https.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivate(a.address))) {
    throw new FetchError("Esse endereço não pode ser acessado.");
  }
}

/** Baixa uma página pública com timeout, limite de tamanho e no máximo 5 redirecionamentos. */
export async function fetchPage(input: string): Promise<{ html: string; finalUrl: string; status: number }> {
  let url = new URL(input);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublicUrl(url);
    const res = await fetch(url, {
      headers: { "user-agent": UA_BROWSER, "accept-language": "pt-BR,pt;q=0.9", accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    const reader = res.body?.getReader();
    if (!reader) return { html: "", finalUrl: url.toString(), status: res.status };
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    const html = new TextDecoder("utf-8").decode(Buffer.concat(chunks));
    return { html, finalUrl: url.toString(), status: res.status };
  }
  throw new FetchError("Redirecionamentos demais.");
}
