// Week 17 · "Show what transfers": the Week 15 rule-desk process run for a different audience (someone who RECEIVED
// clothes as a gift in the wrong size). Same rule row, same card shape, same content check. Not published on the site.
// Run: node --experimental-strip-types --no-warnings docs/w17/transfer_check.ts
import { RETURN_RULES } from "../../lib/policies.ts";
import { lintPiece, storePiece, type Piece } from "../../lib/content.ts";

const base = storePiece("zara", "Zara", "from the shipping date", "", "finished"); // the Week 15 Zara card, reused as-is
const zara = RETURN_RULES.find((r) => r.store === "Zara México")!;

export const GIFT_PIECE: Piece = {
  ...base,
  id: "gift-zara",
  // Changed: the reader received it, so the price is left out and the clock is explained from the giver's side.
  facts: [
    ...base.facts.filter((f) => !/how to return/i.test(f.label)),
    { label: "If it was a gift", value: "The 30 days count from the day it shipped, not from the day you opened it", tone: "unknown" },
  ],
  body:
    "Got clothes from Zara as a gift and the size is wrong? Zara México's page gives 30 days from the shipping date. " +
    "If it was bought on sale, the page doesn't say, so count it as risk. Ask the person who gave it for the order number this week.",
  nextStep: "Ask the person who gave it for the order number this week.",
};

const today = "2026-12-05";
console.log(JSON.stringify({ rowCheckedAt: zara.checkedAt, facts: GIFT_PIECE.facts, body: GIFT_PIECE.body, problems: lintPiece(GIFT_PIECE, today) }, null, 1));

// A careless first draft, to show the check still catches what a different audience tempts you to write.
const careless: Piece = { ...GIFT_PIECE, id: "gift-careless", body: "Zara takes back gifts and sale items for 60 days, so you can return it!" };
console.log("careless draft:", lintPiece(careless, today));
