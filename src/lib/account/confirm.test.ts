import { describe, expect, it } from "vitest";
import { isDeleteConfirmed } from "./confirm";

describe("confirmação de exclusão", () => {
  it("aceita EXCLUIR com espaço ou minúscula", () => {
    expect(isDeleteConfirmed("EXCLUIR")).toBe(true);
    expect(isDeleteConfirmed("  excluir ")).toBe(true);
  });
  it("recusa qualquer outra coisa", () => {
    for (const v of ["", "excluir conta", "EXCLUI", null, undefined, 1]) {
      expect(isDeleteConfirmed(v)).toBe(false);
    }
  });
});
