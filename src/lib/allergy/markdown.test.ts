import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { dictionaryMarkdown } from "./markdown";

const DOC = path.resolve(process.cwd(), "docs/07-dicionario-alergenicos.md");

it("docs/07 está em dia com o dicionário", () => {
  const expected = dictionaryMarkdown();
  if (process.env.UPDATE_DOCS === "1") writeFileSync(DOC, expected);
  const current = readFileSync(DOC, "utf8");
  expect(current, "Rode `npm run dicionario:doc` e faça commit do docs/07.").toBe(expected);
});
