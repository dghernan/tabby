# Tabby — product spec

Tabby splits one restaurant bill among a group. The person who paid uploads the receipt, shares a link, and everyone claims what they ordered. Each person sees exactly what they owe (including their share of tax and tip) and where to send it by Interac e-Transfer.

**Core requirement for v1: guests do not need an account or login.** Anyone with the bill's link can join and claim.

Market: Canada (Ontario first) — 13% HST, Interac e-Transfer, CAD.

---

## Roles

- **Payer (host):** the person who paid the restaurant. Creates the tabby, uploads the receipt, confirms items, shares the link, finalizes, tracks who has paid.
- **Guest:** anyone who opens the link. Adds their name, claims items, settles up, pays the payer.

The payer is also a participant and claims their own items on the same screen as guests.

---

## Flow

### 1. Payer setup (3 steps, progress indicator)

**Step 1 — Name the tabby**
- Fields: occasion/bill name (e.g. "Sam's 30th"), payer's name, payer's e-Transfer email.
- All required; email validated.
- Empty-state heading: "New tabby".

**Step 2 — Upload receipt**
- Photo upload (camera on mobile). Image is downscaled client-side (~1600px, JPEG 0.85) before upload.
- Receipt is stored (so it can be viewed later) and sent to an AI model to extract line items.
- Secondary actions: "Enter items by hand", "Use a sample receipt" (dev/demo only).
- On success, go straight to Step 3.

**Step 3 — Check the items**
- Receipt photo pinned at the top (sticky, scrollable window ~34vh) with "Full screen" (with zoom) and "Hide".
- Editable list: item name + price, delete, "+ Add item".
- Quantity lines are expanded into separate units: "3 × Beer $27" → three "Beer (1/3)" items at $9.00 so different people can claim each.
- Totals: items subtotal; check against the receipt's printed subtotal ("✓ Matches" or "Off by $X"); tax (with a "13% HST" quick button); tip (15/18/20% quick buttons, computed on pre-tax items) or a manual amount; "Total charged".
- Note: in Canada the tip is often added on the card terminal and is not on the printed receipt, so the payer must be able to enter it.
- CTA: "Looks right, open the tab".

### 2. Invite

Shown to the payer at the top of the claim screen (collapsible "Hide" / "Invite the table"):
- The bill's unique link + "Copy link".
- "Copy invite message" (friendly text + link).

### 3. Claim (everyone, including payer)

Header: **"Claim your items"**, subtitle "{bill name} · {payer} paid".

**Join:** a guest who hasn't joined sees "Join the bill" — enter a name, or tap an existing name ("Already joined? Tap your name"). Identity is remembered on that device (localStorage). "Not you?" lets them switch.

**Bill summary card:**
- Bill total (incl. tax & tip)
- Unclaimed amount (pre-tax), highlighted while > 0, and count of items left
- Progress bar of claimed items; "X of Y settled up"
- "Receipt" button opens the receipt photo full screen

**Item list:** tap to claim/unclaim.
- Mine: highlighted, with a ✓ badge.
- Unclaimed: "nobody yet", with a + badge.
- Claimed by others: show their names (and ✓ if they've settled up).
- Multiple claimers = split evenly: "you + priya · $9.00 each".
- If an item is claimed by someone who has already settled up, others can't join it. Show: "{item} was already settled by {name}. Ask them to tap 'Edit my items' to share it."

**Sticky bottom action:** "Review & settle up · N items · $X".

### 4. Confirm & settle up (per person)

Sheet over the claim screen:
- Your items (with "split w/ {names}" tag on shared ones) and per-person cost
- Tax + tip share
- "You'll owe {payer} $X" (payer sees "Your share")
- Buttons: "Settle up" / "Keep editing"

Settling up freezes that person's claims (`done = true`). They can undo with "Edit my items".

### 5. Settled up (guest)

- Right after settling, a short animation plays once: a ring draws and fills, the check draws in, "You're settled up.", then it fades to the settled screen (a quick fade when reduced motion is on).
- One-line header: small ✓ + "You're settled up.", then "now send {payer} your share!!"
- Card: two rows, "↳ amount" ($X) and "↳ interac e-transfer to" ({email}). Each whole row is a copy button (copy icon on the right); after a tap the row turns mint with "✓ copied" for a few seconds
- "Your tab" breakdown: each item (with split tag), tax + tip, total
- "Edit my items" link
- Optional: "I've sent the e-Transfer" (marks `sent = true` so the payer sees it)
- "See the whole tab" button, with "{n} items · ${outstanding} outstanding" (unclaimed items incl. their tax + tip), or "all claimed · X of Y settled up". It opens the claim screen read-only: heading is the bill name, "{payer} paid" under it; pinned "✓ settled up · $X" with "← my share", and "edit my items" below.

### 6. Finalize & track payment (payer)

- "Finalize & send totals" is enabled only when nothing is unclaimed. It is allowed even if some people haven't settled up (show who hasn't).
- After finalizing, totals are frozen ("The bill is final").
- Payer sees "You're owed $X", how much has been received, and a list of everyone with status: unpaid / sent / paid, plus "Mark paid".
- "Reopen to fix something" unlocks the bill. If someone already paid and their total changes, show the difference: "You already paid $52. Send $5 more" or "{payer} owes you $5".

### 7. Your tabs (/tabs)

- Every tab this device started ("you paid") or joined ("you're in"), from the tokens saved on the device. Tabs that no longer exist drop off the list.
- The payer can delete a tab they started, then confirms ("it's removed for everyone… can't be undone"). Phones: swipe the card left to reveal a red "delete". Mouse: pointing at the card swaps its → for a trash icon inside it. Keyboard and screen readers: a trash button inside the card, shown on focus. Cards stay full width. The bill, its people, items, claims and receipt photos are deleted. Needs the host token, so only from the device that created it.

### Possible v1.1
- "Start a new tabby" for the payer
- Payer can remove a guest / reassign an item
- Birthday/guest-of-honour cover was explicitly **removed** — do not build it.

---

## Money rules

- Item share = price ÷ number of claimers.
- Person subtotal = sum of their item shares.
- Extras = tax + tip. Person's extras = extras × (person subtotal ÷ total items subtotal). Using the full items subtotal (not just the claimed amount) keeps each estimate stable while others are still claiming.
- Person total = subtotal + extras, rounded to cents.
- After finalizing, totals must sum to the amount charged; any rounding pennies are absorbed by the payer.
- Store money as integer cents in the backend.

---

## Receipt parsing (AI)

Send the downscaled image with a prompt asking for JSON only:

```json
{"items":[{"name":"string","qty":1,"unit_price":0.0}],
 "subtotal":null,"tax":null,"tip":null,"total":null}
```

Rules in the prompt: unit_price is per unit; exclude subtotal/tax/tip/total/payment lines from items; priced modifiers are their own items; plain numbers; null for anything not printed; `{"items":[]}` if unreadable.

Then expand quantities into units, and prefill tax/tip/receipt subtotal. Always let the payer review and edit. Handle failure gracefully ("Couldn't read that photo. Try a flatter, brighter shot, or add items by hand.").

Recommended: Anthropic API (Claude) from a server route, key in an environment variable — never in the client.

---

## Data model (suggested)

```
Bill {
  id (short, unguessable — used in the link)
  name, payerPersonId, payEmail
  stage: "setup" | "claim" | "locked"
  setupStep: "name" | "receipt" | "review"
  taxCents, tipCents, receiptSubtotalCents?
  receiptImageUrl?
  hostToken (secret, stored only on the payer's device — grants payer actions)
  createdAt
}
Person { id, billId, name, done, sent, paid, paidAmountCents? }
Item   { id, billId, name, priceCents, sortOrder }
Claim  { itemId, personId }  // many-to-many
```

## Security / trust (no-login model)

- The bill id in the URL is the only key for guests — make it long and random.
- Payer-only actions (edit items, finalize, reopen, mark paid) require the `hostToken`, issued when the payer creates the bill and kept in their browser.
- Guests are identified per device (a guest token in localStorage), so a guest can only change their own claims and settle-up status.
- Payer email is visible to everyone with the link — say so in the setup step.
- Rate-limit receipt parsing.

## Live updates

Everyone at the table should see claims update within a second or two. Polling every 2–3 s is fine for v1; real-time (e.g. a hosted Postgres with realtime, or websockets) is a nice upgrade.

## Suggested stack

- Next.js (App Router) on Vercel
- Postgres (e.g. Neon or Supabase) or Vercel KV/Redis for bill state
- Vercel Blob (or Supabase Storage) for receipt photos
- Anthropic API for receipt parsing
- No auth library needed for v1

## Acceptance checks

- Payer can create a tabby, upload a receipt, fix items, and open it in under 2 minutes.
- A guest on a phone with no account can join from the link and claim items.
- Two people claiming the same item split it; the per-person total updates.
- Settled-up items can't be joined by others until unlocked.
- Finalize is blocked while anything is unclaimed.
- After finalizing, the sum of everyone's totals equals the amount charged (to the cent).
- Works well on a 390px-wide phone screen.
