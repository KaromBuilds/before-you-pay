# PERSONA TEST — Week 16 (the false MX$0 fix)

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
