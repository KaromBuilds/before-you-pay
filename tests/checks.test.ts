// Week 16 · the three checks (ship instructions). Check 2, the safe failure case with synthetic data, found a third
// path to the false "MX$0 at risk": a price the reader couldn't see (or letters typed into the price field) counted
// as zero, with no flag, and the headline turned green. These tests were committed failing, before the fix.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, BANNED } from "../lib/engine.ts";
import { findRule } from "../lib/policies.ts";
import { parseMoney } from "../lib/money.ts";
import type { Extraction, Item } from "../lib/types.ts";

const palacio = findRule("El Palacio de Hierro")!;
const item = (id: string, name: string, paid: number | null): Item => ({
  id, name, brand: "Fictional", size: "M", category: "apparel", listPrice: null, paidPrice: paid, qty: 1,
});
const cart = (items: Item[]): Extraction => ({
  store: "El Palacio de Hierro", items, discountCodes: [], shipping: null, total: null, returnTermsVisible: null,
  pressureCues: [], source: "simulated", checkedAt: "2026-11-29",
});

test("C2a · an item with no price is never counted as MX$0 in silence", () => {
  const r = analyze(cart([item("a", "Traje de baño completo", null)]), palacio);
  assert.equal(r.unpriced, 1, "the result says one item has no price");
  const f = r.flags.find((x) => x.id === "no-price");
  assert.ok(f, "a flag names the item without a price");
  assert.match(f!.title, /Traje de baño completo/);
  assert.match(f!.detail, /isn't counted/);
  assert.ok(!BANNED.test(f!.title + f!.detail + f!.nextStep));
  assert.equal(r.flags[0].id, "no-price", "it comes first: the number above it is incomplete");
});

test("C2b · a priced cart has no no-price flag", () => {
  const r = analyze(cart([item("a", "Traje de baño completo", 1290)]), palacio);
  assert.equal(r.unpriced, 0);
  assert.ok(!r.flags.some((x) => x.id === "no-price"));
  assert.equal(r.moneyAtRisk, 1290);
});

test("C2c · what a buyer types in the price field", () => {
  assert.equal(parseMoney("abc"), null, "letters are not a price of zero");
  assert.equal(parseMoney(""), null);
  assert.equal(parseMoney("   "), null);
  assert.equal(parseMoney("1,290"), 1290);
  assert.equal(parseMoney("$1,290.00"), 1290);
  assert.equal(parseMoney("1.290,00"), 1290, "Mexican/European decimal comma");
  assert.equal(parseMoney("1.290"), 1290, "a dot before exactly three digits is a thousands separator");
  assert.equal(parseMoney("MX$ 1 290"), 1290);
  assert.equal(parseMoney("12.50"), 12.5);
  assert.equal(parseMoney("0"), 0, "a typed zero is still a number");
  assert.equal(parseMoney("99999999"), null, "absurd amounts are refused");
});

test("C2d · no flag prints a clean amount, or MX$0, for an item with no price (persona test: Rocío)", () => {
  const r = analyze(cart([item("a", "Traje de baño completo", null), item("b", "Linen shirt", 900)]), palacio);
  const f = r.flags.find((x) => x.id === "exception-swimwear")!;
  assert.equal(f.title, "Price not read: El Palacio de Hierro takes no returns on swimwear");
  assert.ok(!r.flags.some((x) => /MX\$0\b/.test(x.title + x.detail)), "no warning says MX$0 for an item whose price we couldn't read");
});
