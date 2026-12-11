import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MEAL_LABEL } from "@/lib/catalog/types";
import { anthropicApiKey } from "@/lib/env.server";
import type { Candidate, Request } from "./candidates";
import { agentOutputSchema, type AgentOutput } from "./schema";

// Etapa 2 do agente: Sonnet 5.5 escolhe e explica (ADR 001, seção 3).
// Ele recebe só candidatos já filtrados por regra e nenhum dado de saúde:
// nem as alergias da pessoa vão no pedido.

const MODEL = "claude-sonnet-5-5";

const SYSTEM = `Você é o assistente de cozinha de um app brasileiro. A pessoa quer decidir o que cozinhar agora.
Você recebe candidatos que JÁ passaram pelas regras de segurança e de tempo. Escolha até 3, da melhor para a pior.
Critérios, nesta ordem:
1. Usar o que a pessoa já tem (menos itens em "falta" é melhor).
2. Receitas do livro dela antes das do catálogo, quando empatar.
3. Combinar com a refeição pedida.
4. Variedade entre as 3 (não sugira três pratos quase iguais).
Para cada uma, escreva o motivo em uma ou duas frases curtas, falando com a pessoa ("você"), citando o que usa da despensa e o que falta, se faltar.
Regras:
- Use só os ids da lista. Não invente receita, ingrediente nem tempo.
- Não fale de saúde, calorias nem alergias.
- Se "tempo_nao_informado" for true, diga que o tempo não está na receita.`;

export class AgentError extends Error {}

export async function askAgent(candidates: Candidate[], req: Request, pantryNames: string[]): Promise<AgentOutput> {
  const client = new Anthropic({ apiKey: anthropicApiKey(), maxRetries: 1, timeout: 45_000 });
  const payload = {
    refeicao: MEAL_LABEL[req.meal],
    tempo_disponivel_min: req.minutes,
    despensa: pantryNames.slice(0, 150),
    candidatos: candidates.map((c) => ({
      id: c.id,
      titulo: c.title,
      origem: c.origin === "livro" ? "livro da pessoa" : "catálogo",
      tempo_min: c.totalMinutes,
      tempo_nao_informado: c.noTime,
      tem: c.coverage.have,
      falta: c.coverage.missing,
    })),
  };

  let response;
  try {
    response = await client.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(agentOutputSchema) },
      messages: [{ role: "user", content: JSON.stringify(payload) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      console.error("[agente] API", e.status, e.message);
      throw new AgentError("api");
    }
    throw e;
  }
  if (response.stop_reason === "refusal") throw new AgentError("recusa");
  if (!response.parsed_output) {
    console.error("[agente] saída inválida, stop_reason:", response.stop_reason);
    throw new AgentError("invalido");
  }
  return response.parsed_output;
}
