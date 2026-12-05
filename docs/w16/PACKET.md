# PACKET — Before You Pay (Week 16 · Hardening: the false "MX$0 at risk")

**Founder:** Karom Asael González Martínez · Team 6 · Technologist this week
**Venture:** Before You Pay, live at **beforeyoupay.xyz**. See [`CHARTER.md`](CHARTER.md) and [`PERSONAS.md`](PERSONAS.md). Earlier packets: [`w12/`](w12/PACKET.md), [`w13/`](w13/PACKET.md), [`w14/`](w14/PACKET.md), [`w15/`](w15/PACKET.md).
**Written before code**, on Nov 29, 2026. Sections 11 and 12 are filled in as the tests run.

**Team 6 Week 16 Advisory Blueprint, the part that binds this build:**

- **Decision:** *"The strongest evidence-backed immediate product fix is the false 'MX$0 at risk' result in What Before You Pay. Asael puts this first for his venture; Ana and Yonathan support it as the strongest cross-venture immediate fix. The result was confirmed in both stores and could falsely reassure a buyer."*
- **Proposed verification:** *"After the fix, repeat the same case that produced 'MX$0 at risk' in both stores. Check that the result no longer hides the excluded item or falsely reassures the buyer."*
- **Commitment:** *"Asael: Fix the confirmed false-zero result and track continuity separately."*
- **Evidence that could change priorities:** *"paid sales and hosting performance that clarify What Before You Pay's sustainability."*

**My declaration this week:** fix the confirmed false zero so that **an item in a category the store itself excludes, an item we can't classify, or a rule nobody has re-checked in 30 days can never show as MX$0**, prove it with the same case in both stores, and keep the continuity question (hosting, upkeep, sales) in its own log.

---

## 1. Problem, in my words

My product exists to show the money a buyer would lose if the size fails. Today it can tell her she'd lose **MX$0** on an item the store has already said it will never take back. The engine only knows two prices: full price and discounted. A full-price item is treated as returnable whenever the store advertises returns, even when the same store's page lists that item's category as *sin cambios ni devoluciones*. A false zero is the worst answer this product can give: it's the "safe" the Charter forbids, said in numbers, at the exact moment she decides to pay.

**Reproduced today, on the code that is live (commit `514291d`, same engine as deploy `79a2bc7`):**

| Store | Fictional cart | What the store's page says | What the app says |
|---|---|---|---|
| El Palacio de Hierro | 1 full-price swimsuit, MX$1,290, no code | No returns on swimwear, lingerie, underwear, perfume and cosmetics, evening dresses | **MX$0 at risk**, next step: "Keep the tags on…" |
| Zara México | 1 full-price 3-pack of boxers, MX$599, no code | Underwear may not be exchanged or returned | **MX$0 at risk**, next step: "Keep the tags on…" |

Why 38 passing tests didn't catch it: the tests check my code against the rules I typed, not my rules against the store. Palacio's exceptions were sitting in the rule's `note` field, which the engine never reads, and Zara's "special return conditions" page had never been read into the table at all.

## 2. Exact user, the moment, and who pays

- **User:** the same buyer as always, on her phone, a few seconds before paying. This week's sharpest case is **December**: beach trips over the holidays put swimsuits, swim trunks and underwear sets in carts, at full price, on department-store and Zara apps. Those are the items the stores exclude.
- **Persona for the test:** Diego (21), buying swim trunks and a shirt at El Palacio de Hierro for a December trip ([`PERSONAS.md`](PERSONAS.md)). Synthetic, labeled as such.
- **Who pays:** unchanged from Week 14 (the buyer: 1 free check a month, MX$60 for four). The fix changes no price and no result for anything that isn't an excluded, unclassified or stale item.
- **Observed vs. hypothesis:** the false zero is **observed** in code for 2 of 2 real stores. That a real tester hit it is **not** observed: in my Week 13 sessions and Week 15 batch nobody bought swimwear or underwear. The fix is justified by the store's own words, not by a complaint.

## 3. Success definition

> On **beforeyoupay.xyz**, the same two carts that produced "MX$0 at risk" (a full-price swimsuit at Palacio, full-price boxers at Zara) now show the item's price **at risk**, name the excluded category in the store's own words with the date it was read, and end in one next step. An item the engine can't classify at a store that has exclusions counts as **not confirmed**, never as zero. A rule nobody has re-checked in 30 days stops saying "returnable" on its own. The buyer can correct every input, including a misread discount code. All of it is covered by regression tests that failed before the fix and pass after it, two production deploys, and a live re-run in both stores.

## 4. Mockup

![Week 16 mockup: the result card after the fix](w16/mockup-w16.png)

Built as an HTML/CSS phone frame in the app's own palette and rendered to PNG (`w16/mockup-w16.html`), the method used since Week 12. It shows the target: the Palacio swimsuit at full price now reads **MX$1,290 at risk**, with the store's own exception quoted, its check date, and one next step.

**Image-generated version.** The same screen, described in words and generated with Canva's AI image generator (Nov 29): a large red "MX$1,290 · at risk if the size fails", the swimwear row, the Palacio warning with its next step, and the three decision buttons. AI text in images isn't exact, so the rendered mockup above is the one the build follows.

![Image-generated mockup (Canva AI, thumbnail)](w16/mockup-w16-ai.png)

## 5. The flow (Mermaid)

### Flowchart: how one item gets its risk

```mermaid
flowchart TD
  A[Item read from the screenshot<br/>every field editable] --> B{Rule found for the store?}
  B -- no --> U[Not confirmed]
  B -- yes --> C{Buyer marked a store exception?}
  C -- "yes: marked" --> E[That exception]
  C -- "said none applies" --> D
  C -- "not marked" --> K{Name matches one of<br/>the store's own exceptions?}
  K -- yes --> E
  K -- no --> L{Store has exceptions and<br/>item type is 'other'?}
  L -- yes --> U2[Not confirmed: unclassified]
  L -- no --> D{Discounted?}
  E --> E1{Store says}
  E1 -- "no returns" --> F[Final sale: store exception]
  E1 -- "only with a condition" --> U3[Not confirmed: condition]
  D -- yes --> G[Rule for discounted items]
  D -- no --> H[Rule for full price]
  H --> S{Rule re-checked<br/>in the last 30 days?}
  S -- no --> U4[Not confirmed: stale rule]
  S -- yes --> R[Returnable / final sale / unknown, as the rule says]
  G --> R
  F & U & U2 & U3 & U4 & R --> Z[Money at risk = final sale + not confirmed<br/>one flag per reason, one next step each]
```

### Swimlane: who does what

```mermaid
flowchart LR
  subgraph Buyer
    b1[Uploads checkout] --> b2[Checks 'What we read':<br/>store, items, prices, codes,<br/>store exception]
    b2 --> b5[Decides: wait,<br/>change size, or buy]
  end
  subgraph Reader["Reader (Gemini, reads only)"]
    r1[Returns fields:<br/>store, items, prices, codes]
  end
  subgraph Engine["Engine (deterministic, tested)"]
    e1[Match store rule] --> e2[Exceptions, unclassified,<br/>stale check] --> e3[Money at risk + flags]
  end
  subgraph Founder
    f1[Re-reads each store's page<br/>and special conditions] --> f2[Updates rule row:<br/>exceptions, words, date]
    f3[Continuity log:<br/>hosting, upkeep, sales]
  end
  b1 --> r1 --> b2 --> e1
  e3 --> b5
  f2 --> e1
```

## 6. Benchmark line

- **The best existing solution on Earth for this is** Google Merchant Center's return policies: stores declare their own rule and can mark category exceptions and "final sale" items, and Google shows the label next to the product. Department stores already publish the same kind of list in Mexico (Liverpool's page lists lingerie and underwear, swimwear, perfume and evening dresses as no-exchange, no-return).
- **Mine differs or localizes by** reading those exceptions from the store's own Mexican page on the buyer's behalf, counting anything unclear as risk instead of letting the store describe itself, and never taking a store's money for the label.

## 7. The long view (3 years)

If this works, the rule table stops being "one window per store" and becomes what a real return rule is: a window, plus the categories the store excludes, plus the conditions it attaches, each with its source and the date someone read it. That shape is what the Charter's public, correctable registry needs. The load-bearing walls this week: exceptions are **data in the rule row** (not prose in a note), matching is **deterministic and editable by the buyer**, and **age is part of the rule** (an unrenewed rule loses its "returnable" by itself).

## 8. Scope cut (what I am NOT building this week)

- No AI classification of item categories. The reader stays a reader (Charter principle 1); matching is a word list the buyer can override.
- No automatic watching of store pages (Palacio's page fails to load for automated readers; Zara's can be fetched but I'm not building a crawler).
- No new stores in the table. The fix is for the two real stores where it was confirmed.
- No LFPC Art. 56 change in the checker's next step this week (my brief's decision stands, but it is a separate change and the Blueprint's commitment is the false zero).
- No continuity *fix* (paid hosting, a second founder, automation). The Blueprint asks me to **track** it separately; that log is section 12.
- No change to prices, the free check, or what is saved.

## 9. Architecture + stack

| Layer | Choice | This week |
|---|---|---|
| App | Next.js 15 (App Router), TypeScript, Tailwind 4 | Same repo. Changes in `lib/types.ts`, `lib/policies.ts`, `lib/engine.ts`, `components/Checker.tsx`, `lib/content.ts`. |
| Hosting | Netlify (free plan), domain beforeyoupay.xyz | Two production deploys planned. Docs-only commits use `[skip netlify]`. Vercel stays paused until Dec 11. |
| Rule table | `lib/policies.ts` | New `exceptions` field per rule: id, label, the store's words, `returnable` ("no" or "unknown" when the store attaches a condition), and the words that identify an item. Palacio: 5 exceptions + socks (unclear). Zara: underwear, swimwear (hygiene strip), fragrances and cosmetics (sealed). |
| Engine | `lib/engine.ts` · `analyze(ex, rule)` | Still two arguments (the shadow-clause test T5 holds). Per item: buyer's mark → word match → "other" at a store with exceptions → discount → 30-day age. Each item carries the reason. One flag per reason. |
| Checker UI | `components/Checker.tsx` | The item's pill names the reason ("final sale · swimwear"). New per-item "Store exception" select when the store has exceptions. Discount codes can be removed (a misread code was the one field the buyer couldn't fix). |
| Rule desk | `/rules` | Store cards gain one fact line for exceptions, from the same row; the Zara card image is re-rendered from data. |
| Reader | Gemini Flash-Lite | Unchanged. |
| Data | Supabase | Unchanged. No new table, no new personal data. |

**Security floor:** no secrets in the repo (the Gemini key lives only in Netlify's environment); no new data stored; the new select only accepts ids from the rule's own list; item names are matched, never executed or rendered as HTML; the per-item override is client-side state, like every other editable field.

## 10. Test plan

| # | Test | Pass when |
|---|---|---|
| T1 | **Regression: Palacio** (unit, written first, must fail before the fix) | Full-price swimsuit, no code → at risk = its price, reason "exception: swimwear", flag quotes Palacio's words and date. |
| T2 | **Regression: Zara** (unit, written first, must fail before the fix) | Full-price 3-pack of boxers, no code → at risk = its price, reason "exception: underwear". |
| T3 | Condition exceptions | Zara swimsuit → **not confirmed** (only with the hygiene strip), never MX$0, never "final sale". |
| T4 | Unclassified | Palacio item typed "other" that matches nothing → not confirmed. Same item at a store without exceptions → unchanged. |
| T5 | Buyer override | Marking a jacket as "swimwear" makes it final sale; "None of these" on a matched item returns it to the normal rule. |
| T6 | Stale rule | A rule checked 31 days before the check → full-price "returnable" becomes not confirmed with a stale flag; 30 days → unchanged. |
| T7 | No false positives | "Thermal Puffer Jacket" and "Linen shirt" are not matched; Cumbre demo still MX$6,565; all 38 existing tests pass. |
| T8 | Words the product never says | No new flag text matches `BANNED`; every flag has exactly one next step. |
| T9 | Rule desk single source | Store cards show the exceptions line from the row; Zara card date equals the row's date. |
| T10 | Code removal (UI) | Removing a misread code recalculates; a full-price item becomes "full price". |
| T11 | **Live re-run in both stores** (the Blueprint's check) | On beforeyoupay.xyz after deploy: fictional sample → store "El Palacio de Hierro", item renamed to a swimsuit at full price, code removed → at risk shows its price; same with "Zara" and boxers. Screenshot evidence. |
| T12 | Persona | Diego buys swim trunks at Palacio: does he see that he'd keep them, and where? Worst confusion fixed and re-run. |
| T13 | Build | `tsc`, ESLint, the production build and the phone layout (390 px) pass. |

**Added Nov 29, when the Week 16 ship instructions arrived (before any of these fixes were written):**

| # | Test | Pass when |
|---|---|---|
| C1 | **Core task in a fresh browser** (signed out, no history, phone width) | The fictional sample answers in one screen: amount at risk, which items, one next step. No account asked. |
| C2 | **Safe failure, synthetic data, my own app:** a price the reader can't see, or letters typed in the price field | The result never reads as a clean MX$0; it says a price is missing, which item, and asks for it. Letters are not a price. |
| C3 | **Realistic constraint:** Persona 1 (Rocío) reads with big font. Text at 150% and 200% on a 390/320 px phone (WCAG 1.4.4, 1.4.10), plus axe-core and keyboard | No page scrolls sideways; nothing is cut off; 0 axe violations; the exception picker is labelled, reachable by Tab and changeable by keyboard. |
| T14 | **Test the process I built** (Week 15 content process) | Given an unsupported store claim, the checking step blocks it before anything is rendered or published. |

## 11. Results (Nov 29)

**Red → green.** The regression tests were committed failing first (`282dbc3`, 9 of 10 red), then the fix made them pass. **58 tests** pass now (38 from earlier weeks + 20 for this week: 12 for the false zero, 4 for the content process, 4 for check 2); `tsc`, ESLint and the production build are clean.

| # | Result |
|---|---|
| T1 | **Pass.** Palacio, full-price swimsuit MX$1,290 → **MX$1,290 at risk**, reason `exception: swimwear`; the first flag quotes *"Artículos sin cambios ni devoluciones: Trajes de baño"* with "read Nov 24, 2026". |
| T1b | **Pass, and a second bug found while fixing.** When the screenshot showed its own return wording ("Tienes 30 días para devoluciones"), `resolveRule()` rebuilt the rule from that text and **dropped the exceptions**, so the zero came back by another path. Text-built rules now keep the store's exceptions and the date they were read. |
| T2 | **Pass.** Zara, full-price 3-pack of boxers MX$599 → **MX$599 at risk**, reason `exception: underwear`. |
| T3 | **Pass.** Zara bikini top → not confirmed (only with the hygiene strip), never final sale, never zero. |
| T4 | **Pass.** "Set Tropical" typed *other* at Palacio → not confirmed; the same item at the fictional store with no exceptions → unchanged. |
| T5 | **Pass.** The buyer can mark a shirt as swimwear (final sale) or say "None of these"; an id that isn't in the store's list is ignored. |
| T6 | **Pass.** 30 days after the read date: unchanged. 31 days: full-price "returnable" → not confirmed with a stale-rule flag. Fictional demo rules don't age. |
| T7 | **Pass.** Jackets and a linen shirt aren't matched; the Cumbre demo still says MX$6,565; Spanish/English names, accents and plurals match (8 cases). |
| T8 | **Pass.** No new flag uses a banned word; every flag ends in one next step. |
| T9 | **Pass.** Both stores' exceptions carry the store's words; the rule-desk cards show the same exceptions line as the row; the Zara card image was re-rendered from data (now with its source and "checked Nov 29, 2026"). |
| T10 | **Pass.** Removing a misread code recalculates (end-to-end, local production build). |
| T11 | **Pass, live, both stores** (deploy 1, `d85270c`). On beforeyoupay.xyz: fictional sample → store "El Palacio de Hierro", first item renamed "Traje de baño completo", both items at full price, code removed → **MX$3,817 at risk**, *"El Palacio de Hierro takes no returns on swimwear"* ([result](w16/t11_live_palacio_result.png), [rule card](w16/t11_live_palacio_rule.png), [item](w16/t11_live_palacio_item.png)). Store changed to "Zara", item to "Pack 3 bóxers algodón" → **MX$3,817 at risk**, *"Zara México takes no returns on underwear"* ([result](w16/t11_live_zara_result.png), [rule card](w16/t11_live_zara_rule.png)). Before the fix, the same full-price items gave MX$0 (reproduced on the deployed engine, section 1). |
| T12 | **Two persona tests, both found a serious confusion, both fixed.** (1) Synthetic Diego read "Confirmed final sale" as the discounted shirt and planned to keep the full-price swim trunks' tags on; the headline rows now name each item and its reason (deploy 2, `36f540e`). (2) **In a fresh chat**, synthetic Rocío (big text) read "Confirmed final sale … MX$0 +" next to her swimsuit as "I lose nothing"; an unread price now never prints as MX$0, the "+" is explained, and the price box sits under the amount (deploy 7, `e066302`). A second fresh chat re-ran it: that confusion is gone; what's left is a partial headline read as the whole answer (next fix, held by the hosting budget). Details: [`PERSONA_W16.md`](PERSONA_W16.md). |
| T13 | **Pass.** No horizontal scroll at 390 px; no page errors; 13 of 13 end-to-end checks. |
| T14 | **Failed first, then fixed.** See 11c. |

### 11b. The three checks: expected vs actual

| Check | Expected | Actual | Result |
|---|---|---|---|
| **C1 · Core task, fresh browser** (cloud browser, signed out, no history, 500 px wide; Nov 29, live) | Sample answers in one screen, no account | **MX$6,565 at risk**, both jackets named with "discounted: final sale", one next step, "Simulated" label on top. No sign-in asked. ([screen](w16/check1_live_fresh_sample.png)) | **Pass** |
| **C2 · Safe failure** (synthetic cart on the live site: sample → store "El Palacio de Hierro", "Traje de baño completo" at full price, code removed = MX$3,817; then the swimsuit's price field cleared, as if the reader couldn't see it, or typed as "abc") | Never a clean MX$0; say a price is missing, which item, and ask for it | **Before (deploy 3):** cleared price → big green **MX$0**, the swimsuit listed under "Confirmed final sale MX$0", no flag ([screen](w16/check2_live_before_empty.png)). "abc" became **0**, and the next step told her to "add a screenshot of the rest of your cart", which was wrong ([screen](w16/check2_live_before_letters.png)). "1.290,00" was read as **MX$1.29**. The reader's own `paidPrice: null` takes the same path, so a real screenshot can trigger it. **A third door to the false zero.** | **Fail → fixed** |
| C2 rerun (deploys 4 and 5, live) | same | Headline **MX$0 +** in amber, "Plus 1 item with no price, not counted yet", the row says "no price yet", first warning **No price for "Traje de baño completo"** with the next step "type the price you'll pay"; letters leave the field empty; "1.290,00" → **MX$1,290**. Deploy 4's rerun still found one warning title saying "MX$0:"; deploy 5 made every amount that leaves out an unpriced item read "MX$0 +". ([card](w16/check2_live_after_empty.png), [warnings](w16/check2_live_after_flags.png)) | **Pass** |
| **C3 · Big text** (Rocío; text 150% at 390 px and 200% at 320 px; /product, /rules, /about) | No sideways scroll, nothing cut off | **Before:** every page **539 px wide at 150%** and **718 px at 200%** on a 390/320 px phone: the header and footer links couldn't wrap, the headline rows were a fixed two-column grid, rule-desk cards had unbreakable words, and the sticky header covered half the screen ([log](w16/check3_bigtext_before.txt)). | **Fail → fixed** |
| C3 rerun (deploy 6, live) | same | All three pages **390 px wide at 100/150/200%**, checked on the live site in a real browser (the desktop app's built-in browser on my Mac) ([log](w16/check3_live_deploy6.txt), [local log](w16/check3_bigtext_after.txt), [150% and 200%](w16/check3_bigtext_after.png)). At normal size the screen is pixel-identical except the header no longer sticks on phones. The /about table scrolls inside its own box, which WCAG allows for data tables. | **Pass** |
| C3 · axe-core + keyboard (390 px) | 0 violations, picker usable by keyboard | **Before:** 2 serious violation types (`definition-list`, `dlitem`), introduced by my own persona fix to the headline rows ([before](w16/a11y_before.txt)). **After** `2690e84`: 0 on /product (before upload and with the result and "What we read" open), /rules and /about; picker labelled, reached by Tab, typing "None" changes it (headline MX$1,032) ([after](w16/a11y_after.txt)). | **Fail → fixed** |

**The most consequential failure** stays the Blueprint's false MX$0, fixed and re-run live in both stores (T11). Check 2 found a third door to the same zero (a missing price), so it got the same treatment: red tests first (`fe7730b`), fix (`d457700`, deploy 4), live rerun, a leftover found and fixed (`de798d9`, deploy 5), rerun.

### 11c. Testing the process I built (Week 15 content process)

The Week 15 process publishes rule-desk cards and messages from data, and a content check (`lintPiece`) runs before anything is rendered. I gave it unsupported claims, **only inside a test file** (`tests/process.test.ts`); nothing was rendered or published.

| # | Draft given to the process | Expected | Actual before (`5231e39`) | After (`8e4a772`) |
|---|---|---|---|---|
| P1 | Zara card: "Discounted items: Returnable for 30 days, like everything else" (Zara's page doesn't say) | Blocked | **Passed the check** | Blocked: *unsupported claim* |
| P2 | Same claim inside a message's text: "Zara México takes back sale items within 30 days" | Blocked | **Passed** | Blocked |
| P3 | "Zara México gives you 60 days" (the row says 30) | Blocked | **Passed** | Blocked |
| P4 | A supported sentence, and the six real pieces | Pass | Pass | Pass |

**Why it failed:** the Week 15 check only looked at banned words, length and dates. It never compared what a piece *says about a store* with that store's row. **The correction:** `checkClaims` reads any sentence that names a store and makes a return claim (discounted items, number of days) and checks it against the row; a mismatch blocks the piece. Same test rerun: 4 of 4 pass, and the real pieces still pass.

### 11d. Shadow clause (final)

**What harm could this product cause at scale?** At scale, Before You Pay sits at the moment of payment for many buyers at once. Three harms are possible: (1) **a false "safe" repeated across thousands of carts**: one wrong rule row or one missing exception, like this week's, would steer many people into purchases they can't undo, and they'd trust it more because it looks precise; (2) **a quiet tilt toward stores**: if a store paid for placement, "low risk" labels would drift toward whoever pays; (3) **data**: carts reveal sizes, bodies, budgets and spending habits.

**What in the design prevents it:**
- **Doubt counts as risk, never as zero.** An excluded category, an item we can't classify, a rule nobody re-read in 30 days, or a price we couldn't read all show as at risk, not confirmed, or "MX$0 +", never as a clean zero. Each has a regression test that failed before its fix.
- **The AI only reads.** Gemini returns fields; deterministic, tested code decides the number. Every field is editable by the buyer.
- **The store's own words, with the date they were read,** on every warning and card, from one row. The content process now blocks claims the row doesn't support (11c).
- **No store pays, ever.** The buyer pays (MX$15 a check); no affiliate links; paying never changes the answer (stated on the checker, the pricing page and the deck).
- **Data:** the screenshot is never stored; saving is opt-in and behind sign-in; Supabase Row Level Security means each user reads only their own rows; anonymous tables are insert-only; the Gemini key lives only in Netlify's server environment.
- **If I stop:** the 30-day rule makes the product degrade toward "not confirmed", never toward "safe" (section 12).

### 11e. Defense deck

Five slides on **beforeyoupay.xyz/about** (need → product → users → price → next step), live since deploy 3 (`7443ffa`). The users slide says what the evidence is and isn't: attention, not demand yet.

### 11f. Security pass (unchanged floor, re-checked Nov 29)

No secrets in the repo (the Gemini key is only in Netlify's environment); `.env*` is ignored. No new table and no new personal data this week. Inputs: prices are parsed to numbers or "no price" (check 2), item names are matched as text and rendered as text (a store name typed as markup shows as plain text), quantities are clamped to 1–50, and everything saved still passes `toRow()` limits plus the database's CHECK constraints. RLS unchanged: users see only their own saved checks; anonymous tables are insert-only.

**Commits this week:** `cbdb358` packet · `282dbc3` red tests · `e3d564c` engine fix · `478b86d` checker UI · `d85270c` rule desk (**deploy 1**) · `36f540e` persona fix (**deploy 2**) · `e841476` docs · `5231e39` red process test · `8e4a772` process fix · `2690e84` accessibility fix · `7443ffa` defense deck (**deploy 3**) · `fe7730b` red check-2 tests · `d457700` missing-price fix (**deploy 4**) · `de798d9` leftover from the rerun (**deploy 5**) · `3f80784` big-text fix (**deploy 6**) · `e066302` fresh-chat persona fix (**deploy 7**) · docs. Seven production deploys, each one shipped a fix that was re-run live. No eighth: the free Netlify plan is near its monthly limit (section 12).

**Known limits, written down:**
- Word matching misses names it doesn't know ("Set Palmeras" read as *apparel* is matched to nothing and follows the normal rule). The buyer can mark it; an item read as *other* already counts as not confirmed. A real buyer's names will tell me which words are missing.
- Pasting a store's whole exceptions sentence ("No se aceptan devoluciones en trajes de baño…") is still read by the old keyword reader as "no returns at all", which over-reports risk. Less harmful than a zero; left for later.
- Zara's underwear exception has a carve-out (Kids' tops, bodysuits and vests in their packaging). The engine counts all underwear as final sale, which can over-report for kids' items.
- A price typed as "0" is taken as a real zero (a gift item). Only an empty field or letters count as "no price".
- On phones the header no longer sticks to the top (at big text it covered the result). The links are one scroll up.

## 12. Continuity, tracked separately

Kept in its own log, [`w16/CONTINUITY.md`](w16/CONTINUITY.md), as the Blueprint asks. In short:

- **Hosting:** Netlify free plan (Vercel paused until Dec 11); domain bought with auto-renew **off**; Supabase free projects pause after a week of low activity. Each one has a stop condition and a visible effect written down.
- **Rules:** Zara read Nov 29, Palacio Nov 24 (its page refuses automated reads). The new 30-day rule means that if nobody reads them again, the checker degrades to "not confirmed" on Dec 25 (Palacio) and Dec 30 (Zara). It degrades toward risk, never toward zero.
- **Sales vs upkeep:** 1 pack sold in total against an estimated ~2 a month just to keep three rules read. Still uncertain, as the Blueprint says; what would change it is 2+ paid packs in December, or a pause during the December sales.
- **Hosting became the binding constraint on Nov 29:** 17 production deploys since the move to Netlify ≈ 255 of 300 free credits. Deploys are on hold until the balance is read from the dashboard; the next persona fix waits. Hardening a product costs deploys, and on a free plan the deploys are the budget.
