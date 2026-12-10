import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchPage } from "./fetch-page";
import { metaContent, parseInstagramOg } from "./html";

const CACHE_DAYS = 30;
const MIN_CAPTION_CHARS = 40;

export type CaptionResult =
  | { ok: true; caption: string; author: string | null; cached: boolean }
  | { ok: false; reason: "bloqueado" | "sem_legenda" | "erro" };

/**
 * Legenda de um post a partir do link: cache primeiro, depois UMA requisição
 * lendo o og:description (o método que leu 20/20 no teste do setup).
 * Leitura de metadado público, melhor esforço: pode parar sem aviso.
 */
export async function getInstagramCaption(shortcode: string): Promise<CaptionResult> {
  const admin = createAdminClient();
  const { data: hit } = await admin
    .from("instagram_cache")
    .select("caption, author, fetched_at")
    .eq("shortcode", shortcode)
    .maybeSingle();
  if (hit && Date.now() - new Date(hit.fetched_at).getTime() < CACHE_DAYS * 86_400_000) {
    return { ok: true, caption: hit.caption, author: hit.author, cached: true };
  }

  let page;
  try {
    page = await fetchPage(`https://www.instagram.com/p/${shortcode}/`);
  } catch (e) {
    console.error("[instagram] erro de rede", String(e));
    return { ok: false, reason: "erro" };
  }
  if (page.finalUrl.includes("/accounts/login")) return { ok: false, reason: "bloqueado" };

  const og = metaContent(page.html, "og:description");
  if (!og) return { ok: false, reason: page.status >= 400 ? "bloqueado" : "sem_legenda" };
  const { caption, author } = parseInstagramOg(og);
  if (caption.length < MIN_CAPTION_CHARS) return { ok: false, reason: "sem_legenda" };

  const { error } = await admin
    .from("instagram_cache")
    .upsert({ shortcode, caption, author, fetched_at: new Date().toISOString() });
  if (error) console.error("[instagram] cache", error.code, error.message);

  return { ok: true, caption, author, cached: false };
}
