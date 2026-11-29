// Week 16 · hardening. The false "MX$0 at risk" (Team 6 Advisory Blueprint, Nov 2026).
// T1 and T2 reproduce the exact case that was confirmed in both stores; they were committed failing, before the fix.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, BANNED } from "../lib/engine.ts";
import { RETURN_RULES, findRule, resolveRule, exceptionsSummary } from "../lib/policies.ts";
import { PIECES, lintPiece } from "../lib/content.ts";
import { DEMO_EXTRACTION } from "../lib/demo.ts";
import type { Extraction, Item, ReturnRule } from "../lib/types.ts";

const TODAY = "2026-11-29";
const palacio = findRule("El Palacio de Hierro")!;
const zara = findRule("Zara")!;
const cumbre = RETURN_RULES.find((r) => r.store.startsWith("Cumbre"))!;

const item = (id: string, name: string, price: number, extra: Partial<Item> = {}): Item => ({
  id, name, brand: "Fictional", size: "M", category: "apparel", listPrice: price, paidPrice: price, qty: 1, ...extra,
});
const cart = (store: string, items: Item[], extra: Partial<Extraction> = {}): Extraction => ({
  store, items, discountCodes: [], shipping: null, total: null, returnTermsVisible: null,
  pressureCues: [], source: "simulated", checkedAt: TODAY, ...extra,
});
const reasonOf = (r: ReturnType<typeof analyze>, id: string) => r.perItem.find((p) => p.itemId === id)!.reason;

test("T1 regression · Palacio full-price swimsuit is no longer MX$0", () => {
  const r = analyze(cart("El Palacio de Hierro", [item("p1", "Traje de baño completo", 1290)]), palacio);
  assert.equal(r.moneyAtRisk, 1290);
  assert.equal(r.finalSale, 1290);
  assert.deepEqual(reasonOf(r, "p1"), { kind: "exception", exception: "swimwear" });
  const f = r.flags.find((x) => x.id === "exception-swimwear")!;
  assert.ok(f, "an exception flag names the category");
  assert.match(f.detail, /trajes de baño/i, "quotes the store's own words");
  assert.match(f.detail, /Nov 24, 2026/, "shows the date the rule was read");
  assert.equal(r.flags[0].id, "exception-swimwear");
});

test("T2 regression · Zara full-price 3-pack of boxers is no longer MX$0", () => {
  const r = analyze(cart("Zara", [item("z1", "Pack 3 bóxers algodón", 599)]), zara);
  assert.equal(r.moneyAtRisk, 599);
  assert.equal(r.finalSale, 599);
  assert.deepEqual(reasonOf(r, "z1"), { kind: "exception", exception: "underwear" });
});

test("T3 a condition the checkout can't show counts as not confirmed, never zero, never final sale", () => {
  const r = analyze(cart("Zara", [item("z2", "Bikini top rib", 459)]), zara);
  assert.equal(r.notConfirmed, 459);
  assert.equal(r.finalSale, 0);
  assert.equal(r.perItem[0].returnable, "unknown");
  assert.match(r.flags.find((f) => f.id === "exception-swimwear")!.detail, /hygiene strip/i);
});

test("T4 an unclassified item at a store with exceptions is not confirmed; elsewhere unchanged", () => {
  const thing = item("o1", "Set Tropical", 890, { category: "other" });
  const r = analyze(cart("El Palacio de Hierro", [thing]), palacio);
  assert.equal(r.notConfirmed, 890);
  assert.deepEqual(reasonOf(r, "o1"), { kind: "unclassified" });
  assert.ok(r.flags.some((f) => f.id === "unclassified"));
  const fictional = analyze(cart("Cumbre", [thing]), cumbre);
  assert.equal(fictional.moneyAtRisk, 0, "a store with no exceptions keeps its normal rule");
});

test("T5 the buyer can mark an exception or say none applies", () => {
  const marked = analyze(cart("El Palacio de Hierro", [item("a", "Linen shirt", 990, { exception: "swimwear" })]), palacio);
  assert.equal(marked.finalSale, 990);
  const none = analyze(cart("El Palacio de Hierro", [item("b", "Traje de baño completo", 1290, { exception: null })]), palacio);
  assert.equal(none.moneyAtRisk, 0, "the buyer's own correction wins, like any other edited field");
  const bogus = analyze(cart("El Palacio de Hierro", [item("c", "Linen shirt", 990, { exception: "not-a-real-id" })]), palacio);
  assert.equal(bogus.moneyAtRisk, 0, "an id that isn't in the store's list is ignored");
});

test("T6 a rule nobody re-checked in 30 days stops saying returnable", () => {
  const read = palacio.checkedAt;
  const plus = (d: number) => new Date(Date.parse(read) + d * 86_400_000).toISOString().slice(0, 10);
  const shirt = [item("s", "Linen shirt", 990)];
  assert.equal(analyze(cart("El Palacio de Hierro", shirt, { checkedAt: plus(30) }), palacio).moneyAtRisk, 0);
  const stale = analyze(cart("El Palacio de Hierro", shirt, { checkedAt: plus(31) }), palacio);
  assert.equal(stale.notConfirmed, 990);
  assert.deepEqual(stale.perItem[0].reason, { kind: "stale" });
  assert.ok(stale.flags.some((f) => f.id === "stale-rule"));
  // Fictional demo rules don't age.
  assert.equal(analyze({ ...DEMO_EXTRACTION, checkedAt: "2027-06-01" }, cumbre).moneyAtRisk, 6565);
});

test("T7 no false positives: ordinary clothes keep their rule; the demo is unchanged", () => {
  const r = analyze(cart("El Palacio de Hierro", [item("j", "Thermal Puffer Jacket", 3817), item("s", "Linen shirt", 990)]), palacio);
  assert.equal(r.moneyAtRisk, 0);
  assert.ok(r.perItem.every((p) => p.reason.kind === "rule"));
  assert.equal(analyze(DEMO_EXTRACTION, cumbre).moneyAtRisk, 6565);
});

test("T7b word matching covers Spanish and English names, accents and plurals", () => {
  const names: [string, string, string][] = [
    ["El Palacio de Hierro", "Trajes de Baño Completos", "swimwear"],
    ["El Palacio de Hierro", "Swim trunks navy", "swimwear"],
    ["El Palacio de Hierro", "Bra de encaje", "lingerie"],
    ["El Palacio de Hierro", "Eau de parfum 100 ml", "beauty"],
    ["El Palacio de Hierro", "Vestido de noche largo", "evening"],
    ["El Palacio de Hierro", "Calcetines deportivos 3 pares", "socks"],
    ["Zara", "BOXER PACK", "underwear"],
    ["Zara", "Bañador liso", "swimwear"],
  ];
  for (const [store, name, id] of names) {
    const r = analyze(cart(store, [item("x", name, 500)]), findRule(store)!);
    assert.deepEqual(r.perItem[0].reason, { kind: "exception", exception: id }, `${store}: ${name}`);
    assert.ok(r.moneyAtRisk > 0, `${store}: ${name} is never MX$0`);
  }
});

test("T8 new flags never say the banned words and each has one next step", () => {
  const all: ReturnRule[] = [palacio, zara];
  for (const rule of all) {
    for (const ex of rule.exceptions ?? []) {
      const r = analyze(cart(rule.store, [item("x", "Linen shirt", 500, { exception: ex.id }), item("y", "Set", 300, { category: "other" })]), rule);
      for (const f of r.flags) {
        assert.ok(!BANNED.test(`${f.title} ${f.detail} ${f.nextStep}`), f.id);
        assert.ok(f.nextStep.length > 10 && !/\n/.test(f.nextStep), f.id);
      }
    }
  }
});

test("T9 every exception carries the store's words and belongs to a rule that was read in the last 30 days", () => {
  for (const rule of [palacio, zara]) {
    assert.ok((rule.exceptions ?? []).length >= 2, rule.store);
    for (const ex of rule.exceptions!) {
      assert.ok(ex.words.length > 8 && ex.terms.length > 0, `${rule.store} · ${ex.id}`);
      assert.ok(ex.returnable === "no" || ex.returnable === "unknown");
    }
    const age = (Date.parse(TODAY) - Date.parse(rule.checkedAt)) / 86_400_000;
    assert.ok(age >= 0 && age <= 30, `${rule.store} read ${rule.checkedAt}`);
  }
});

test("T1b regression · the same zero came back through the screenshot's own return wording; it no longer does", () => {
  // Found while fixing: resolveRule() rebuilt the rule from visible text and dropped the store's exceptions.
  const swim = cart("El Palacio de Hierro", [item("p1", "Traje de baño completo", 1290)], {
    returnTermsVisible: "Tienes 30 días para devoluciones",
  });
  const rule = resolveRule(swim.store, swim.returnTermsVisible, null, TODAY);
  assert.match(rule.source, /visible on your screenshot/);
  const r = analyze(swim, rule);
  assert.equal(r.moneyAtRisk, 1290);
  assert.match(r.flags[0].detail, /read Nov 24, 2026/, "the exception keeps the date it was read, not today");
});

test("T9b the rule desk cards show the same exceptions as the row", () => {
  for (const id of ["zara", "palacio"]) {
    const p = PIECES.find((x) => x.id === id)!;
    const r = RETURN_RULES.find((x) => x.store === p.title)!;
    const fact = p.facts.find((f) => f.label === "Exceptions")!;
    assert.equal(fact.value, exceptionsSummary(r));
    assert.equal(fact.tone, "risk");
    assert.deepEqual(lintPiece(p, TODAY), []);
  }
});
