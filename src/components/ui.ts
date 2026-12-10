// Classes compartilhadas enquanto o visual definitivo não chega (etapa 4 do plano).
export const ui = {
  page: "mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-6",
  h1: "text-2xl font-semibold",
  lead: "text-zinc-600 dark:text-zinc-400",
  small: "text-sm text-zinc-500 dark:text-zinc-400",
  primary:
    "rounded-full bg-foreground px-6 py-3 text-center font-medium text-background disabled:opacity-60",
  secondary:
    "rounded-full border border-zinc-300 px-6 py-3 text-center font-medium dark:border-zinc-700",
  link: "text-sm underline",
  input:
    "w-full rounded-xl border border-zinc-300 bg-transparent px-4 py-3 dark:border-zinc-700",
  chip:
    "cursor-pointer rounded-full border border-zinc-300 px-4 py-2 text-sm has-[:checked]:border-red-700 has-[:checked]:bg-red-50 has-[:checked]:text-red-900 dark:border-zinc-700 dark:has-[:checked]:bg-red-950 dark:has-[:checked]:text-red-100",
  alert:
    "rounded-2xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100",
};
