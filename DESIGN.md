# Tabby — design ("Zine" style)

Casual, friendly, a bit scrapbook-y: typewriter text on soft pastel cards, a tall condensed headline, one warm red accent. Copy is mostly lowercase and conversational ("nobody yet", "now send alex your share!!"). Mobile-first (design at 390px wide).

Mockups: `design/mockups/ZineClaim.dc.html`, `ZineConfirm.dc.html`, `ZineSettled.dc.html`. They need the canvas runtime to render, but the markup and inline styles are readable as a reference for spacing, sizes and colours. The live canvas is at https://claude.ai/artifact/578URLPDtS62ZaboL4nfAN (owner only).

## Type

| Use | Font | Size / weight |
|---|---|---|
| Headlines (h1) | Barlow Condensed | 46px / 700, line-height 0.95 |
| Sheet title (h2) | Barlow Condensed | 40–42px / 700 |
| Big money figures | Barlow Condensed | 30px in summary cards; 44px for "you owe" |
| Logo | Landing page: "tabby" wordmark in a pink folder tab, 28px (`Logo`). App top bar: the "t" mark (pink square, cream folder tab, Caprasimo "t"), 44px (`LogoMark`), same design as the favicon | `src/components/Logo.tsx` |
| Body, labels, buttons | Courier Prime | 16px body, 13–14px secondary; 700 for item names and buttons |

Google Fonts: `Barlow+Condensed:wght@700` and `Courier+Prime:wght@400;700`.

## Colour

| Token | Hex | Used for |
|---|---|---|
| bg | `#fdfaf4` | page background (warm white) |
| paper | `#ffffff` | unclaimed item cards, inputs |
| ink | `#1c1c1c` | text, outlines, dark buttons, progress fill |
| mute | `#5f5a52` | secondary text |
| line | `#d8d2c6` | borders, dashed dividers |
| soft | `#ece6da` | progress track, light borders |
| accent | `#c43d27` | primary action, "mine" check badge, split tags |
| butter | `#f7efcf` | bill total card, "you'll owe" card, payment card |
| mint | `#dcefe2` | items I've claimed; settled ✓ circle |
| ok (green ink) | `#2f5d46` | success text / ✓ |
| blush | `#f8e1dc` | unclaimed-amount card, warnings |
| blush ink | `#8a2a1a` | text on blush |
| peach | `#fbeedd` | items claimed by someone else |
| lilac | `#d9cff3` | initials avatar |
| sheet | `#fbf3e6` | confirm sheet background |

Check contrast: white text on the accent passes; keep small text on pastels in ink or the matching dark ink.

## Shape & components

- **Radius:** cards 16–20px, sheet 26px, buttons and tags fully round (99px).
- **Borders:** 1.5px; dashed 1.5px for dividers inside totals.
- **No heavy shadows.** Flat pastel fields.
- **Primary button:** accent fill, white bold text, pill, ~56px tall, label left + amount/arrow right ("review & settle up · $43.23 →").
- **Secondary button:** white with 1.5px ink outline, pill.
- **Dark button:** ink fill, white text (e.g. "i've sent it →").
- **Item row:** 64px min height, 16px radius, name (bold) + who line (13px, muted) on the left, price, then a 38px round badge on the right:
  - mine → accent circle with white ✓, row background mint
  - unclaimed → white circle, ink outline, "+", row white with line border
  - someone else's → lilac circle with initials, row peach
- **Summary cards:** two-up grid; butter "bill total", blush "unclaimed".
- **Progress:** 6px bar, soft track, ink fill, with "3 of 5 settled" beside it.
- **Split tag:** outlined accent pill, "split w/ priya".
- **Your tabs (top right):** 44px round outlined button with a stacked-folders icon and a pink count badge (aria-label "your tabs (3)"). Opens `/tabs`; hidden until this device has a tab.
- **Bill name tag:** under the top bar on the claim, settled and "still setting up" screens: the bill name in Special Elite, uppercase, 13px, pink `#F7C6D2` background, tilted −1.5°. Not shown where the heading is already the bill name (whole-tab view, payer setup).
- **Context line:** "↳ sam's 30th · alex paid" in muted 14px.
- **Confirm sheet:** floating card (12px inset), close button top right (44px round, grey), items list, dashed line, tax + tip, butter total box, accent "settle up →" + outlined "keep editing".
- **Settled screen:** bill-name tag, then one line: small mint ✓ circle (36px) + "You're settled up." (36px), "now send {payer} your share!!" under it. Butter card holding two tappable rows, "↳ amount" ($X, 34px condensed) and "↳ interac e-transfer to" (email): each row is the copy button (pale butter `#fbf5dc`, 14px radius, copy icon on the right) and turns mint with "✓ copied" after a tap. Then "↳ your tab" breakdown, "see the whole tab" button, dark "i've sent it →" pinned at bottom with "edit my items" under it.

## Layout

- Single column, 20px side padding, 14–16px gaps.
- Primary action pinned to the bottom of the screen (with a fade behind it).
- Everything must work at 360–390px wide; inputs 16px to avoid iOS zoom; tap targets ≥ 44px.
