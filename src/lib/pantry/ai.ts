import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropicApiKey } from "@/lib/env.server";
import { readingSchema, type Reading } from "./schema";

// Leitura da despensa com Haiku 5.5 (ADR 001, seção 3). Texto livre ou foto
// de itens/compra/cupom. A saída vira proposta: a pessoa confirma antes de gravar.

const MODEL = "claude-haiku-5-5";

const SYSTEM = `Você ajuda a atualizar a despensa de um app brasileiro de receitas.
Devolva a lista de ingredientes mencionados ou visíveis, cada um com a ação:
- "tenho": a pessoa comprou, ganhou ou tem em casa.
- "acabou": acabou, terminou, está faltando ou precisa comprar.
Regras:
- Nome genérico, em português, no singular, sem marca, peso ou embalagem: "LEITE INT ITALAC 1L" vira "leite"; "2kg de peito de frango Sadia" vira "peito de frango".
- Cupom fiscal usa abreviações: interprete as óbvias ("QJ MUSS" = mussarela, "PAO FRANC" = pão francês). Se não der para saber o que é, deixe de fora.
- Ignore o que não é comida nem ingrediente (detergente, papel, sacola, preços, totais, CPF, nome da loja).
- Não repita itens. Não invente: na dúvida, deixe de fora.`;

export type ReadInput =
  | { kind: "texto"; text: string }
  | { kind: "foto"; mediaType: "image/jpeg" | "image/png" | "image/webp"; base64: string };

export class ReadError extends Error {}

export async function readPantry(input: ReadInput): Promise<Reading> {
  const client = new Anthropic({ apiKey: anthropicApiKey(), maxRetries: 1, timeout: 45_000 });
  const content: Anthropic.ContentBlockParam[] =
    input.kind === "texto"
      ? [{ type: "text", text: `O que a pessoa escreveu:\n\n${input.text}` }]
      : [
          { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.base64 } },
          {
            type: "text",
            text: "Foto de compras, de itens na bancada ou de um cupom fiscal. Liste os ingredientes como 'tenho'.",
          },
        ];

  let response;
  try {
    response = await client.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(readingSchema) },
      messages: [{ role: "user", content }],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      console.error("[despensa] API", e.status, e.message);
      throw new ReadError("O serviço de IA não respondeu. Tente de novo em instantes.");
    }
    throw e;
  }
  if (response.stop_reason === "refusal") throw new ReadError("Não deu para ler isso.");
  if (!response.parsed_output) {
    console.error("[despensa] saída inválida, stop_reason:", response.stop_reason);
    throw new ReadError("A leitura veio incompleta. Tente de novo.");
  }
  return response.parsed_output;
}
