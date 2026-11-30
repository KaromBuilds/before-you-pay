// The Step-5 engine: turns what the buyer already has (a checkout screenshot, read into fields)
// into the pesos she would lose if the size fails, under that store's real return rule.
// Team 8 Condition 1: the AI only reads; this deterministic code decides what is shown.
import type { Extraction, Flag, Item, ItemRisk, Result, ReturnRule, StoreException } from "./types";

export const mxn = (n: number) => "MX$" + Math.round(n).toLocaleString("en-US");

/** Words the product must never say (Charter principle 2: no false certainty). */
export const BANNED = /\b(safe|will fit|guaranteed|risk[- ]free|no risk)\b/i;

export function lineTotal(i: Item): number | null {
  return i.paidPrice == null ? null : i.paidPrice * Math.max(1, i.qty);
}

export function isDiscounted(i: Item, codes: string[]): boolean {
  if (i.listPrice != null && i.paidPrice != null && i.paidPrice < i.listPrice) return true;
  return codes.length > 0;
}

const words = (s: string) => new Set(s.toLowerCase().split(/\W+/).filter((w) => w.length > 3));
function similar(a: Item, b: Item): boolean {
  if (a.category !== b.category) return false;
  if (a.name.trim().toLowerCase() === b.name.trim().toLowerCase()) return true;
  const wa = words(a.name);
  return [...words(b.name)].filter((w) => wa.has(w)).length >= 2;
}

const ruleLabel = (r: ReturnRule) => r.store.replace(/\s*\(fictional\)/, "");

// Week 16 · the false "MX$0 at risk" fix (Team 6 Advisory Blueprint). An item in a category the store itself excludes,
// an item we can't classify at a store that has exclusions, or a rule nobody re-read in 30 days can never count as zero.
const DAY = 86_400_000;
export const STALE_DAYS = 30;
const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The store exception an item's name belongs to, matched on whole words (a plural "s"/"es" allowed). */
export function matchException(name: string, rule: ReturnRule): StoreException | null {
  const n = plain(name);
  for (const ex of rule.exceptions ?? [])
    if (ex.terms.some((t) => new RegExp(`(^| )${escape(t)}(s|es)?( |$)`).test(n))) return ex;
  return null;
}

/** Days between the day the rule was read and the day of the check. Fictional demo rules don't age. */
export function ruleAgeDays(rule: ReturnRule, on: string): number | null {
  if (/\(fictional\)/.test(rule.store) || rule.status !== "advertised") return null;
  const a = Date.parse(rule.checkedAt), b = Date.parse(on);
  return isFinite(a) && isFinite(b) ? Math.floor((b - a) / DAY) : null;
}

export const readOn = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function analyze(ex: Extraction, rule: ReturnRule): Result {
  const flags: Flag[] = [];

  // Amount paid
  const lines = ex.items.map(lineTotal);
  let amountPaid: number | null = null;
  let amountPaidSource: Result["amountPaidSource"] = "unknown";
  if (ex.total != null) {
    amountPaid = ex.total;
    amountPaidSource = "total on screenshot";
  } else if (lines.length && lines.every((x) => x != null)) {
    amountPaid = (lines as number[]).reduce((a, b) => a + b, 0) + (ex.shipping ?? 0);
    amountPaidSource = "sum of items";
  }

  // Money at risk per item
  const exceptions = rule.exceptions ?? [];
  const age = ruleAgeDays(rule, ex.checkedAt);
  const stale = age != null && age > STALE_DAYS;
  const perItem: ItemRisk[] = ex.items.map((it) => {
    const discounted = isDiscounted(it, ex.discountCodes);
    const base = { itemId: it.id, amount: lineTotal(it) ?? 0, discounted };
    // The buyer's own mark wins (an id from this store's list, or null = "none of these"); otherwise match the name.
    const marked = it.exception === null ? null : exceptions.find((e) => e.id === it.exception);
    const exc = marked === null ? null : (marked ?? matchException(it.name, rule));
    if (exc) return { ...base, returnable: exc.returnable, reason: { kind: "exception", exception: exc.id } };
    if (marked !== null && exceptions.length && it.category === "other")
      return { ...base, returnable: "unknown", reason: { kind: "unclassified" } };
    const r = discounted ? rule.discountedReturnable : rule.regularReturnable;
    if (r === "yes" && stale) return { ...base, returnable: "unknown", reason: { kind: "stale" } };
    return { ...base, returnable: r, reason: { kind: "rule" } };
  });
  const sum = (ps: ItemRisk[]) => ps.reduce((a, p) => a + p.amount, 0);
  const finalSale = sum(perItem.filter((p) => p.returnable === "no"));
  const notConfirmed = sum(perItem.filter((p) => p.returnable === "unknown"));
  const byRule = perItem.filter((p) => p.reason.kind === "rule");
  const store = ruleLabel(rule);

  // 00. Week 16 check 2 (safe failure): a price the reader couldn't see, or letters typed in the price field, used to
  // count as zero with no flag, so a one-item cart read "MX$0 at risk". The number above is incomplete: say so first.
  const unpriced = ex.items.filter((i) => i.paidPrice == null);
  // An amount that leaves out an item with no price is never printed as a clean figure, and never as "MX$0"
  // (persona test, Rocío: "MX$0 +" next to her swimsuit read as "I lose nothing").
  const amtOf = (ps: ItemRisk[], lead = true) => {
    const s = sum(ps), miss = ps.some((p) => unpriced.some((i) => i.id === p.itemId));
    if (!miss) return mxn(s);
    if (s > 0) return `${mxn(s)} + a price we couldn't read`;
    return lead ? "Price not read" : "an item whose price we couldn't read";
  };
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  if (unpriced.length) {
    const one = unpriced.length === 1;
    flags.push({
      id: "no-price",
      level: "high",
      title: one ? `No price for “${unpriced[0].name || "an item"}”` : `No price for ${unpriced.length} items`,
      detail: `We couldn't read what you'll pay for ${one ? "it" : "them"}, so ${one ? "its" : "their"} money isn't counted in the number above. Your real risk may be higher.`,
      nextStep: "Type the price you'll pay in the box under the amount at the top.",
    });
  }

  // 0. Week 13 user sessions: long carts don't fit in one screenshot. If the total on the screen is bigger than
  // what we read, say so (Team 8 Condition 4: when the product read less than the user showed it, it says so).
  let unread = 0;
  if (ex.total != null && lines.length && lines.every((x) => x != null)) {
    const readSum = (lines as number[]).reduce((a, b) => a + b, 0) + (ex.shipping ?? 0);
    const gap = Math.round((ex.total - readSum) * 100) / 100;
    if (gap > Math.max(50, ex.total * 0.05)) {
      unread = gap;
      flags.push({
        id: "items-missing",
        level: "high",
        title: `We read ${mxn(readSum)}, but your screen shows a total of ${mxn(ex.total)}`,
        detail: `About ${mxn(gap)} may be items we couldn't see (a long cart, or the rest of the page). That money isn't counted above, so your real risk may be higher.`,
        nextStep: "Add a screenshot of the rest of your cart.",
      });
    }
  }

  // 0b. Week 13 user sessions: some store apps (Zara's) never print the store's name on the cart.
  if (!ex.store && rule.status === "unverified") {
    flags.push({
      id: "no-store",
      level: "high",
      title: "We couldn't see the store's name",
      detail: "Some store apps don't show it on the cart, so we can't look up that store's return rule.",
      nextStep: "Open “What we read” below and type the store's name, for example Zara.",
    });
  }

  // 0c. Week 16 · a category the store's own page excludes (or only takes back under a condition a checkout can't show).
  const nameOf = (id: string) => ex.items.find((i) => i.id === id)?.name ?? "this item";
  for (const exc of exceptions) {
    const hit = perItem.filter((p) => p.reason.kind === "exception" && p.reason.exception === exc.id);
    if (!hit.length) continue;
    const amt = amtOf(hit), one = hit.length === 1;
    const what = one ? `“${nameOf(hit[0].itemId)}”` : `these ${hit.length} items`;
    flags.push({
      id: `exception-${exc.id}`,
      level: "high",
      title: exc.returnable === "no"
        ? `${amt}: ${store} takes no returns on ${exc.label}`
        : `${amt}: ${store} takes ${exc.label} back only under a condition`,
      detail: `${store}'s page (read ${readOn(rule.exceptionsCheckedAt ?? rule.checkedAt)}): “${exc.words.replace(/\.$/, "")}”. ` + (exc.returnable === "no"
        ? `We read ${what} as ${exc.label}. If the size fails, you keep ${one ? "it" : "them"}.`
        : `We read ${what} as ${exc.label}. A checkout can't show that condition, so this money counts as at risk, not protected.`),
      nextStep: exc.nextStep,
    });
  }

  // 0d. Week 16 · the store has exclusions and we can't tell whether this item is one of them: doubt counts as risk.
  const unclassified = perItem.filter((p) => p.reason.kind === "unclassified");
  if (unclassified.length) {
    flags.push({
      id: "unclassified",
      level: "high",
      title: `Return not confirmed for ${amtOf(unclassified, false)}: we can't tell what ${unclassified.length === 1 ? `“${nameOf(unclassified[0].itemId)}” is` : `${unclassified.length} items are`}`,
      detail: `${store} takes no returns on some categories (${exceptions.map((e) => e.label).join(", ")}). We couldn't match ${unclassified.length === 1 ? "this item" : "these items"} to any of them, so the money counts as at risk, not protected.`,
      nextStep: "Open “What we read” below and set “Store exception” for that item.",
    });
  }

  // 0e. Week 16 · a rule nobody re-read in 30 days stops saying "returnable" by itself.
  const staled = perItem.filter((p) => p.reason.kind === "stale");
  if (staled.length) {
    flags.push({
      id: "stale-rule",
      level: "high",
      title: `${store}'s rule hasn't been re-checked in ${age} days`,
      detail: `We last read it on ${readOn(rule.checkedAt)}. A rule nobody has re-read in ${STALE_DAYS} days isn't treated as returnable, so ${amtOf(staled, false)} counts as at risk, not protected.`,
      nextStep: rule.sourceUrl
        ? `Open ${store}'s return page and check it still takes returns before paying.`
        : `Find ${store}'s return policy and paste it below before paying.`,
    });
  }

  // 1. Final sale (the store's rule for full-price or discounted items)
  const ruleFinal = byRule.filter((p) => p.returnable === "no");
  if (ruleFinal.length) {
    const n = byRule.filter((p) => p.returnable === "no").length;
    flags.push({
      id: "final-sale",
      level: "high",
      title: `${cap(amtOf(ruleFinal, false))} is final sale`,
      detail: `${store}'s own words say ${n === 1 ? "this item can't" : `these ${n} items can't`} be returned. If the size fails, you keep ${n === 1 ? "it" : "them"}.`,
      nextStep: "Compare the store's size chart in centimeters with a garment you own before paying.",
    });
  }

  // 2. Return not confirmed (unknown stays unknown)
  const ruleUnknown = byRule.filter((p) => p.returnable === "unknown");
  if (ruleUnknown.length) {
    const anyDiscounted = byRule.some((p) => p.returnable === "unknown" && p.discounted);
    flags.push({
      id: "not-confirmed",
      level: "high",
      title: `Return not confirmed for ${amtOf(ruleUnknown, false)}`,
      detail: anyDiscounted
        ? `We couldn't find ${store}'s rule for discounted items, so this money counts as at risk, not protected.`
        : `We couldn't find ${store}'s return rule, so this money counts as at risk, not protected.`,
      nextStep: rule.sourceUrl
        ? `Open ${store}'s return page and search for "rebaja", "promoción" or "descuento" before paying.`
        : `Find ${store}'s return policy and paste it below before paying.`,
    });
  }

  // 3. Size not visible
  for (const it of ex.items) {
    if ((it.category === "apparel" || it.category === "footwear" || it.category === "accessory") && !it.size.trim()) {
      flags.push({
        id: `no-size-${it.id}`,
        level: "high",
        title: `No size visible for "${it.name}"`,
        detail: "The checkout doesn't show which size you picked.",
        nextStep: "Go back to the cart and confirm the size before paying.",
      });
    }
  }

  // 4. Duplicates / several units
  // Bug fix (Week 12 test pass): "Hooded Thermal Puffer Jacket" + "Thermal Puffer Jacket" was reported as
  // '"Hooded Thermal Puffer Jacket" appears twice'. Only identical names are "twice"; similar ones are named as a pair.
  const dupes: string[] = [];
  for (let i = 0; i < ex.items.length; i++)
    for (let j = i + 1; j < ex.items.length; j++) {
      const a = ex.items[i], b = ex.items[j];
      if (!similar(a, b)) continue;
      dupes.push(a.name.trim().toLowerCase() === b.name.trim().toLowerCase() ? `"${a.name}" appears twice` : `"${a.name}" and "${b.name}" are very similar`);
    }
  const multi = ex.items.filter((i) => i.qty > 1);
  if (dupes.length || multi.length) {
    flags.push({
      id: "duplicates",
      level: "medium",
      title: "Same or very similar items",
      detail: [...new Set(dupes)].concat(multi.map((i) => `${i.qty} × "${i.name}"`)).join("; ") + ". If the size is wrong, it's wrong for all of them.",
      nextStep: "Buy one, check the fit at home, then buy the rest.",
    });
  }

  // 5. Pressure on the checkout (pressure flags)
  if (ex.pressureCues.length) {
    flags.push({
      id: "pressure",
      level: "medium",
      title: "Pressure on this checkout",
      detail: `The screen says ${ex.pressureCues.map((c) => `"${c}"`).join(", ")}. Urgency is designed to make you skip checks.`,
      nextStep: "Close the tab for 10 minutes. A real need will still be there.",
    });
  }
  if (ex.discountCodes.length) {
    flags.push({
      id: "code",
      level: "medium",
      title: `Discount code: ${ex.discountCodes.join(", ")}`,
      detail: "A code can quietly change the return rule. The discount is what pushes the purchase, and it can also be what removes the return.",
      nextStep: `Search the code's terms for "venta final" or "no aplica devolución".`,
    });
  }

  // 6. Return cost (info)
  if (rule.costNote && perItem.some((p) => p.returnable === "yes")) {
    flags.push({
      id: "return-cost",
      level: "info",
      title: rule.windowDays ? `Returns: ${rule.windowDays} days, with conditions` : "Returns have conditions",
      detail: rule.costNote,
      nextStep: "Keep the tags on and the order email until you've tried everything on.",
    });
  }

  const order = { high: 0, medium: 1, info: 2 } as const;
  flags.sort((a, b) => order[a.level] - order[b.level]);

  const nextStep =
    flags[0]?.nextStep ??
    "The store advertises returns for every item here. Keep the tags on until you've tried everything on.";

  return {
    amountPaid,
    amountPaidSource,
    moneyAtRisk: finalSale + notConfirmed,
    finalSale,
    notConfirmed,
    unread,
    unpriced: unpriced.length,
    perItem,
    flags,
    nextStep,
    rule,
  };
}
