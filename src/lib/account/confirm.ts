/** Palavra que a pessoa digita para confirmar a exclusão da conta. */
export const CONFIRM_WORD = "EXCLUIR";

export function isDeleteConfirmed(text: unknown): boolean {
  return typeof text === "string" && text.trim().toUpperCase() === CONFIRM_WORD;
}
