// Classes compartilhadas do visual v4 (tokens em src/app/globals.css).
export const ui = {
  page: "mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-6",
  h1: "text-3xl font-medium tracking-tight",
  h2: "text-xl font-medium tracking-tight",
  lead: "text-muted",
  small: "text-sm text-muted",
  label: "text-xs font-semibold uppercase tracking-wider text-muted",
  primary:
    "rounded-full bg-primary px-6 py-3.5 text-center font-semibold text-lime transition-colors hover:bg-primary-hover disabled:opacity-60",
  secondary:
    "rounded-full border border-ink/80 px-6 py-3.5 text-center font-semibold text-ink transition-colors hover:bg-sage disabled:opacity-60",
  link: "text-sm font-medium text-primary underline underline-offset-4",
  input:
    "w-full rounded-xl border border-line bg-white/60 px-4 py-3 placeholder:text-muted focus:border-primary focus:outline-none",
  card: "rounded-3xl bg-card p-5",
  tag: "inline-flex items-center rounded-full bg-sage px-3 py-1 text-sm",
  have: "inline-flex items-center rounded-full bg-lime px-3 py-1 text-sm text-ink",
  chip:
    "cursor-pointer rounded-full bg-sage px-4 py-2 text-sm has-[:checked]:bg-danger has-[:checked]:text-white",
  alert: "rounded-2xl bg-danger-soft p-4 text-danger",
};
