import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropicApiKey } from "@/lib/env.server";
import { extractionSchema, type Extraction } from "./schema";

// Extração de receita com Haiku 5.5 (ADR 001, seção 3). A saída é JSON
// validado por Zod. A IA nunca marca alergênico: isso é do dicionário.

const MODEL = "claude-haiku-5-5";

const SYSTEM = `Você extrai receitas culinárias para um app brasileiro de livro de receitas.
Regras:
- Use só o que está no conteúdo. Não invente ingrediente, quantidade, passo, tempo nem porções.
- Se algo não estiver no conteúdo, deixe nulo ou vazio e liste em "faltando".
- Legendas de Instagram muitas vezes trazem só a chamada ou mandam ver a receita nos comentários: nesse caso, devolva o que houver e marque o que faltou.
- "nome" de cada ingrediente: em português, no singular, sem quantidade, marca ou modo de preparo ("2 xícaras de farinha de trigo peneirada" vira "farinha de trigo").
- Quantidade como número (1/2 vira 0.5). Unidade por extenso no singular ("xícara", "colher de sopa", "g").
- tempo_total_min: preparo + cozimento em minutos, só se estiver no conteúdo.
- Escreva título e passos em português, sem emojis e sem hashtags.
- Se o conteúdo não for uma receita, devolva e_receita = false.`;

export type ExtractInput =
  | { kind: "text"; text: string }
  | { kind: "image"; mediaType: "image/jpeg" | "image/png" | "image/webp"; base64: string };

export class ExtractError extends Error {
  constructor(public reason: "recusa" | "invalido" | "api", message: string) {
    super(message);
  }
}

export async function extractRecipe(input: ExtractInput): Promise<Extraction> {
  const client = new Anthropic({ apiKey: anthropicApiKey(), maxRetries: 1, timeout: 45_000 });

  const content: Anthropic.ContentBlockParam[] =
    input.kind === "text"
      ? [{ type: "text", text: `Conteúdo:\n\n${input.text}` }]
      : [
          { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.base64 } },
          { type: "text", text: "Este é o print de um post. Extraia a receita que aparece nele." },
        ];

  let response;
  try {
    response = await client.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(extractionSchema) },
      messages: [{ role: "user", content }],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      console.error("[extract] API", e.status, e.message);
      throw new ExtractError("api", "O serviço de IA não respondeu. Tente de novo em instantes.");
    }
    throw e;
  }

  if (response.stop_reason === "refusal") {
    throw new ExtractError("recusa", "Não deu para ler esse conteúdo.");
  }
  if (!response.parsed_output) {
    console.error("[extract] saída inválida, stop_reason:", response.stop_reason);
    throw new ExtractError("invalido", "A leitura veio incompleta. Tente de novo.");
  }
  return response.parsed_output;
}
