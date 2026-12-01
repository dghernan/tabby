# Tabby

Bill-splitting web app: the payer uploads a receipt, shares a link, guests claim what they ordered with no login, and everyone sees what they owe and where to e-Transfer it.

- Product spec: `SPEC.md` (source of truth for flow and money rules)
- Visual design: `DESIGN.md` + `design/mockups/`
- Working prototype (single HTML file, logic reference only): `prototype/index.html`. It ran inside Claude's artifact host, so it uses `window.claude.use("artifact" | "sample" | "assets")` for shared state, AI receipt parsing and image storage. Replace those with the real backend; reuse the money calculations (`compute()`), receipt prompt (`parseReceipt()`), image downscaling (`shrink()`) and the flow.

## Working agreements

- Mobile-first; test every screen at 390px wide.
- Money in integer cents on the server; totals must sum exactly to the amount charged.
- Never expose the Anthropic API key to the client — receipt parsing runs in a server route.
- Guests never need an account. Payer actions are protected by a host token stored on the payer's device.
- Do not build the "birthday person is covered" feature; it was removed.
- Keep copy casual and mostly lowercase, as in DESIGN.md.
