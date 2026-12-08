# Tabby backlog

Ideas and decisions that are parked. Newest first.

## On hold: show who you're claiming as

Added 2026-12-08. The "you're {name}" pill was removed from the bill page's top bar (it now has just the logo and the your-tabs icon, with the bill name as a pink tag under it). Decide where the guest's identity lives instead.

Already covered today:
- While claiming, the line above the settle button says "claiming for {name} · + add someone".
- Your own items say "you"; "the table" marks you with "(you)" and has "not {name}? switch" at the bottom.

Options:
1. Do nothing more; the "claiming for" line covers it where it matters (right before settling).
2. Make that line the identity control: "claiming as **{name}** · switch · + add someone", and drop "not {name}? switch" from the table card.
3. Greet by name on the settled screen: "{name}, now send {payer} your share!!"
4. Add it to the payer line: "{payer} paid · you're {name}".
5. Initials badge in the top bar beside the tabs icon; tap to switch person.

Leaning: 2 + 3.

## Other ideas from the "after you settle up" exploration (not built)

Mockups: https://claude.ai/artifact/Paz3QLPVeSQZ292bt2yQPx (owner only). Option 1, "see the whole tab", shipped.
- Live status card on the settled screen ("the tab so far": % claimed, what's unclaimed, who we're waiting on, whether it's final).
- A status line and progress bar on each tab in `/tabs`.
- "Help finish the bill": in the whole-tab view, a ready-made group-chat nudge about unclaimed items.
