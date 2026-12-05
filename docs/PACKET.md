# PACKET — Before You Pay (Week 17 · Demo Day)

**Founder:** Karom Asael González Martínez · Team 6 · User this week
**Venture:** Before You Pay, live at **beforeyoupay.xyz** · repo **github.com/KaromBuilds/before-you-pay** · host: Netlify, free plan
**This week's rule:** one integrated venture, no new venture and no new feature. This packet organizes what was already built and tested, adds the two pages that make it easy to find (Docs and Dashboard), and reports the evidence honestly. Earlier packets: [`w12/`](w12/PACKET.md), [`w13/`](w13/PACKET.md), [`w14/`](w14/PACKET.md), [`w15/`](w15/PACKET.md), [`w16/`](w16/PACKET.md).

---

## 1. What it is, in one breath

Before you pay for clothes online, you upload the checkout screenshot you already have. An AI model reads only what is visible; tested code, not the AI, applies the store's own return rule (source and date shown) and tells you the **pesos you'd lose if the size fails**, plus one next step. Anything unclear counts as risk, never as MX$0. No store ever pays.

## 2. The integrated venture: where each function lives

| Function | Where | Since |
|---|---|---|
| Home | `/` | W12 |
| Product (the check) | `/product` | W10, rebuilt W12 |
| Demo (fictional cart, labeled SIMULATED) | `/product?sample=1` · "Demo" in the footer | W12 |
| Pricing · simulator | `/pricing` · `/simulator` | W14 |
| About: defense deck, 10:1 memo, shadow clause | `/about#deck` · `/about#ten-to-one` · `/about#shadow` | W16 · W14 · **W17 on the page** (written W16) |
| Distribution: the rule desk | `/rules` (WhatsApp one-to-one, permission first) | W15 |
| Docs: build log, prompt library, V2 roadmap, security | `/docs` | **W17** |
| Dashboard: activity, honestly recorded | `/dashboard` | **W17** |
| Saved history (private, sign-in) | `/history` | W12 |

Dashboard and Docs are linked from the header (desktop) and the footer (every screen). Both are built only from files that already existed: `lib/evidence.ts` (pricing ledger), the Week 13 and Week 15 logs, the rule table and `docs/DECISIONS.md`. Nothing on them is typed in by hand twice: test W17-2 fails if the dashboard and the pricing ledger disagree.

## 3. One actual user journey, one decision, the next test

**The journey (Week 13, session 2, a real buyer of 24 on the Zara app, Nov 5):** she uploaded one screenshot of a real cart. The app read three items, **MX$4,997 at risk**, while her screen said **MX$9,492**; the store came back unknown because the Zara app never prints its name. She reported getting stuck "nowhere" and said she would use it "to know about returns and confirmed final sale." What she did and what she said came apart. That session produced the multi-screenshot reader and the "not read yet" warning. In the walkthrough the same journey runs on the **fictional sample** (two discounted jackets, a welcome code, "only 3 left"), labeled SIMULATED.

**The decision I defended (Week 16):** *unknown always counts as risk.* The app could print "MX$0 at risk" for an excluded item, an unclassified item, a stale rule or an unread price. I kept the "at risk" number instead of softening it, and an unread price now shows as "MX$3,817 +" with the item named, never as a clean zero. Each door to the false zero has a regression test that failed before its fix.

**The next test:** ten real clothing checkouts, counting what people do apart from what they say, and asking each buyer what the app told them. **I was wrong about the need if** six or more already show the discounted item's return rule on the payment screen, or six or more buyers tell me the correct rule before the app shows it.

## 4. Real users, reported honestly

| Stage | What | Count | When |
|---|---|---|---|
| Outreach | Pricing conversations (WhatsApp, all known contacts) | 6 | Nov 10–16 |
| Outreach | Week 15 batch: asked → said yes → opened both pieces | 4 → 2 → 2 (1 nudged) | Nov 22 |
| Outreach | Checks, store requests or shares from the batch | 0 | Nov 22 |
| Observed use | Ran the checker on their own real cart (event log) | 2 | Nov 5 |
| Observed use | Decisions recorded on a real cart | 1 ("I'll wait") | Nov 5 |
| Repeat use | Came back for a second check | 0 documented | — |
| Willingness to pay | Paid · said yes, no money · asked on site · said no | 1 (MX$60) · 4 · 0 · 1 | Nov 10–16 |

**Distinct real external people: 6 to 8.** The logs record roles, not names (Team Condition: roles, never names), so the two Week 13 users may or may not be among the six pricing contacts. **Target: 10. Below target.** Every pricing and WhatsApp contact knew me, so politeness is a real risk. Not counted: my own clicks and willingness to pay, the synthetic persona tests, praise, and fictional sample checks. **Limitation:** two observed users can't show whether seeing the number changes the decision. **Next move:** the ten-checkout test above, starting before the December sales.

## 5. Show what transfers: the rule desk for a different audience

I ran my Week 15 creative process (rule row → card → content check → one next step) for a **different audience: someone who received clothes as a gift in the wrong size**, after the purchase, not before it. Script and output: [`w17/transfer_check.ts`](w17/transfer_check.ts). Not published on the site.

> *"Got clothes from Zara as a gift and the size is wrong? Zara México's page gives 30 days from the shipping date. If it was bought on sale, the page doesn't say, so count it as risk. Ask the person who gave it for the order number this week."*

- **What I could reuse:** the Zara rule row (read Nov 29), the card's facts built from that row, the exceptions line, and the content check (pressure words, promises, ALL-CAPS, source within 30 days, and every store claim compared with the row). The piece passes with **0 problems**.
- **What I changed:** the moment (after the purchase), the reader (she didn't pay and may not know the price, so **no price appears**), the "how to return" line (removed: she has no account), and one new fact: *the 30 days count from the day it shipped, not from the day you opened it.*
- **What still needed my judgment:** whether a gift receiver can return without the buyer's order. Zara's page doesn't say, so the piece claims nothing and the next step is to ask the giver for the order number. And the timing: a gift shipped in early December can have about a week left by Christmas. A careless draft ("Zara takes back gifts and sale items for 60 days, so you can return it!") is caught three ways by the same check: the exclamation mark, the promise, and 60 days against the row's 30.

## 6. V2 roadmap: three next builds, each from a real pain

| Build | The pain (real person) | Evidence |
|---|---|---|
| Rules for the stores buyers actually name | The Week 13 Amazon buyer got "everything at risk": Amazon isn't in the table. "I'd use it if it gave me more information." | `w13/USERS_W13.md` |
| A check inside WhatsApp | A Week 15 contact's data plan only covered WhatsApp and social apps; opening a link cost him a favor. | `w15/OUTREACH_W15.md` |
| A headline that says "so far," never a promise | One buyer read the rule desk as a promise ("with this I won't keep losing money"); the Week 13 Zara buyer didn't notice half her cart was missing. | `w15/OUTREACH_W15.md` · `w13/USERS_W13.md` |

A roadmap, not a requirement: none of these is built. They are on `/docs#roadmap` with the same text (`lib/roadmap.ts`, test W17-4).

## 7. Blueprint and shadow conditions

No new Blueprint this week (Team Bending: one Demo Circle). The conditions that bind the venture still hold and are visible on the site:

- **Team 8 (W12) shadow clause, final version on `/about#shadow`:** no store pays, the AI only reads, the store's own words with dates, doubt never shows as zero, minimum data.
- **Team 5 (W14–15):** stated interest, requests and payments counted in separate columns; roles, never names; praise never counted as demand. The dashboard keeps all of these apart.
- **Team 6 (W16):** "Fix the confirmed false-zero result and track continuity separately." Fixed in W16; continuity log in [`w16/CONTINUITY.md`](w16/CONTINUITY.md).
- **Demo Day (Dec 4) challenges to my venture and my response:** *Ana María (Operator):* what if a free service stops or a store changes its rule? → the site runs on free tiers and already moved hosts once; a rule not re-read in 30 days stops saying "returnable" on its own. *Yonathan (Technologist):* can overlapping screenshots duplicate lines? → the merge counts an overlapping line once and a merge bug ("M" vs "Talla M") was found and fixed live in W13, but it is tested on few carts, so it joins the ten-checkout test. *Fatima (Adversary):* can buyers read the number as a guarantee? → yes, one already did; that is roadmap build 3 and the comprehension question in the next test.

## 8. Test plan and results (Dec 5)

| # | Test | Expected | Actual |
|---|---|---|---|
| W17-1 | Every function is linked from the navigation | Links to product, demo, rules, pricing, simulator, about, dashboard, docs, privacy | **Failed on the Week 16 layout** (no demo, dashboard or docs link), passes after the nav change |
| W17-1b | About holds deck, 10:1 memo and shadow clause | `#deck`, `#ten-to-one`, `#shadow` | Pass |
| W17-2 | Dashboard money = pricing ledger | Paid 1 (MX$60), said yes 4, said no 1 | Pass |
| W17-3 | Reach is a range; nothing simulated is counted | 6–8, below 10; no persona or fictional row | Pass |
| W17-4 | Each roadmap build names a pain and an existing evidence file | 3 builds, files exist | Pass |
| W17-5 | The prompt library shows the exact prompt the reader sends | Route imports `READER_PROMPT`, keeps no copy | Pass |
| W17-6 | New pages never use the banned promise words | No "safe," "will fit," "guaranteed," "risk-free," "no risk" | Pass |
| Suite | All earlier tests (W12–W16) | Still pass | **65 / 65 pass** |
| Layout | Dashboard and Docs at 390 px and 1280 px (production build) | No sideways scroll | 390 / 1280: scroll width = viewport |
| Live | Same pages on beforeyoupay.xyz after the deploy | Dashboard numbers, Docs sections, About deck + memo + shadow clause, footer links | **Pass** (Dec 5, read from the live domain) |

## 9. Security floor (re-checked Dec 5)

No secrets in the repo: the Gemini key lives only in Netlify's environment; the Supabase key in the page is the publishable one and can do only what row-level security allows. RLS is on every table (saved checks and pack requests: own rows only; anonymous logs: insert-only). Saved fields pass `toRow()` limits and the database's CHECK constraints; uploads are checked for type and size before the reader. The demo uses a fictional, labeled cart. **This week adds no table, no form and no personal data:** Dashboard and Docs are static pages built from files in the repo.

## 10. Deploy and continuity

One production deploy for the whole week: commit `c68a137`, pushed Dec 5 after reading the balance in Netlify's dashboard (**79 credits available**, billing period Nov 13 – Dec 12; a deploy costs 15, so about 64 remain). Live on beforeyoupay.xyz the same afternoon: `/dashboard` shows 6–8 · 2 · 1 · 0, `/docs` shows the build log, prompt library, the three roadmap builds and the security floor, and `/about` shows the deck, the 10:1 memo and the shadow clause. Docs-only commits use `[skip netlify]`.

Continuity, unchanged from [`w16/CONTINUITY.md`](w16/CONTINUITY.md): Palacio's rule must be re-read by hand by Dec 24 (it stops counting as returnable on Dec 25 if nobody does); Zara by Dec 29; the domain's auto-renew is off; Vercel's pause on the old account ends Dec 11, but the domain now lives on Netlify.

## 11. Evidence index (for review)

| Evidence | File |
|---|---|
| Charter, personas | [`CHARTER.md`](CHARTER.md) · [`PERSONAS.md`](PERSONAS.md) |
| Decisions log (every week, with commits) | [`DECISIONS.md`](DECISIONS.md) |
| Real users (W13) | [`w13/USERS_W13.md`](w13/USERS_W13.md) |
| Pricing ledger (W14) | [`w14/PRICING_W14.md`](w14/PRICING_W14.md) · `lib/evidence.ts` |
| Distribution log (W15) | [`w15/OUTREACH_W15.md`](w15/OUTREACH_W15.md) |
| Hardening, checks, shadow clause (W16) | [`w16/PACKET.md`](w16/PACKET.md) · [`w16/CONTINUITY.md`](w16/CONTINUITY.md) |
| Persona tests W13–W16 (synthetic, labeled) | `w13/PERSONA_W13.md` · `w14/PERSONA_W14.md` · `w15/PERSONA_W15.md` · `PERSONA_W16.md` |
| Build conversations | BUILDCHAT PDFs, one per week, submitted with each week |
