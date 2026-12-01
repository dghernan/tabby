# Tabby — handoff for Claude Code

This folder has everything decided so far:

| File | What it is |
|---|---|
| `SPEC.md` | The full product flow, money rules, data model and acceptance checks |
| `DESIGN.md` | The "Zine" visual style: fonts, colours, components |
| `CLAUDE.md` | Short project brief Claude Code reads automatically |
| `prototype/index.html` | The working prototype from Claude (open it in a browser to see the flow; saving and receipt reading only work inside Claude) |
| `design/mockups/` | Source of the Zine mockup screens |

## Getting started

1. Open Terminal and go to this folder:
   `cd ~/"Claude Projects"/tabby`
2. Start Claude Code: `claude`
3. Paste this as your first message:

> Read CLAUDE.md, SPEC.md and DESIGN.md, and look at prototype/index.html for the existing logic. Propose a plan to build Tabby as a Next.js app deployed on Vercel, with guests needing no login. Ask me about anything you need (accounts, API keys) before you start, then build it step by step, starting with the payer setup flow.

## What you'll need

- A **GitHub** account (to store the code)
- A **Vercel** account (hosting, free tier is fine)
- A **database** — Claude Code will suggest one (e.g. Neon or Supabase, both have free tiers and connect to Vercel)
- An **Anthropic API key** for receipt reading (console.anthropic.com) — optional at first; items can be typed by hand
