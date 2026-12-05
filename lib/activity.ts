// Week 17 · Demo Day. The dashboard's single source: real activity from the weekly evidence logs, by role, never by name.
// Outreach, observed use, repeat use and willingness to pay stay in separate rows (Week 17 Business instructions).
// Pricing numbers are computed from lib/evidence.ts, so the dashboard and the pricing ledger can't disagree (test W17-2).
import { CONVERSATIONS, received, tally } from "./evidence.ts";
import { RETURN_RULES } from "./policies.ts";

export const UPDATED = "2026-12-05";
export const TARGET_USERS = 10;

/** Week 13: remote, unmoderated sessions on the user's own phone with a real cart (docs/w13/USERS_W13.md). */
export const W13_SESSIONS = [
  { who: "Amazon buyer (phone)", date: "2026-11-05", did: "Uploaded twice, then chose “I'll wait.”" },
  { who: "Buyer, 24, on the Zara app (phone)", date: "2026-11-05", did: "Uploaded once; no decision pressed. The app read MX$4,997 of a MX$9,492 cart." },
];

/** Week 15 Batch 1: WhatsApp one-to-one, permission first (docs/w15/OUTREACH_W15.md). */
export const W15_BATCH = { date: "2026-11-22", asked: 4, permission: 2, noReply: 2, peopleOpened: 2, opens: 4, nudged: 1, checks: 0, storeRequests: 0, shares: 0 };

const t = tally();

/**
 * Distinct real people. The logs record roles, not names, so the two Week 13 users may or may not be among the
 * pricing contacts: the honest count is a range. The Week 15 batch is a subset of the pricing contacts.
 */
export const REACHED = { min: Math.max(CONVERSATIONS.length, W13_SESSIONS.length), max: CONVERSATIONS.length + W13_SESSIONS.length };

export interface Row {
  stage: "Outreach" | "Observed use" | "Repeat use" | "Willingness to pay";
  what: string;
  value: string;
  date: string;
  source: string;
}

export const ROWS: Row[] = [
  { stage: "Outreach", what: "Pricing conversations (WhatsApp, all known contacts)", value: String(CONVERSATIONS.length), date: "Nov 10–16", source: "docs/w14/PRICING_W14.md" },
  { stage: "Outreach", what: "Week 15 batch: asked → said yes → opened both pieces", value: `${W15_BATCH.asked} → ${W15_BATCH.permission} → ${W15_BATCH.peopleOpened} (1 nudged)`, date: "Nov 22", source: "docs/w15/OUTREACH_W15.md" },
  { stage: "Outreach", what: "Checks, store requests or shares that came from the batch", value: String(W15_BATCH.checks + W15_BATCH.storeRequests + W15_BATCH.shares), date: "Nov 22", source: "docs/w15/OUTREACH_W15.md" },
  { stage: "Observed use", what: "Ran the checker on their own real cart (seen in the anonymous event log)", value: String(W13_SESSIONS.length), date: "Nov 5", source: "docs/w13/USERS_W13.md" },
  { stage: "Observed use", what: "Decisions recorded on a real cart", value: "1 (“I'll wait”)", date: "Nov 5", source: "docs/w13/USERS_W13.md" },
  { stage: "Repeat use", what: "Came back for a second check", value: "0 documented", date: "—", source: "One buyer was invited back; no return visit recorded" },
  { stage: "Willingness to pay", what: "Paid", value: `${t.paid} (MX$${received()})`, date: "Nov 16", source: "lib/evidence.ts" },
  { stage: "Willingness to pay", what: "Said yes, no money", value: String(t.stated), date: "Nov 10–16", source: "lib/evidence.ts" },
  { stage: "Willingness to pay", what: "Asked for the pack on the site", value: String(t.requested), date: "—", source: "lib/evidence.ts" },
  { stage: "Willingness to pay", what: "Said no", value: String(t.rejected), date: "Nov 16", source: "lib/evidence.ts" },
];

/** What is logged but never counted as users or demand. */
export const NOT_COUNTED = [
  "The founder's own clicks and the founder's own willingness to pay.",
  "Persona tests (Rocío, 51 and Diego, 21): synthetic, run in fresh chats. They find confusion; they are not users.",
  "Praise (“qué buena idea”, “with this I won't keep losing money”): logged, never counted as demand.",
  "Fictional sample checks: they run the real engine on an invented cart.",
];

/** Rule freshness, read straight from the rule table the checker uses. Fictional stores are left out. */
export const RULES_READ = RETURN_RULES.filter((r) => !/fictional/i.test(r.store)).map((r) => ({ store: r.store, checkedAt: r.checkedAt, status: r.status }));

/** The next test (Week 17 brief, section 6) and the result that would prove the claim wrong. */
export const NEXT_TEST = {
  test: "Observe ten real clothing checkouts, counting what people do apart from what they say, and ask each buyer what the app told them.",
  wrongIf: "Six or more already show the discounted item's return rule on the payment screen, or six or more buyers tell me the correct rule before the app shows it.",
};
