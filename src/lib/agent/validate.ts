import type { Candidate, Profile } from "./candidates";
import { passesRules } from "./candidates";
import type { AgentOutput, Suggestion } from "./schema";

// Etapa 3 do agente: o validador. Nada que o modelo devolveu é aceito sem passar
// de novo pelas mesmas regras do filtro (ADR 001: mesma função, dois pontos).

export function toSuggestion(c: Candidate, reason: string): Suggestion {
  return {
    id: c.id,
    origin: c.origin,
    title: c.title,
    totalMinutes: c.totalMinutes,
    href: c.href,
    // "Usa" e "falta" vêm da regra, não do modelo: assim não dá para inventar item.
    have: c.coverage.have,
    missing: c.coverage.missing,
    reason: reason.trim().slice(0, 400),
    labelChecks: c.check.labelChecks,
  };
}

/** Só aceita ids da lista de candidatos, sem repetir, que passem de novo nas regras. Máximo 3. */
export function validate(output: AgentOutput, candidates: Candidate[], p: Profile): Suggestion[] {
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const o of output.opcoes) {
    const c = byId.get(o.id.trim());
    if (!c || seen.has(c.id)) continue;
    if (!passesRules(c, p).ok) continue;
    if (!o.motivo.trim()) continue;
    seen.add(c.id);
    out.push(toSuggestion(c, o.motivo));
    if (out.length === 3) break;
  }
  return out;
}

/** Sem IA (falha, recusa ou resposta inválida): as 3 melhores pela regra, com motivo simples. */
export function fallback(candidates: Candidate[]): Suggestion[] {
  return candidates.slice(0, 3).map((c) => {
    const total = c.coverage.have.length + c.coverage.missing.length;
    const tempo = c.totalMinutes ? `Fica pronta em ${c.totalMinutes} min` : "Tempo não informado";
    const casa =
      total === 0
        ? "só leva básicos"
        : c.coverage.missing.length === 0
          ? "você tem tudo em casa"
          : `você tem ${c.coverage.have.length} de ${total} ingredientes`;
    return toSuggestion(c, `${tempo} e ${casa}.`);
  });
}
