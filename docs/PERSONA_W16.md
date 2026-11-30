# PERSONA TEST — Week 16 (the false MX$0 fix)

**Simulation, not real users.** Two synthetic personas from [`PERSONAS.md`](PERSONAS.md), which was built from ten weeks of User-role research (my Week 10 brief, the Week 13 sessions with real carts, my family's buying pattern). Neither replaces a real buyer; that evidence is in the packet (Week 13 sessions, Week 15 outreach).

- **Test 1 · Diego, 21** (below): run against deploy 1, the first build with the fix.
- **Test 2 · Rocío, 51, in a fresh chat** (second half): a new conversation that had never seen the product, the code or my reasoning was given only the persona and the screens, and asked to walk them in character. Run against deploy 6, fixed, then **re-run in another fresh chat** against deploy 7.

---

## Test 1 · Diego

**Synthetic test, labeled as such.** I played Diego from [`PERSONAS.md`](PERSONAS.md) against the build of deploy 1 (`d85270c`), the first version with the fix. Method: the production build run locally on a 390 px phone viewport, the same engine and UI as the live site. The reader was stubbed to return the fields of a **fictional** cart image ([`w16/persona_fictional_cart.png`](w16/persona_fictional_cart.png)), so no real cart and no real screenshot were used.

**Instruction:** *"You are Diego, 21, a student in CDMX. You're going to the beach over the December holidays and you're about to pay for swim trunks and a linen shirt on El Palacio de Hierro's app. The shirt is on sale; the trunks aren't. You skim, you're in a hurry, and you learned the hard way that 'discounted items are final sale'."*

**The cart (fictional):** "Short de baño estampado", size M, MX$899 full price · "Camisa de lino", size M, MX$1,032 (was MX$1,290). Total MX$1,931. No code.

## What Diego did, step by step

| # | Where | What Diego did or thought | Confusion? |
|---|---|---|---|
| 1 | Upload | Uploaded the screenshot; the answer appeared at the top. | No |
| 2 | Headline | Saw **MX$1,931 at risk**: the whole cart. "Everything? Even the trunks at full price?" | Mild: surprised, but the number is right |
| 3 | Headline rows | Read "Confirmed final sale MX$899 · Return not confirmed MX$1,032" and mapped them with his old rule: **"final sale" must be the shirt on sale.** So he planned to keep the trunks' tags on "just in case". | **Yes: the worst one.** It's the opposite. The trunks (full price) are the item Palacio never takes back; the shirt is "not confirmed". |
| 4 | First flag | Only if he kept scrolling: "MX$899: El Palacio de Hierro takes no returns on swimwear", with Palacio's own words and the date. Clear, but it's the second thing on the screen, and he skims. | No, if he gets there |
| 5 | What we read | Each item now has its reason under the pill ("El Palacio de Hierro takes no returns on swimwear"), and a "Store exception" picker he didn't need. | No |

**Worst confusion (step 3):** the fix put the right number on the screen, but the top card didn't say **which item** was which. A buyer whose prior is "the discount is what kills the return" reads the numbers backwards, and the item he treats as safe is the one he can never send back. That's the false reassurance the Blueprint asked me to remove, coming back through layout instead of math.

## The fix (deploy 2)

Under each headline row, the top card now names the items in it and the reason in a few words, from the same per-item reason the engine already computes:

- *Confirmed final sale MX$899* → **Short de baño estampado** · swimwear: El Palacio de Hierro takes no returns
- *Return not confirmed MX$1,032* → **Camisa de lino** · discounted: the store doesn't say

Up to three items per row, then "+ N more below".

| Before | After |
|---|---|
| ![before](w16/persona_before.png) | ![after](w16/persona_after.png) |

## Re-run

Same cart, same instruction. Diego reads the first row and sees the trunks' name next to "final sale" without scrolling: "So the trunks are the ones I can't return, not the shirt." He compares the trunks' size chart (the next step) and leaves the shirt's question ("the store doesn't say") for Palacio's page. Confusion at step 3: gone. The end-to-end check (13 checks, including Palacio and Zara at full price) still passes.

**What this test can't tell me:** whether a real buyer reads the rows at all. That needs a person, which is why the live re-run (packet T11) and next week's User role matter more than this.


---

## Test 2 · Rocío, in a fresh chat

**Who (from PERSONAS.md):** Rocío Hernández, 51, Chalco. Buys clothes for herself and her two kids on her phone, mostly Zara and department-store apps. Reads with **big text**, reads English slowly, distrusts new apps, and quits silently when she feels lost or sold to.

**Method.** A fresh chat with no access to the code, the packet or this conversation. It got the persona, the situation and seven phone screens (390 px, text at 150%) from the production build of deploy 6, in order, and was told to think aloud as Rocío, rate confusion per screen, and name the single worst confusion. The reader was stubbed with a **fictional** cart image ([cart](w16/persona_rocio/rocio-cart.png)).

**Situation.** December. She's about to pay at El Palacio de Hierro for a full-price swimsuit for herself (size 14) and a striped T-shirt on sale for her son. On her screenshot a black "you added an item" notice covers the swimsuit's price, so the reader can't read it. This tests this week's two newest changes at once: the missing-price fix (check 2) and big text (check 3).

### Run 1 (deploy 6): what the fresh chat reported

Full report: [`run1_fresh_chat.md`](w16/persona_rocio/run1_fresh_chat.md) (appendix of this PDF). Summary:

| # | Screen | Rocío (synthetic) | Confusion |
|---|---|---|---|
| 1 | Upload | All English; "Pricing" and "Plans" feel like a charge, but "No account needed" keeps her. Taps the dashed box. | mild |
| 2 | Result | Sees the big red **MX$349 +** = her son's T-shirt. Then *"Confirmed final sale … MX$0 +"* next to her swimsuit: *"¿Cero? Si el traje no me queda no pierdo nada. Qué bueno."* Doesn't know "final sale"; the "+" means nothing. | **serious** |
| 3 | Warnings | The Spanish quote *"Artículos sin cambios ni devoluciones: Trajes de baño"* is the first thing she fully understands, but the card's own title says "MX$0 +": *"¿No me lo devuelven pero pierdo cero?"* | serious |
| 4 | Rule card | Green "returnable" for full price vs red "Exceptions: swimwear". Which one? | mild–serious |
| 5–6 | What we read | Finds the empty price box three screens down; "Paid"? *"Si todavía no pago…"* Types 1290; no visible change near her, the answer is far above. | serious |

**Worst confusion:** *"Confirmed final sale … MX$0 +"* next to her full-price swimsuit. She leaves believing the swimsuit is the safe item, the opposite of the truth: Palacio never takes swimwear back, so a wrong size 14 costs her MX$1,290.

**My response (deploy 7, `e066302`).** Wording and layout only, no new feature:
- An item whose price wasn't read is **never printed as MX$0**: its row says "price not read", warnings say "Price not read: El Palacio de Hierro takes no returns on swimwear", and if nothing else is at risk the headline says **"Price not read"** instead of a number.
- The "+" is explained right under the amount: *+ "Traje de baño completo": we couldn't read its price, so it isn't counted yet. Type it below.*
- **The price box moved to where she's looking:** directly under the amount, naming the item, and it stays there after she types, so the number changes in front of her (MX$349 + → **MX$1,639**).
- "Paid (MXN)" became "Price you pay (MXN)" (she hadn't paid yet).

| Before (deploy 6) | After (deploy 7) | After she types 1290 |
|---|---|---|
| ![before](w16/persona_rocio/before_s2_result.png) | ![after](w16/persona_rocio/after_s2_result.png) | ![typed](w16/persona_rocio/after_s7_typed.png) |

Live on beforeyoupay.xyz after deploy 7: [result card with an unread price](w16/persona_rocio/live_deploy7.png).

### Run 2 (deploy 7): a new fresh chat, same persona, same cart

Full report: [`run2_fresh_chat.md`](w16/persona_rocio/run2_fresh_chat.md) (appendix). Summary:

| # | Screen | Rocío (synthetic) | Confusion |
|---|---|---|---|
| 1–2 | Upload | Same as before: free and no account keep her; "Pricing/Plans" still make her wary. | mild |
| 3 | Result | Big red **MX$349 +**: *"Entonces solo arriesgo 349, el traje está bien."* The orange line is slow English, but **the peach box names her swimsuit**, so she most likely types 1290. A real chance remains that she stops at 349 and pays. | **serious** |
| 4 | Warnings | *"¡Ah, el traje no se devuelve!"* No more "MX$0" in the title. "Compare the size chart… with one you own" puzzles her. | mild |
| 5 | Rule card | Green "returnable" (full price) next to red swimwear exception still makes her stop for a second. | mild |
| 6–7 | What we read | Feels like paperwork, but she already typed the price at the top. | mild |
| 8 | After typing | **MX$1,639**, the swimsuit row "MX$1,290 · takes no returns" is clear. She reads the T-shirt's "Return not confirmed" as "can't be returned". | mild |

**What changed.** The worst confusion of run 1 (MX$0 next to her swimsuit) is gone, and four of the six steps dropped from serious to mild. **What's left:** a skimmer can still take the partial headline "MX$349 +" as the whole answer before reading the line below it. The fresh chat's suggestion: *"MX$349 so far · swimsuit not counted yet"*, with the box right under it (it already is).

**Why it isn't shipped yet.** Wording only, and the next fix to make. But this week's seventh deploy put the free Netlify plan near its monthly credit limit (≈255 of 300), and another deploy could take the live site down during grading. The fix is written down in [`DECISIONS.md`](DECISIONS.md) and the constraint in the [continuity log](w16/CONTINUITY.md).

**What these tests can't tell me:** whether a real buyer with big text reads English warnings at all. Two runs in a row point at the same thing: Rocío understands the store's **Spanish** quote first. That's the strongest argument this week for a Spanish interface, and it needs a real Rocío, not a synthetic one.
