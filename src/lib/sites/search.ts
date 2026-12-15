import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { anthropicApiKey } from "@/lib/env.server";
import { SITES } from "./config";

// Busca web (ADR 001, seção 4): 1 busca, só nos sites da lista. O modelo só
// executa a consulta montada por regra. Os links saem dos resultados da
// ferramenta, não do texto do modelo, então ele não tem como inventar endereço.

const MODEL = "claude-sonnet-5-5";

export class SiteSearchError extends Error {}

export async function searchRecipeLinks(query: string): Promise<string[]> {
  const client = new Anthropic({ apiKey: anthropicApiKey(), maxRetries: 1, timeout: 45_000 });
  const tools: Anthropic.ToolUnion[] = [
    {
      type: "web_search_20250305",
      name: "web_search",
      max_uses: 1,
      allowed_domains: SITES.map((s) => s.domain),
      user_location: { type: "approximate", country: "BR" },
    },
  ];
  const messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Use a ferramenta web_search uma única vez, com exatamente esta consulta: ${query}\nDepois responda só "ok".`,
    },
  ];

  const urls: string[] = [];
  try {
    for (let turn = 0; turn < 3; turn++) {
      const res = await client.messages.create({ model: MODEL, max_tokens: 1024, tools, messages });
      for (const block of res.content) {
        if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
          for (const r of block.content) urls.push(r.url);
        }
      }
      if (res.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: res.content });
    }
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      console.error("[sites] API", e.status, e.message);
      throw new SiteSearchError("A busca não respondeu agora. Tente de novo em instantes.");
    }
    throw e;
  }
  return urls;
}
