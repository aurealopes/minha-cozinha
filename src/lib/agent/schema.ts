import { z } from "zod";
import type { AllergenId } from "@/lib/allergy/allergens";
import { MEALS } from "@/lib/catalog/types";

export const MINUTES = [15, 20, 30, 40, 60] as const;

export const requestSchema = z.object({
  meal: z.enum(MEALS),
  minutes: z.union([z.literal(15), z.literal(20), z.literal(30), z.literal(40), z.literal(60)]),
  exclude: z.array(z.string().max(120)).max(60).default([]),
});

/** O que o modelo devolve. Validado por Zod e depois pelo validador de regras. */
export const agentOutputSchema = z.object({
  opcoes: z
    .array(
      z.object({
        id: z.string().describe("O id exato de um dos candidatos"),
        motivo: z
          .string()
          .describe("Uma ou duas frases, em português, para a pessoa: o que usa da despensa, o que falta e por que cabe agora"),
      }),
    )
    .describe("Até 3 opções, da melhor para a pior"),
});
export type AgentOutput = z.infer<typeof agentOutputSchema>;

export type Suggestion = {
  id: string;
  origin: "livro" | "catalogo" | "site";
  title: string;
  totalMinutes: number | null;
  href: string;
  have: string[];
  missing: string[];
  reason: string;
  /** Ingredientes para conferir o rótulo, com o que pode haver neles. */
  labelChecks: { rawText: string; allergens: AllergenId[] }[];
};
