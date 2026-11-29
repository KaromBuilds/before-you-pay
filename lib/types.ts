export type Category = "apparel" | "footwear" | "accessory" | "other";

/** Line item: one product row read from the checkout screenshot. Every field is editable by the buyer. */
export interface Item {
  id: string;
  name: string;
  brand: string;
  size: string;
  category: Category;
  listPrice: number | null; // unit price before discount, MXN
  paidPrice: number | null; // unit price actually charged, MXN
  qty: number;
  sizeHasCm?: boolean | null;
  /** Week 16: the buyer's own answer to "is this one of the store's exceptions?".
   * undefined = not marked (the engine matches the name); an id = marked by the buyer; null = "none of these". */
  exception?: string | null;
}

/** What the vision reader saw. The screenshot itself is never stored. */
export interface Extraction {
  store: string | null;
  items: Item[];
  discountCodes: string[];
  shipping: number | null;
  total: number | null;
  returnTermsVisible: string | null;
  pressureCues: string[];
  source: "screenshot" | "simulated";
  checkedAt: string;
}

export type Returnable = "yes" | "no" | "unknown";
/** advertised = the store's own words; unverified = we could not read the store's own words. Nothing is ever "verified" here. */
export type EvidenceStatus = "advertised" | "unverified";

/** Week 16: a category the store's own page excludes or conditions, e.g. Palacio's "trajes de baño".
 * returnable "no" = the store says no returns; "unknown" = returns only under a condition a checkout can't show. */
export interface StoreException {
  id: string;
  label: string; // plural, as shown to the buyer: "swimwear"
  words: string; // the store's own words, short
  returnable: "no" | "unknown";
  /** For "unknown": the condition, short, as shown on the rule card ("only with its hygiene strip"). */
  condition?: string;
  /** Lowercase, accent-free words or phrases that identify the item by its name. */
  terms: string[];
  nextStep: string;
}

/** Return rule: what a store's own text says, with its source and check date. */
export interface ReturnRule {
  store: string;
  aliases?: string[];
  regularReturnable: Returnable;
  discountedReturnable: Returnable;
  windowDays: number | null;
  costNote: string | null;
  status: EvidenceStatus;
  source: string;
  sourceUrl: string | null;
  checkedAt: string;
  note: string;
  exceptions?: StoreException[];
  /** When a rule is rebuilt from text, the date its exceptions were read (they come from the curated row). */
  exceptionsCheckedAt?: string;
}

export type Level = "high" | "medium" | "info";

/** Pressure flag or risk flag. Team 8 Condition 5: every flag ends in exactly one next step. */
export interface Flag {
  id: string;
  level: Level;
  title: string;
  detail: string;
  nextStep: string;
}

/** Why an item got its returnable value (Week 16: every item says why). */
export type RiskReason =
  | { kind: "rule" } // the rule for full-price or discounted items
  | { kind: "exception"; exception: string } // a category the store excludes or conditions
  | { kind: "unclassified" } // the store has exceptions and we can't tell if this item is one
  | { kind: "stale" }; // the rule said returnable, but nobody re-checked it in 30 days

export interface ItemRisk {
  itemId: string;
  amount: number;
  discounted: boolean;
  returnable: Returnable;
  reason: RiskReason;
}

export interface Result {
  amountPaid: number | null;
  amountPaidSource: "total on screenshot" | "sum of items" | "unknown";
  /** Money at risk = confirmed final sale + return not confirmed. */
  moneyAtRisk: number;
  finalSale: number;
  notConfirmed: number;
  /** Week 13: total on the screen minus what we could read (items + shipping). Shown, never hidden. */
  unread: number;
  /** Week 16 check 2: items with no price. Their money isn't in moneyAtRisk, so the headline can't read as a clean zero. */
  unpriced: number;
  perItem: ItemRisk[];
  flags: Flag[];
  nextStep: string;
  rule: ReturnRule;
}

export type Decision = "wait" | "change_size" | "buy_anyway";
