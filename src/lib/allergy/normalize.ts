// Normalização usada pelo dicionário e pela checagem de alergia por nome.
// Minúsculas, sem acento, sem pontuação, espaços simples.
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Variações de plural simples em português, para casar "ovos" com "ovo". */
export function singularVariants(word: string): string[] {
  const out = new Set([word]);
  if (word.endsWith("oes") || word.endsWith("aes")) out.add(word.slice(0, -3) + "ao");
  if (word.endsWith("ns")) out.add(word.slice(0, -2) + "m");
  if (word.endsWith("is")) out.add(word.slice(0, -2) + "l");
  if (word.endsWith("es")) out.add(word.slice(0, -2));
  if (word.endsWith("s")) out.add(word.slice(0, -1));
  return [...out];
}
