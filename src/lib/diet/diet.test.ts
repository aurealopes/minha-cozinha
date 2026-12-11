import { describe, expect, it } from "vitest";
import { dietConflicts, recipeDiet } from "./index";

const ing = (name: string, rawText?: string) => ({ name, rawText });

describe("dieta", () => {
  it("carne, peixe e embutido saem da vegetariana", () => {
    expect(dietConflicts([ing("peito de frango"), ing("arroz")], "vegetariana")).toEqual(["peito de frango"]);
    expect(dietConflicts([ing("atum em lata")], "vegetariana")).toHaveLength(1);
    expect(dietConflicts([ing("bacon")], "vegetariana")).toHaveLength(1);
    expect(dietConflicts([ing("caldo de galinha")], "vegetariana")).toHaveLength(1);
  });

  it("ovo, leite e mel cabem na vegetariana e saem da vegana", () => {
    const r = [ing("ovo"), ing("queijo minas"), ing("mel")];
    expect(dietConflicts(r, "vegetariana")).toEqual([]);
    expect(dietConflicts(r, "vegana")).toHaveLength(3);
  });

  it("leite de coco e caldo de legumes são veganos", () => {
    expect(dietConflicts([ing("leite de coco"), ing("caldo de legumes")], "vegana")).toEqual([]);
  });

  it("sem dieta, nada conflita", () => {
    expect(dietConflicts([ing("picanha")], null)).toEqual([]);
  });

  it("classifica a receita", () => {
    expect(recipeDiet([ing("tofu"), ing("shoyu")])).toBe("vegana");
    expect(recipeDiet([ing("ovo"), ing("tomate")])).toBe("vegetariana");
    expect(recipeDiet([ing("carne moida")])).toBeNull();
  });
});
