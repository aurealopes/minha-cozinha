import { z } from "zod";

// Formatos compartilhados entre o servidor e a tela de revisão.

/** Origens que a importação aceita. */
export const ORIGINS = ["site", "instagram", "texto", "print"] as const;
export type Origin = (typeof ORIGINS)[number];
/** Origens de uma receita do livro: as da importação mais o catálogo base. */
export const RECIPE_ORIGINS = [...ORIGINS, "catalogo"] as const;
export type RecipeOrigin = (typeof RECIPE_ORIGINS)[number];

/** O que a IA devolve. Validado por Zod antes de qualquer uso (regra 2 do CLAUDE.md). */
export const extractionSchema = z.object({
  e_receita: z.boolean().describe("false se o conteúdo não for uma receita culinária"),
  titulo: z.string(),
  porcoes: z.number().int().nullable(),
  tempo_total_min: z.number().int().nullable(),
  ingredientes: z.array(
    z.object({
      texto: z.string().describe("A linha como aparece na receita, com quantidade"),
      nome: z
        .string()
        .describe(
          "Só o ingrediente, em português, no singular, sem quantidade nem preparo. Ex.: 'farinha de trigo', 'cebola', 'peito de frango'",
        ),
      quantidade: z.number().nullable(),
      unidade: z.string().nullable(),
    }),
  ),
  preparo: z.array(z.string()).describe("Passos do modo de preparo, um por item"),
  faltando: z
    .array(z.enum(["ingredientes", "preparo", "tempo", "porcoes"]))
    .describe("O que o conteúdo não trouxe e você não pôde ler"),
});
export type Extraction = z.infer<typeof extractionSchema>;

export type DraftIngredient = {
  rawText: string;
  name: string;
  quantity: number | null;
  unit: string | null;
};

/** Rascunho mostrado na revisão. Nada disso está salvo ainda. */
export type Draft = {
  origin: RecipeOrigin;
  sourceUrl: string | null;
  sourceName: string | null;
  title: string;
  servings: number | null;
  totalMinutes: number | null;
  ingredients: DraftIngredient[];
  steps: string[];
  missing: Extraction["faltando"];
};

/** O que a tela de revisão manda para salvar. O servidor revalida tudo. */
export const saveSchema = z.object({
  // Na edição a receita pode ser do catálogo; a importação recusa "catalogo" (actions.ts).
  origin: z.enum(RECIPE_ORIGINS),
  sourceUrl: z.url().max(2000).nullable(),
  sourceName: z.string().trim().max(200).nullable(),
  title: z.string().trim().min(1, "Dê um nome para a receita.").max(200),
  servings: z.number().int().min(1).max(100).nullable(),
  totalMinutes: z.number().int().min(1).max(1440).nullable(),
  ingredients: z
    .array(
      z.object({
        rawText: z.string().trim().min(1).max(300),
        name: z.string().trim().min(1).max(120),
        quantity: z.number().min(0).nullable(),
        unit: z.string().trim().max(40).nullable(),
      }),
    )
    .min(1, "A receita precisa de pelo menos um ingrediente.")
    .max(80),
  steps: z.array(z.string().trim().min(1).max(2000)).max(100),
});
export type SaveInput = z.infer<typeof saveSchema>;
