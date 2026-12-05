# DECISIONS — Before You Pay (venture, Weeks 12–17)

## Session 1 (2026-11-01) — Week 12, charter before code
- Venture picked in my Week 12 Verdict: Before You Pay (Week 10, Regret). My first pick, Week 9, collided with Rafael's Lupa under the Uniqueness Rule; I moved instead of contesting it.
- **Rebuilt in the same repo.** The Week 10 ship is preserved as git tag `w10-ship` and its docs in `docs/w10/`. Reusing the repo keeps the Vercel project and the existing secret Gemini key, so I don't have to re-paste the key anywhere.
- **Scope cut vs. Week 10:** fit memory, reference garment and wrist measurement are removed. The Verdict cut fit prediction, and the Charter's core concepts don't include fit. The core is now money at risk + return rule + pressure flags + decision → saved.
- **Reused on purpose:** the Week 10 screenshot reader (`/api/extract`) and the policy-text keyword reader, both tested in production in Week 10. The engine is rewritten around the Charter's nouns, and every flag carries a next step (Team 8 Condition 5).
- **Data layer:** Supabase `byp_checks` with RLS. The screenshot image is never stored (Charter principle 4).
- Charter, Personas and Packet were written and committed before any app code.

## Session 1, deploy 1 (2026-11-01)
- Pushed to `main`; Vercel auto-deployed (deploy 1, Ready). The Week 10 ship is preserved as branch `w10-ship` (the proxy refused the tag push).
- **Bug found live (T14):** the fictional sample screenshot sent to `/api/extract` on the live URL hung for 60 s and returned `FUNCTION_INVOCATION_TIMEOUT` (504). One slow model call ate the entire function budget, so the fallback never ran. **Fix:** Flash-Lite goes first (reading a checkout doesn't need a reasoning model), and each model gets its own time budget (22 s, then 30 s) with an abort signal, so a slow model fails fast and the next one still runs inside the 60 s limit.
- **Bug found in the mechanical pass (T6):** the fictional sample showed *'"Hooded Thermal Puffer Jacket" appears twice'*, but the cart has two *different* jackets. The similarity check was right; the wording was false, which breaks Charter principle 2 (no false statements). **Fix:** identical names say "appears twice"; similar names are listed as a pair ("…are very similar"). A regression test was added (12/12 pass).
- **Bug found in the unit tests:** the Week 10 policy reader took "Los artículos en promoción no aceptan devoluciones" to mean the store accepts no returns at all, so it marked full-price items final sale too. **Fix:** a no-returns sentence only applies store-wide when it doesn't mention discounts.
- Re-test of the reader after the timeout fix: the fictional sample was read in 2.3 s, with all fields, the fine-print "final sale" and the pressure cue.

## Persona test (Layer 1) — Rocío Hernández, 51 (docs/PERSONAS.md)
- I walked Rocío through 7 phone screens (390 px), narrating as her: reads slowly, distrusts apps, quits silently when lost or when she thinks she needs an account.
- **Worst confusion (fixed):** the decision buttons ("I'll wait…") sat *below* the full editable form: two item cards with eight fields each, all labeled "simulated." Rocío reads the number, scrolls into a form that looks like work, decides "this asks me to fill things in" and quits before she reaches her choice. **Fix:** new order is answer → flags → **Your call** → return rule → "What we read" (collapsed, opens on its own only when a size or price is missing). The decision now starts 1.8 screens below the top of the result.
- **Second confusion (fixed):** a large "Sign in with Google" button in the header on the check page made her think she needed an account first. **Fix:** the header button now just says "Sign in," and a green line under the title says "No account needed to check."
- **Third confusion (fixed):** she didn't know what a "checkout screenshot" was or how to take one. **Fix:** the upload box now says "The screen with your cart and the total" and shows the screenshot buttons for iPhone and Android.
- Also fixed: the "final sale" pill broke over two lines; the word "simulated" appeared on every field (it's now shown once, in the banner).
- Logged, not fixed: the UI is in English (a course requirement) while Rocío reads Spanish. This is the first thing to test with real users in Week 13.

## Session 1, domain + data layer (2026-11-01)
- **Real domain live:** `beforeyoupay.xyz`, bought on Vercel (auto-renew off) and attached to Production. Valid Configuration; https://beforeyoupay.xyz/product serves the latest deploy.
- Supabase (`semestre` project): `byp_checks` created with RLS; redirect URLs added for the domain and the vercel.app URL.
- Google sign-in: a dedicated Google Cloud project, "Before You Pay," so the consent screen shows the venture's name. It has a web OAuth client with the Supabase callback, branding links (home / privacy / about), authorized domain beforeyoupay.xyz, and is published to production. The client ID and the provider toggle are set in Supabase.
- **Client secret:** the founder pasted the OAuth client secret into Supabase → Google himself. Verified: provider on, client ID and a `GOCSPX-` secret stored.
- **Supabase URL + publishable key in code (`lib/supabase.ts`) instead of Vercel env vars.** Both are public by design: they ship to every browser in the page's JavaScript either way, and RLS is what protects the rows. The secret / service_role key is never in the repo, the app or Vercel. The only real secret, `GEMINI_API_KEY`, stays in Vercel env (security floor #1). The Site URL in Supabase was left untouched because other apps share this project.

## Session 1, end-to-end test on the real domain (2026-11-01)
- **T11:** on https://beforeyoupay.xyz/product?sample=1, choosing "I'll wait" without signing in shows "Sign in with Google to save"; nothing is written.
- **T12:** Sign in with Google (consent screen "Before You Pay") → the check restored after the redirect → "Save to my history" → "Saved." → /history shows *Cumbre Outdoor (fictional) · MX$6,565 at risk · Waited*, and the North Star reads **MX$6,565 pesos kept**.
- **T13 (RLS):** with only the public key and no session, `GET /rest/v1/byp_checks` returns `[]` (the saved row is invisible), and an anonymous `POST` is rejected with `401 / 42501 new row violates row-level security policy`.

## Tomorrow's first move
- Record the demo on beforeyoupay.xyz, then start Week 13: five real users, beginning with Spanish-speaking buyers like Rocío (the English UI is the first risk to test).


## Week 13 · Session 1 (2026-11-05) — Technologist test, mechanical fix, event log
- **Real-checkout test (Brain Bending, Technologist):** two real El Palacio de Hierro checkouts on the live domain. The reader got store, item, price, quantity and the "Quedan pocos" pressure cue right. Size was "not visible" on both. The store came back as "elpalaciodehierro.com" once and "El Palacio de Hierro" once. With no rule for Palacio, both checks showed 100% of the cart as "return not confirmed."
- **Bug fixed:** Palacio added to the rule table from its own "Cambios y devoluciones" page (30 days after delivery; no returns on perfume/cosmetics, lingerie, underwear, evening dresses, swimwear; discounted items not stated → stay unknown). Aliases cover the domain and the name. Regression tests: the same full-price sweater goes from MX$1,599 at risk (no rule) to MX$0 (Palacio rule). 14/14 pass.
- **Seller, not brand:** a Brownie item bought on Palacio's site follows Palacio's rule. "Brownie" alone does not match a rule on purpose.
- **Stack floor — anonymous event log (`byp_events`, `lib/track.ts`):** records what people DO in a session (upload, read ok/failed, field edited, details opened, policy pasted, source link opened, each decision, saved) plus whether the store's rule was known, language and phone/desktop. Never the image, item names, prices, store name, account or IP. RLS: insert-only for the public key; nobody can read it through the app. Logging fails silently and never blocks a check.
- **Kept for after the real-user sessions (so the #1 fix has a real before/after):** the ES/EN switch and splitting the headline into "confirmed you'd lose" vs "no confirmed rule."
- Tomorrow's first move: run `supabase/schema.sql` (event table) in the Supabase SQL editor, confirm events arrive, then start the five sessions.

## Week 13 · Session 2 (2026-11-08) — real-user fix #1: long carts
- **Evidence (two real sessions, phone):** Session 1 (Amazon): *"no me dejó subir múltiples fotos entonces no enfoqué todo el carrito."* The event log shows the same visit uploading twice, then choosing "I'll wait." Session 2 (Zara app, 24): the result read three items for **MX$4,997 at risk** while the screen's total was **MX$9,492**. The missing items weren't counted at all, so the app showed less risk than the buyer actually had (breaks Team 8 Condition 4, no false certainty). The same session showed "tienda desconocida": the Zara app never prints the store name on the cart, so the Zara rule in our table never fired.
- **Pain ranking (by threat to the 10:1 case):** 1) long carts: missing items understate the risk (2 of 2 users); 2) unknown store / missing rule: "everything at risk" with no useful information (2 of 2: *"lo usaría si me diera más información"*); 3) language: user 2 ran Safari's auto-translate, which mistranslates "size" as "tamaño" and garbles other lines.
- **Fix #1 shipped:** up to 4 screenshots of one cart are read and merged into a single check (`lib/merge.ts`); a line that shows up in two screenshots counts once, repeats inside one screenshot are kept. "+ Add another screenshot of this cart" appears under every real result. When the items read (plus shipping) don't add up to the total on the screen, the gap is shown as "Not read from your screenshot yet" and a high flag tells the buyer to add the rest of the cart.
- **Fix #2 (cheap, same deploy):** when no store name is visible, a high flag asks the buyer to type it under "What we read" (e.g. Zara), which turns the table rule on.
- 18/18 tests pass (new: session-2 numbers flagged, no false alarm when totals match, two-screenshot merge, real duplicates kept).
- Language (pain #3) stays logged for next week: the fix is a real ES version, not machine translation.
- **Live test after deploy (fictional two-screenshot cart):** before the fix, one screenshot showed MX$4,997 at risk against a MX$9,492 total, with no warning (same as session 2). After the fix, the first screenshot showed "Not read from your screenshot yet: MX$4,495" plus "Add a screenshot of the rest of your cart"; adding the second screenshot found the store (ZARA), applied the Zara rule and left nothing unread. **Bug found in that test:** the reader returned size "M" on one screenshot and "Talla M" on the other, so the overlapping dress was counted twice ("appears twice"). Fixed by normalizing names and sizes before comparing; regression test added (19/19).
- **Persona test (Layer 1, Mariana, 24, Zara app):** worst confusion was the big red number reading as the final answer while part of the cart was unread. Fixed: an amber note under the headline whenever something is unread. Logged: the store-name field is far below its prompt; Spanish UI next week. Docs: `PACKET.md` (Week 13), `USERS_W13.md`, `PERSONA_W13.md`; the Week 12 packet is archived in `docs/w12/`.

## Week 14 · Session 1 (2026-11-13) — Pricing: packet, build, hosting move
- **Packet before code** (`docs/PACKET.md`, commit 661434e): segments, success definition, image-generated mockup, Mermaid flowchart + swimlane + simulator flow, scope cut, test plan T1–T13. Week 13 packet archived in `docs/w13/`.
- **One source of truth:** `lib/pricing.ts` holds plans, prices, fees and every assumption with a measured / sourced / assumed tag. `/pricing`, `/simulator` and the `/about` 10:1 memo all import it; a test fails if one of them hard-codes a number (T12).
- **Prices (from my Brain Bending brief and the Team 5 Blueprint):** Free = 1 full check a month per device · 4-check pack MX$60 (MX$15 a check) · 30-day pass MX$49, no auto-renew. Issuer = second payer, shown as a bet, not sold. Return-window alerts are **not sold** because they aren't built (Blueprint Condition 6).
- **Real money, no processor.** I don't have a Mercado Pago account, and the pilot is five buyers: they pay by bank transfer or cash, person to person, never on the site. Transfer costs MX$0, so the simulator's payment method defaults to transfer; Mercado Pago's fee (3.49% + MX$4 + IVA) stays as the "at scale" option.
- **No founder contact on the page.** Buyers ask through "Request the pack": Google sign-in, optional WhatsApp, explicit consent, stored in `byp_pack_requests` (RLS: own rows; founder reads in the dashboard; buyer can delete). Requests count in the ledger's "asked for the pack" column.
- **Codes:** 10 pack codes + 5 pass codes generated offline; only their SHA-256 hashes are in Supabase (`byp_codes`, RLS on, no policies). The plain codes and the hashes are never committed. One RPC (`byp_use_check`, security definer) checks or uses a code; a pack check is used only after a screenshot is actually read.
- **Shadow clause in code:** `analyze()` takes only the cart and the rule. Test T5 asserts arity 2, deep-equal results in a free and a paid context, and that the checker calls `analyze(ex, rule)` and nothing else.
- **Known limit:** the free counter lives in the browser (clearing it resets it) and `/api/extract` isn't metered server-side. Fine for a five-buyer pilot; not for scale.
- **Hosting incident:** the push of the pricing build failed on Vercel with "Account is blocked." The whole `karombuilds` Hobby team is **paused from Nov 11 to Dec 11, 2026 for Fast Origin Transfer** caused by another project (a video downloader), so beforeyoupay.xyz showed "This deployment is temporarily paused." Paying for Vercel Pro would break the course's free-stack rule, so the venture moves to **Netlify (free)** with the same repo and the same domain. `netlify.toml` added; the screenshot reader now fits one 9 s deadline because Netlify functions may stop at 10 s.
- **SQL without drops:** Supabase's editor flagged the first version as destructive (it replaced `byp_events`' check constraint), so pricing events now go to a new `byp_events_v2` and nothing is dropped. Ran clean; RLS verified from outside with the public key.
- **Netlify setup:** project `dapper-cendol-c9f80c` (public visibility), `GEMINI_API_KEY` set by the founder as a secret in the Netlify UI (a new key; the old one stays locked in the paused Vercel project). The reader reads the fictional sample in 2.8 s.
- **Domain:** Vercel's DNS editor is blocked too ("Your Team exceeded our fair use limits and has been blocked"), but the registrar setting still works: nameservers moved to Netlify DNS (dns1–4.p08.nsone.net), confirmed at the .xyz registry, and the domain was unassigned from the paused Vercel project. beforeyoupay.xyz now serves from Netlify with HTTPS.
- **Mechanical pass:** live phone screenshot showed the "what you do today" table cut off → cards. Code review found the free-check status stale after the sign-in restore → fixed. Both redeployed.
- **Persona test (Rocío, 51):** worst confusion was the gate asking for a code with no word on how to get one; she quit there. Fixed with three numbered steps, a green "Code active" line and plain plan labels. Redeployed.
- **Live code tests** used separate test codes, never the ten pack codes or five pass codes kept for real buyers.
- **Netlify's free plan can't hide the "Powered by Netlify" badge;** the footer got bottom padding so it never covers the links.

## Tomorrow's first move
- Send the five pack offers (script in `docs/PRICING_W14.md`), log every answer in `lib/evidence.ts` and `docs/PRICING_W14.md`, then record the demo on beforeyoupay.xyz.


## Week 15 · Session 1 (2026-11-22) — Distribution: the rule desk
- **Packet before code** (`docs/PACKET.md`, commit 032b3d3); the packet is also the launch playbook (section 12). Week 14 packet archived in `docs/w14/`.
- **Channel:** WhatsApp one-to-one, permission first, plus one page on my own domain (`/rules`). No social account: in two weeks a new profile gathers nobody, and the updated rules accept a shareable venture page with opt-in outreach.
- **Content is data and is linted.** `lib/content.ts` holds the six concepts; a finished piece can't ship with pressure words, a promise, an ALL-CAPS word, no source or a date older than 30 days. The store cards are built from the same rule table the checker uses, so the two can't disagree (T4).
- **Anonymous funnel:** `byp_content_events` and `byp_store_requests`, insert-only for the public key, no select policy. A per-tab visit id joins a `/rules` visit to a check started afterwards; `?src=wa|share` says which channel, never who.
- **Honest failure messages:** when the reader is busy (429/503/quota/timeout) it answers 503 with "Try again in a minute. Your free check wasn't used."
- **Deploys:** `964e8fe` (the rule desk) and `79a2bc7` (persona fix + Buen Fin ledger). Docs-only commits use `[skip netlify]`.
- **Bug 2 fixed without a deploy:** I signed in to Supabase myself (GitHub, in my own Safari) and ran `supabase/w15.sql`; live T6, T7 and T8 then passed from the real domain.
- **Batch 1 (Nov 22):** 4 asked → 2 yes, 2 no reply → both opened both pieces on their phones → 0 checks, 0 store requests, 0 shares. My own desktop clicks were excluded. Findings: a social-only data plan blocks links outside WhatsApp; one reader heard a guarantee the page never makes; my "preferably yes" was the only push.

## Tomorrow's first move
- If persons 3 or 4 reply, log it. Then send Batch 2 with the changes in `docs/OUTREACH_W15.md`: the rule inside the message, the "not a guarantee" line, "reply with your store", timed before the next sale weekend.


## Week 16 · Session 1 (2026-11-29) — Hardening: the false "MX$0 at risk"
- **Blueprint (Team 6, Advisory):** fix the confirmed false zero first; verify by repeating the same case in both stores; track continuity separately. Packet before code (`cbdb358`); Week 15 docs archived in `docs/w15/`.
- **Reproduced on the deployed engine:** full-price swimsuit at Palacio and full-price boxers at Zara → MX$0. Palacio's exceptions sat in a `note` the engine never read; Zara's special conditions had never been read into the table.
- **Red tests first** (`282dbc3`), then the fix (`e3d564c`): exceptions are data in the rule row (store's words, "no" or a condition → "unknown", match words); an item read as *other* at a store with exceptions → not confirmed; a rule not re-read in 30 days stops saying "returnable". `analyze(ex, rule)` keeps two arguments.
- **Second path to the same zero, found while fixing:** a rule rebuilt from the screenshot's own wording dropped the exceptions. Fixed and tested (T1b).
- **The buyer stays in charge of every input:** per-item "Store exception" picker; misread discount codes can be removed.
- **Rule desk:** the Zara and Palacio cards show the exceptions from the same row; the Zara card image re-rendered with source and date.
- **Deploys:** `d85270c` (fix) and `36f540e` (persona fix: headline rows name the item and the reason). Live re-run passed in both stores.
- **Continuity:** own log in `docs/w16/CONTINUITY.md` (hosting, domain auto-renew off, Supabase pausing, rule read dates, sales vs upkeep).

## Week 16 · Session 2 (2026-11-29) — The three checks, the process test, the defense deck
- **Ship instructions arrived after the first build.** Gaps against them: three checks with expected vs actual, testing the Week 15 process, the final shadow clause, the five-slide deck on /about, a fresh-chat persona test, an image-generated mockup. Added to the packet's test plan (C1–C3, T14) before writing the fixes.
- **Process test** (`5231e39` red, `8e4a772` fix): the Week 15 content check let three unsupported store claims through. It now compares any store claim with the rule row (`checkClaims`). Nothing false was rendered or published.
- **Accessibility** (`2690e84`): my persona fix had made the headline rows invalid definition-list markup (2 serious axe violations). Fixed to 0.
- **Defense deck** (`7443ffa`, deploy 3): need → product → users → price → next step, on /about.
- **Check 2, safe failure** (`fe7730b` red, `d457700` deploy 4, `de798d9` deploy 5): a price the reader can't see, or letters typed in the price field, gave a green MX$0. A third door to the same false zero. Now flagged first, never counted as zero; "1.290,00" reads as MX$1,290. The live rerun after deploy 4 still found "MX$0:" in one warning, fixed in deploy 5.
- **Check 3, big text** (`3f80784`, deploy 6): at 150% text every page was 539 px wide on a 390 px phone. Header, footer and headline rows now wrap; the header stops sticking on phones. Verified live at 100/150/200%.
- **Fresh-chat persona test** (Rocío, synthetic): she read "Confirmed final sale MX$0 +" next to her swimsuit as "I lose nothing". Fix (`e066302`, deploy 7): an unread price never prints as MX$0; the headline names the item and why; its price box sits under the amount. Re-run in a new fresh chat.
- **Persona re-run** (new fresh chat, same Rocío, deploy 7 screens): the "MX$0 next to my swimsuit" misreading is gone, and she most likely types the price because the box names her swimsuit. The worst confusion moved: a skimmer can still take "MX$349 +" as the whole answer. Next fix: the headline says "MX$349 so far · swimsuit not counted yet".
- **Hosting budget stops the next deploy.** 17 production deploys since the move to Netlify ≈ 255 of 300 free credits. No more deploys until the balance is read from the dashboard (continuity log). The "so far" fix waits; it's wording only.
- **Decision kept:** no new features. Every change this session either fixes a reproduced failure or moves an existing field to where the failure happened.

## Tomorrow's first move
- Read the Netlify credit balance into the continuity log (seven deploys this week). If there's room, ship the "so far" headline as the only deploy of the week; if not, wait for the cycle to reset. Then re-read Palacio's page by hand before Dec 24 so it doesn't age out during the December sales.


## Week 17 · Session 1 (2026-12-05) — Demo Day: one integrated venture
- **No new feature.** The Business page asks to integrate home, product, pricing/simulator, about (10:1 memo, deck, shadow clause), demo, docs/prompt library/build log and a dashboard of honestly recorded activity. Missing on the site: Docs, Dashboard, and the shadow clause (it lived only in the W16 packet). Added as pages built from existing files; nothing typed twice.
- **Dashboard** (`/dashboard`, `lib/activity.ts`): outreach, observed use, repeat use and willingness to pay in separate rows. Real people reached is a **range (6–8)** because the logs record roles, not names. Target 10, shown as below target. Pricing numbers are computed from `lib/evidence.ts` (test W17-2).
- **Docs** (`/docs`): build log W10–W17, the prompt library (the reader prompt moved to `lib/prompts.ts` so the page shows the exact text the reader sends, test W17-5), persona instructions, V2 roadmap (`lib/roadmap.ts`, three builds each tied to a real person's pain, test W17-4), security floor.
- **Shadow clause on `/about#shadow`**, condensed from the W16 packet's final version.
- **Navigation:** Dashboard and Docs in the header (desktop) and footer; "Demo" (the fictional sample) in the footer. W17-1 failed on the W16 layout, passes now. 65/65 tests.
- **Transfer:** the W15 rule-desk process run for a different audience (a gift received in the wrong size), checked with the same content check, not published (`docs/w17/transfer_check.ts`).
- **Packet:** W16 packet archived to `docs/w16/`; the W17 packet is an index of existing evidence plus this week's integration.
- **One production deploy** for the week, after reading the Netlify credit balance.
