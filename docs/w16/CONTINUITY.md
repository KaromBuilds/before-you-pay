# CONTINUITY LOG — Before You Pay

*Tracked separately from the product fix, as the Team 6 Week 16 Blueprint asks: "Fix the confirmed false-zero result and track continuity separately." Evidence that could change priorities: "paid sales and hosting performance that clarify What Before You Pay's sustainability." Opened Nov 29, 2026. Update it whenever one of these lines changes.*

## 1. What keeps the site up

| Piece | Plan | Status on Nov 29 | What stops it | What the buyer sees if it stops |
|---|---|---|---|---|
| Hosting | Netlify, free plan (300 credits a month; a production deploy costs 15) | Live on beforeyoupay.xyz. Deploys this week: `d85270c`, `36f540e`, `7443ffa`, `d457700`, `de798d9`, `3f80784`, `e066302` (7) | Credits run out, or a plan change | Netlify's "site not available" page: no check at all |
| Old hosting | Vercel, team `karombuilds` | **Paused Nov 11 to Dec 11** (another project on the same account used the quota). Not serving the domain | — | Already happened once, in Buen Fin week; the move to Netlify is why the site is up |
| Domain | beforeyoupay.xyz, bought on Vercel, **auto-renew off** | Registered Nov 2026 | Expires after one year if nobody renews it | The domain stops resolving; links sent on WhatsApp die |
| Database | Supabase, free plan (project "semestre") | Active | Free projects are paused after a week with too little database activity; Supabase emails a warning about a week before | Checking still works (the engine runs in the browser), but saved history, pack codes, the anonymous log and store requests fail with "That didn't go through" |
| Reader | Gemini Flash-Lite, free tier key in Netlify's environment | Working | Quota or a model retirement (a model 404 already broke First Ledger in Week 9) | "The reader is busy…" (Week 15 fix); the fictional sample still works |

**Credits I can't see from here:** Netlify's usage page needs the founder's sign-in. Deploys are counted from the git log (docs-only commits use `[skip netlify]`); the credit balance should be read from the Netlify dashboard and written here.

**Nov 29, evening: the hosting budget became the binding constraint.** Counting from the move to Netlify (Nov 13): 6 deploys that day, 1 on Nov 14, 3 in Week 15 and 7 in Week 16 = **17 production deploys ≈ 255 of 300 credits** if the cycle started Nov 13, before any traffic cost. One more deploy could push the site into Netlify's "site not available" page during grading week. **Decision: no more production deploys until the balance is read from the dashboard or the cycle resets.** The next product fix found by the persona re-run (the headline should say "so far" when a price is missing) is written down in the decisions log, not shipped. This is the "hosting performance" evidence the Blueprint said could change priorities: the next fix is known, and the venture can't afford to ship it this week on the free plan.

## 2. Who keeps the rules true

| Store | Read on | What changed | Next read due | If nobody reads it |
|---|---|---|---|---|
| Zara México | Nov 1, Nov 22, Nov 24, **Nov 29** | Nothing in the window or fee. The special conditions (underwear, swimwear, fragrances, packs) were new to the table on Nov 24 | by Dec 29 | From **Dec 30**, the checker stops counting full-price Zara items as returnable (30-day rule, Week 16) |
| El Palacio de Hierro | Nov 5, **Nov 24** (word for word the same) | Nov 29: an automated read was refused by the site; a person has to open it | by Dec 24 | From **Dec 25**, same: "rule hasn't been re-checked" and the money counts as not confirmed |
| The North Face México | Oct 15 (no text rendered) | Still unverified | — | Already "not confirmed" |

The 30-day rule is the only part of continuity that is **in code**: if the founder stops, the product degrades toward "at risk, not confirmed" instead of keeping an old "returnable" on screen. It never degrades toward MX$0.

## 3. Sales against upkeep

| | Number | Basis |
|---|---|---|
| Packs sold | **1** (MX$60, Nov 16, a classmate, bank transfer) | Week 14 ledger |
| Said yes without paying | 3 | Week 14 offers |
| Upkeep, rules read monthly | ~MX$70 a month, about **2 packs** | 3 stores × 10 min, at MX$140 an hour (Week 1 Manifesto). Estimate |
| Upkeep, rules read every two weeks | ~MX$141 a month, about **4 packs** | Same basis. Estimate |
| Hosting, domain, database, reader | MX$0 today | All free tiers; each one has a stop condition above |

**Reading:** sales don't cover even the cheapest upkeep yet (1 pack in total against ~2 a month). Both figures are estimates; the Blueprint is right that sustainability is still uncertain. What would change the priority: 2 or more paid packs in December, or a hosting pause during the December sales.

## 4. Events

| Date | Event |
|---|---|
| Nov 11 | Vercel pauses the account until Dec 11; the site moves to Netlify. |
| Nov 16 | First paid pack (MX$60). |
| Nov 22 | Week 15: two production deploys; rule desk live. |
| Nov 24 | Zara and Palacio read by hand: no change across Buen Fin. Zara's special conditions read for the first time. |
| Nov 29 | Week 16: false MX$0 fixed, two production deploys. Zara re-read; Palacio's page refused an automated read. |
