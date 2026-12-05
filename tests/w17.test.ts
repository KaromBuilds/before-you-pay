// Week 17 · Demo Day: integration checks for the dashboard, docs, V2 roadmap and navigation.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { NOT_COUNTED, REACHED, ROWS, TARGET_USERS, W13_SESSIONS, W15_BATCH, RULES_READ } from "../lib/activity.ts";
import { CONVERSATIONS, received, tally } from "../lib/evidence.ts";
import { ROADMAP } from "../lib/roadmap.ts";
import { BANNED } from "../lib/engine.ts";
import { READER_PROMPT } from "../lib/prompts.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("W17-1 every function the final walkthrough needs is linked from the site's navigation", () => {
  const layout = read("app/layout.tsx");
  for (const href of ["/product", "/product?sample=1", "/rules", "/pricing", "/simulator", "/about", "/dashboard", "/docs", "/privacy"]) {
    assert.ok(layout.includes(`href="${href}"`), `missing link to ${href}`);
  }
  for (const page of ["app/page.tsx", "app/product/page.tsx", "app/pricing/page.tsx", "app/simulator/page.tsx", "app/about/page.tsx", "app/dashboard/page.tsx", "app/docs/page.tsx"]) {
    assert.ok(existsSync(new URL(`../${page}`, import.meta.url)), `missing page ${page}`);
  }
});

test("W17-1b the About page holds the defense deck, the 10:1 memo and the shadow clause", () => {
  const about = read("app/about/page.tsx");
  for (const id of ['id="deck"', 'id="ten-to-one"', 'id="shadow"']) assert.ok(about.includes(id), id);
});

test("W17-2 the dashboard's money and payment numbers come from the pricing ledger", () => {
  const t = tally();
  const row = (what: string) => ROWS.find((r) => r.what === what)!.value;
  assert.equal(t.paid, 1);
  assert.equal(received(), 60);
  assert.equal(row("Paid"), `${t.paid} (MX$${received()})`);
  assert.equal(row("Said yes, no money"), String(t.stated));
  assert.equal(row("Said no"), String(t.rejected));
  assert.equal(row("Pricing conversations (WhatsApp, all known contacts)"), String(CONVERSATIONS.length));
});

test("W17-3 the reach is an honest range and nothing simulated is counted", () => {
  assert.deepEqual(REACHED, { min: 6, max: 8 });
  assert.ok(REACHED.max < TARGET_USERS, "below target must stay visible");
  assert.equal(W13_SESSIONS.length, 2);
  assert.equal(W15_BATCH.checks + W15_BATCH.storeRequests + W15_BATCH.shares, 0);
  assert.ok(NOT_COUNTED.some((x) => /persona/i.test(x) && /synthetic/i.test(x)));
  assert.ok(!RULES_READ.some((r) => /fictional/i.test(r.store)), "fictional stores never appear as read rules");
  for (const r of ROWS) assert.ok(!/persona|simulated|fictional/i.test(r.what), `simulated row counted: ${r.what}`);
});

test("W17-4 each V2 roadmap build names a real user's pain and a file that holds the evidence", () => {
  assert.equal(ROADMAP.length, 3);
  for (const r of ROADMAP) {
    assert.ok(r.pain.length > 40 && r.what.length > 40, r.build);
    for (const file of r.evidence.split("·").map((s) => s.trim().split(" ")[0])) {
      assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `evidence file missing: ${file}`);
    }
  }
});

test("W17-5 the prompt library shows the exact prompt the reader sends", () => {
  const route = read("app/api/extract/route.ts");
  assert.ok(route.includes('import { READER_PROMPT as PROMPT } from "@/lib/prompts"'));
  assert.ok(!/const PROMPT = `/.test(route), "the reader must not keep its own copy of the prompt");
  assert.ok(READER_PROMPT.startsWith("You read a screenshot of an online-store checkout"));
});

test("W17-6 the new pages never use the banned promise words", () => {
  const text = [read("app/dashboard/page.tsx"), read("app/docs/page.tsx"), read("app/about/page.tsx"), JSON.stringify(ROADMAP), JSON.stringify(ROWS), NOT_COUNTED.join(" ")].join(" ");
  assert.ok(!BANNED.test(text), text.match(BANNED)?.[0]);
});
