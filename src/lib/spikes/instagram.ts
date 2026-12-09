import "server-only";

// SPIKE (descartável): mede se dá para ler a legenda de um post do Instagram
// a partir do link, rodando no servidor de produção (IP de datacenter).
// Critério do ADR 001: abaixo de ~60% de sucesso, o print vira o caminho principal no iOS.

export type Method = "og-browser" | "og-crawler" | "embed";

export type Attempt = {
  method: Method;
  status: number | null;
  ms: number;
  caption: string | null;
  note?: string;
};

export type LinkResult = {
  input: string;
  shortcode: string | null;
  attempts: Attempt[];
  ok: boolean;
  best: Attempt | null;
};

const UA_BROWSER =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const UA_CRAWLER = "facebookexternalhit/1.1";

// Uma legenda de receita tem que ter algum corpo; menos que isso conta como falha.
const MIN_CAPTION_CHARS = 80;

export function parseShortcode(url: string): string | null {
  const m = url.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  return m?.[1] ?? null;
}

function decodeEntities(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

async function get(url: string, ua: string) {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      headers: { "user-agent": ua, "accept-language": "pt-BR,pt;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const html = await res.text();
    return { status: res.status, html, ms: Date.now() - started, finalUrl: res.url };
  } catch (e) {
    return { status: null, html: "", ms: Date.now() - started, finalUrl: url, error: String(e) };
  }
}

function fromOg(html: string): string | null {
  const m =
    html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]*)"/i) ??
    html.match(/<meta[^>]+content="([^"]*)"[^>]+property="og:description"/i);
  if (!m) return null;
  const text = decodeEntities(m[1]);
  // Formato comum: '123 likes, 4 comments - perfil em 1 de jan: "legenda..."'
  const quoted = text.match(/:\s*"([\s\S]*)"\.?\s*$/);
  return (quoted?.[1] ?? text).trim();
}

function fromEmbed(html: string): string | null {
  const m = html.match(/<div class="Caption"[^>]*>([\s\S]*?)<div class="CaptionComments/i);
  if (!m) return null;
  const text = decodeEntities(
    m[1]
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<a[^>]*class="CaptionUsername"[^>]*>[\s\S]*?<\/a>/i, "")
      .replace(/<[^>]+>/g, ""),
  );
  return text.trim() || null;
}

function judge(method: Method, r: Awaited<ReturnType<typeof get>>, caption: string | null): Attempt {
  let note: string | undefined;
  if (r.status === null) note = "erro de rede ou timeout";
  else if (r.finalUrl.includes("/accounts/login")) note = "redirecionou para login";
  else if (!caption) note = "legenda não encontrada no HTML";
  else if (caption.length < MIN_CAPTION_CHARS) note = "legenda curta demais";
  return { method, status: r.status, ms: r.ms, caption, note };
}

export async function tryLink(input: string): Promise<LinkResult> {
  const shortcode = parseShortcode(input);
  if (!shortcode) {
    return { input, shortcode: null, attempts: [], ok: false, best: null };
  }
  const postUrl = `https://www.instagram.com/p/${shortcode}/`;

  const [browser, crawler, embed] = await Promise.all([
    get(postUrl, UA_BROWSER),
    get(postUrl, UA_CRAWLER),
    get(`${postUrl}embed/captioned/`, UA_BROWSER),
  ]);

  const attempts = [
    judge("og-browser", browser, fromOg(browser.html)),
    judge("og-crawler", crawler, fromOg(crawler.html)),
    judge("embed", embed, fromEmbed(embed.html)),
  ];
  const good = attempts.filter((a) => !a.note);
  // A melhor é a legenda mais longa (o og:description pode vir cortado).
  const best = good.sort((a, b) => (b.caption?.length ?? 0) - (a.caption?.length ?? 0))[0] ?? null;

  return { input, shortcode, attempts, ok: best !== null, best };
}

export async function runSpike(links: string[]) {
  const results: LinkResult[] = [];
  // Em sequência e com pausa, para não parecer ataque e não ser bloqueado no meio.
  for (const link of links) {
    results.push(await tryLink(link));
    await new Promise((r) => setTimeout(r, 800));
  }
  const ok = results.filter((r) => r.ok).length;
  const byMethod = (["og-browser", "og-crawler", "embed"] as Method[]).map((m) => ({
    method: m,
    ok: results.filter((r) => r.attempts.some((a) => a.method === m && !a.note)).length,
  }));
  return { total: results.length, ok, rate: results.length ? ok / results.length : 0, byMethod, results };
}
