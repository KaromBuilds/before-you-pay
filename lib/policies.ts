import type { ReturnRule, Returnable } from "./types";

// Week 16 · words that identify an item in a store's excluded categories. Lowercase, without accents; matched as whole
// words (a plural "s" or "es" is allowed), so "bra" matches "Bras" but never "brazalete". The buyer can override any match.
const SWIMWEAR = ["traje de bano", "trajes de bano", "banador", "bikini", "tankini", "monokini", "trikini", "swimsuit", "swimwear", "swim trunk", "swim short", "short de bano", "shorts de bano", "bermuda de bano", "ropa de bano"];
const LINGERIE = ["lenceria", "lingerie", "bra", "brasier", "bralette", "sosten", "sujetador", "corset", "corpino", "tanga", "thong", "panty", "panties", "pantaleta", "babydoll", "liguero"];
const UNDERWEAR = ["ropa interior", "underwear", "boxer", "calzon", "calzoncillo", "trusa", "brief", "camiseta interior", "playera interior", "undershirt"];
const EVENING = ["vestido de noche", "vestidos de noche", "vestido de gala", "evening dress", "evening gown", "gown"];
const BEAUTY = ["perfume", "eau de", "fragancia", "fragrance", "colonia", "cologne", "maquillaje", "makeup", "labial", "lipstick", "rimel", "mascara", "cosmetico", "cosmetic"];
const SOCKS = ["calcetin", "calceta", "sock"];
const KEEP = "Compare the size chart in centimeters with one you own before paying.";

// Curated return rules. Charter principle 2: every rule carries its source and check date.
// "advertised" = the store's own published words. Anything the store's page does not say stays "unknown".
export const RETURN_RULES: ReturnRule[] = [
  {
    store: "Zara México",
    aliases: ["zara"],
    regularReturnable: "yes",
    discountedReturnable: "unknown",
    windowDays: 30,
    costNote: "Free in a Zara store; MX$69 per request at a drop-off point, deducted from the refund.",
    status: "advertised",
    source: "zara.com/mx · Help center: How to return",
    sourceUrl: "https://www.zara.com/mx/es/help-center/HowToReturn",
    // Week 16 · re-read Nov 29: same window and fee as Nov 1 and 22. Its "special return conditions" page, read for the
    // first time on Nov 24 and again Nov 29, is now in the row as exceptions (the false MX$0 fix).
    checkedAt: "2026-11-29",
    note: "30 days from the shipping date, items in original condition with all tags, returned in the same country. The page does not say whether discounted items can be returned. Its separate 'special return conditions' page (zara.com/mx/en/help-center/ReturnSpecialConditions) says underwear can't be returned, swimwear only with its hygiene strip, fragrances and cosmetics only sealed, and pack items not separately. It says nothing about sale items.",
    exceptions: [
      {
        id: "underwear",
        label: "underwear",
        words: "Underwear items may not be exchanged or returned (Kids' tops, bodysuits and vests kept in their original packaging excepted).",
        returnable: "no",
        terms: [...LINGERIE, ...UNDERWEAR],
        nextStep: "Compare the size chart in centimeters with one you own before paying.",
      },
      {
        id: "swimwear",
        label: "swimwear",
        words: "Swimwear: must include the hygiene strip.",
        returnable: "unknown",
        condition: "only with its hygiene strip",
        terms: SWIMWEAR,
        nextStep: "If you buy it, leave the hygiene strip on until you've tried it on.",
      },
      {
        id: "beauty",
        label: "fragrances and cosmetics",
        words: "Fragrances and cosmetics: must be returned in the original sealed packaging.",
        returnable: "unknown",
        condition: "only sealed",
        terms: BEAUTY,
        nextStep: "If you buy it, don't open the seal until you're sure you'll keep it.",
      },
    ],
  },
  {
    store: "El Palacio de Hierro",
    // Week 13 bug: the reader returned "elpalaciodehierro.com" on one checkout and "El Palacio de Hierro" on another.
    // Aliases cover both. Brands sold on Palacio's site (e.g. Brownie) follow Palacio's rule: the seller decides, not the brand.
    aliases: ["elpalaciodehierro", "palacio de hierro", "el palacio"],
    regularReturnable: "yes",
    discountedReturnable: "unknown",
    windowDays: 30,
    costNote: "Return by courier or at drop-off points in some Palacio stores. The page does not state a return fee.",
    status: "advertised",
    source: "elpalaciodehierro.com · Cambios y devoluciones",
    sourceUrl: "https://www.elpalaciodehierro.com/cambios-devoluciones.html",
    // Week 16 · read again by hand on Nov 24: word for word the same as Nov 5, Buen Fin in between. An automated read
    // failed on Nov 29 (the page refuses non-browser readers), so Nov 24 stays the date.
    checkedAt: "2026-11-24",
    note: "Up to 30 days after delivery, by calling 55-5725-2246 for a folio. No returns on perfume and cosmetics, lingerie, underwear, evening dresses or swimwear. The page does not say whether discounted items can be returned. (The same page also mentions 'three days' to inspect the item; we use the 30-day return step.)",
    exceptions: [
      { id: "swimwear", label: "swimwear", words: "Artículos sin cambios ni devoluciones: Trajes de baño", returnable: "no", terms: SWIMWEAR, nextStep: KEEP },
      { id: "lingerie", label: "lingerie", words: "Artículos sin cambios ni devoluciones: Lencería", returnable: "no", terms: LINGERIE, nextStep: KEEP },
      { id: "underwear", label: "underwear", words: "Artículos sin cambios ni devoluciones: Ropa interior", returnable: "no", terms: UNDERWEAR, nextStep: KEEP },
      { id: "evening", label: "evening dresses", words: "Artículos sin cambios ni devoluciones: Vestidos de noche", returnable: "no", terms: EVENING, nextStep: KEEP },
      { id: "beauty", label: "perfume and cosmetics", words: "Artículos sin cambios ni devoluciones: Perfumería y cosméticos", returnable: "no", terms: BEAUTY, nextStep: KEEP },
      {
        // Doubt counts as risk: the return page excludes "ropa interior" and never names socks, but Palacio's own menu
        // files socks under Ropa interior.
        id: "socks",
        label: "socks",
        words: "The page excludes 'Ropa interior' and doesn't name socks; Palacio's own menu lists socks under Ropa interior.",
        returnable: "unknown",
        condition: "count as unclear (Palacio's menu files them under underwear)",
        terms: SOCKS,
        nextStep: "Call Palacio at 55-5725-2246 and ask whether socks count as underwear before paying.",
      },
    ],
  },
  {
    store: "The North Face México",
    aliases: ["the north face", "north face", "tnf"],
    regularReturnable: "unknown",
    discountedReturnable: "unknown",
    windowDays: null,
    costNote: null,
    status: "unverified",
    source: "thenorthface.com.mx return-policy page rendered no policy text when checked",
    sourceUrl: null,
    checkedAt: "2026-10-15",
    note: "One buyer reports a discounted-item return was refused. Not confirmed from the store's own text.",
  },
  {
    store: "Cumbre Outdoor (fictional)",
    aliases: ["cumbre"],
    regularReturnable: "yes",
    discountedReturnable: "no",
    windowDays: 15,
    costNote: null,
    status: "advertised",
    source: "Fictional demo policy written for this prototype",
    sourceUrl: null,
    checkedAt: "2026-11-01",
    note: "Demo only: 'Items bought with a promotional code are final sale.'",
  },
];

/** Week 16 · one line for the rule card and the checker: "No returns on X, Y · Z only with …". */
export function exceptionsSummary(r: ReturnRule): string | null {
  const ex = r.exceptions ?? [];
  if (!ex.length) return null;
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const no = ex.filter((e) => e.returnable === "no").map((e) => e.label);
  const cond = ex.filter((e) => e.returnable === "unknown").map((e) => cap(`${e.label} ${e.condition ?? "only under a condition"}`));
  return [no.length ? `No returns on ${no.join(", ")}` : "", ...cond].filter(Boolean).join(" · ");
}

export function unknownRule(store: string | null, today: string): ReturnRule {
  return {
    store: store || "Unknown store",
    regularReturnable: "unknown",
    discountedReturnable: "unknown",
    windowDays: null,
    costNote: null,
    status: "unverified",
    source: "No return rule found on the screenshot or in our table",
    sourceUrl: null,
    checkedAt: today,
    note: "Paste the store's return policy below and we'll read it.",
  };
}

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function findRule(store: string | null): ReturnRule | null {
  if (!store) return null;
  const s = ` ${norm(store)} `;
  for (const r of RETURN_RULES) {
    const keys = [r.store.replace(/\(.*\)/, ""), ...(r.aliases ?? [])].map(norm).filter(Boolean);
    if (keys.some((k) => s.includes(` ${k} `) || s.includes(` ${k}`))) return r;
  }
  return null;
}

// Conservative keyword reading of policy text: says "no"/"yes" only on explicit wording, otherwise "unknown".
const NO_DISCOUNTED = [
  /(promoci|descuento|oferta|rebaja|liquidaci|sale|promotional|discount|clearance)[^.]{0,80}(no (se )?(aceptan|aplica|admite|tienen|son)[^.]{0,30}(devoluci|cambio|reembolso)|venta final|final sale|cannot be returned|non.?returnable|not eligible)/,
  /(no (se )?(aceptan|aplica|admite)[^.]{0,30}(devoluci|cambio|reembolso))[^.]{0,80}(promoci|descuento|oferta|rebaja|liquidaci|sale|promotional|discount|clearance)/,
  /(venta final|final sale)/,
];
const NO_ANY = [/no (se )?(aceptan|realizan|hacen) (devoluciones|cambios)/, /no returns/, /all sales (are )?final/];
const YES_ANY = [/(\d{1,2}) (dias|days)[^.]{0,60}(devoluci|cambio|return|refund)/, /(devoluci|return|refund)[^.]{0,60}(\d{1,2}) (dias|days)/];

export function classifyPolicyText(text: string): { regular: Returnable; discounted: Returnable } {
  const t = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  // Bug fix (Week 12): "Los artículos en promoción no aceptan devoluciones" was read as "no returns at all".
  // A no-returns sentence only counts as store-wide when it doesn't mention discounts.
  const DISC = /(promoci|descuento|oferta|rebaja|liquidaci|sale\b|promotional|discount|clearance)/;
  const sentences = t.split(/[.\n;]+/);
  if (sentences.some((s) => NO_ANY.some((r) => r.test(s)) && !DISC.test(s))) return { regular: "no", discounted: "no" };
  return {
    regular: YES_ANY.some((r) => r.test(t)) ? "yes" : "unknown",
    discounted: NO_DISCOUNTED.some((r) => r.test(t)) ? "no" : "unknown",
  };
}

/** Pick the rule for a check: text the buyer pasted > wording visible on the screenshot > curated table > unknown. */
export function resolveRule(store: string | null, visibleTerms: string | null, pasted: string | null, today: string): ReturnRule {
  const fromText = (text: string, source: string): ReturnRule | null => {
    const c = classifyPolicyText(text);
    if (c.regular === "unknown" && c.discounted === "unknown") return null;
    const base = findRule(store);
    return {
      store: store || "This store",
      regularReturnable: c.regular !== "unknown" ? c.regular : base?.regularReturnable ?? "unknown",
      discountedReturnable: c.discounted !== "unknown" ? c.discounted : base?.discountedReturnable ?? "unknown",
      windowDays: base?.windowDays ?? null,
      costNote: base?.costNote ?? null,
      status: "advertised",
      source,
      sourceUrl: null,
      checkedAt: today,
      note: `"${text.slice(0, 160)}${text.length > 160 ? "…" : ""}"`,
      // Week 16 · found while fixing the false MX$0: a rule read from the screenshot's own wording or from pasted text
      // dropped the store's exceptions, so "30 días para devoluciones" on a Palacio checkout brought the zero back.
      exceptions: base?.exceptions,
      exceptionsCheckedAt: base?.exceptions ? base.checkedAt : undefined,
    };
  };
  if (pasted && pasted.trim().length >= 15) {
    const r = fromText(pasted.trim().slice(0, 3000), "Policy text you pasted (keyword reading; read it yourself too)");
    if (r) return r;
  }
  if (visibleTerms) {
    const r = fromText(visibleTerms, "Return wording visible on your screenshot (keyword reading)");
    if (r) return r;
  }
  return findRule(store) ?? unknownRule(store, today);
}
