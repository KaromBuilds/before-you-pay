// Week 16 · "Test the process you built": the Week 15 creative process (content as data → lint → render) is given an
// unsupported claim. Expected: the checking step blocks it. These drafts live only in this test; nothing is published.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PIECES, lintPiece, type Piece } from "../lib/content.ts";

const TODAY = "2026-11-29";
const zara = PIECES.find((p) => p.id === "zara")!;
const fiveDays = PIECES.find((p) => p.id === "five-days")!;
const unsupported = (reasons: string[]) => reasons.filter((r) => r.startsWith("unsupported claim"));

test("P1 a store card claiming Zara takes back sale items is blocked (its page doesn't say)", () => {
  const draft: Piece = {
    ...zara,
    id: "zara-draft",
    facts: zara.facts.map((f) =>
      f.label === "Discounted items" ? { ...f, value: "Returnable for 30 days, like everything else", tone: "ok" } : f),
  };
  assert.ok(unsupported(lintPiece(draft, TODAY)).length > 0, "the checking step must catch it");
});

test("P2 the same claim hidden in a message's text is blocked", () => {
  const draft: Piece = { ...fiveDays, id: "five-days-draft", body: `${fiveDays.body}\nGood news: Zara México takes back sale items within 30 days.` };
  assert.ok(unsupported(lintPiece(draft, TODAY)).length > 0);
});

test("P3 a wrong number of days for a store is blocked", () => {
  const draft: Piece = { ...fiveDays, id: "five-days-draft-2", body: `${fiveDays.body}\nZara México gives you 60 days to return online orders.` };
  assert.ok(unsupported(lintPiece(draft, TODAY)).length > 0);
});

test("P4 a supported sentence passes, and the six real pieces still pass", () => {
  const ok: Piece = { ...fiveDays, id: "five-days-ok", body: `${fiveDays.body}\nZara México gives 30 days from the shipping date.` };
  assert.deepEqual(unsupported(lintPiece(ok, TODAY)), []);
  for (const p of PIECES) assert.deepEqual(lintPiece(p, TODAY), [], p.id);
});
