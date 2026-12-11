import { z } from "zod";

// Formatos da despensa compartilhados entre servidor e tela.

export const STATUSES = ["tenho", "acabou"] as const;
export type PantryStatus = (typeof STATUSES)[number];

/** O que a IA devolve. Validado por Zod antes de qualquer uso (regra 2). */
export const readingSchema = z.object({
  itens: z
    .array(
      z.object({
        nome: z
          .string()
          .describe("Ingrediente genérico em português, no singular, sem marca nem quantidade. Ex.: 'leite', 'peito de frango', 'arroz'"),
        acao: z.enum(STATUSES).describe("'tenho' = comprou ou tem em casa; 'acabou' = acabou ou está faltando"),
      }),
    )
    .describe("Só alimentos e ingredientes de cozinha"),
});
export type Reading = z.infer<typeof readingSchema>;

/** Proposta mostrada para a pessoa confirmar. Nada disso está salvo ainda. */
export type Proposal = { name: string; status: PantryStatus }[];

/** O que a tela de confirmação manda. O servidor revalida tudo. */
export const confirmSchema = z.object({
  kind: z.enum(["texto", "foto"]),
  recognized: z.number().int().min(0).max(200),
  edited: z.number().int().min(0).max(200),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Item sem nome.").max(80),
        status: z.enum(STATUSES),
      }),
    )
    .min(1, "Marque pelo menos um item.")
    .max(100),
});
export type ConfirmInput = z.infer<typeof confirmSchema>;
