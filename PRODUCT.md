# Product

## Register

product

## Platform

web

> **Updated 2026-12-24.** This page is the short version. The full scope is Part III of the product requirements, and the look is in `docs/DESIGN.md`.

## Users

People in India and the US who manage their own investments. They hold shares with one or more brokers, follow a list of stocks, and make up their own minds. They open Polaris to answer three questions, in this order.

1. **What is the market doing?** Indices, breadth, sectors and movers for both countries.
2. **How are my real holdings doing?** Read live from their broker. Polaris can't trade them.
3. **What would happen if I did this?** Paper portfolios, a trade plan, an AI desk, backtests and screens, to test an idea without real money.

Polaris is in an invite-only beta, and every user sees only their own data.

The surface is split. The app is a working tool and reads as **product**. The landing page at `/` is a presentation surface and reads as **brand**. Pick the register from the surface in focus. Both carry equal weight.

## Product Purpose

Polaris puts what a careful investor would otherwise collect from many tools in one place, and explains it. For one stock it works out a plan (entry, stop, targets and a size that fits the risk they chose), shows the readings behind it, and lets them test it against the past. For a portfolio it shows what they own and what it's worth, and for a paper one also how much a bad day could cost. It explains and never advises.

Success is a better decision, not more trades. People should know what they own, size positions to a loss they can live with, and be able to say why they did something.

## Positioning

Your real holdings and your paper ideas side by side, for India and the US, and never mixed. The methods a professional desk uses, with the working shown in plain words.

## Brand Personality

Precise, systematic, and quietly elite. The voice is that of a disciplined instrument, not a hype machine: it states the plan and the risk plainly and lets the numbers carry the weight. It should feel powerful and pro-grade, at ease with stops, drawdowns and value at risk, while staying approachable and legible rather than intimidating, closer to the polish of TradingView or Robinhood than to a cluttered legacy broker terminal. Confidence comes from clarity and depth, never from spectacle.

## Anti-references

- **Meme / gambling apps** — no confetti, rockets, "to the moon," or gamified dopamine. Nothing that trivializes risk or celebrates a trade; the tone treats capital seriously.
- **Generic SaaS templates** — no cream/purple gradient landing look, identical feature-card grids, tiny uppercase tracked eyebrows, or hero-metric templates. This is the AI-default that must be actively avoided.
- **Over-animated spectacle** — motion and glow must serve the data, never become the point. Effects that distract from a chart or a number are a failure. The landing page may be cinematic. The app isn't.

## Design Principles

- **The number is the hero.** Data, signals, and risk figures are the product. Every layout, color, and motion decision either sharpens their legibility or is cut.
- **Discipline over emotion.** The interface reinforces rules-based trading — explicit entries, stops, R-targets, and sizing shown plainly — and never nudges toward reckless or impulsive action.
- **Powerful, not intimidating.** Serve genuine depth (value at risk, drawdowns, factor votes) while staying legible and approachable; density is earned by the task, not imposed for effect.
- **Motion serves state, not spectacle.** Animation conveys change, feedback, and loading. It's calm, has a purpose, and never competes with the data.
- **Honest about risk.** All trading is on paper, real holdings are read-only, and nothing is advice. The design says so plainly and never implies certainty.
- **Honest about data.** Every figure should be able to say where it came from and how old it is. A missing number is called unavailable, never guessed and never zero.

## Accessibility & Inclusion

WCAG 2.2 AA is required, not best effort. The checks are in `docs/DESIGN.md` §10. Three matter most on a dark screen full of numbers.

- **Contrast.** Numbers stay readable. No faint grey that vanishes on the dark background.
- **Colour is never the only signal.** Up and down also have a sign and an arrow, and old data says so in words.
- **Motion.** `prefers-reduced-motion` turns off every scroll effect and count-up, and leaves the finished page.
