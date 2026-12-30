# Polaris v3 Frontend Tasks

**Date:** 2026-12-24 · Each task is sized for one sitting (half a day or less) and ends in a verifiable state.

**How to use:** work top to bottom within a phase; phases can overlap only where "Needs" allows. Tick `[x]` when the Definition of Done in `RULES.md` §13 is met, and add a line to `MEMORY.md`.

**Tags:** `[BE]` needs a backend contract confirmed first (`ARCHITECTURE.md` §5.4). `[S]` ≤ 1h · `[M]` ≤ 3h · `[L]` ≤ half a day.

---

## Phase 0: Alignment

- [x] **T0.6** v3.2 overhaul after owner review ("glass not good enough, overhaul everything"): recalibrate to the reference, rebuild the shell and landing page, move every screen onto glass. See MEMORY 2026-10-11. `[L]`

- [x] **T0.1** Write `docs/` set: ARCHITECTURE, DESIGN, MEMORY, RULES, TASKS; update PRD. `[M]`
- [ ] **T0.2** Owner reviews `DESIGN.md` §2 (palette, paper blue) and §9 (screen blueprints); record the outcome in MEMORY. `[S]`
- [x] **T0.3** Confirm the v3 backend contracts in `ARCHITECTURE.md` §5.4 against the FastAPI repo; mark each one available or missing in MEMORY. `[M]`
- [x] **T0.5** Fold the Wealthcore glass reference into DESIGN v3.1 and propagate it to RULES, TASKS and ARCHITECTURE. `[M]`
- [x] **T0.4** Mark `docs/flint-os-v2/DESIGN.md` §6 and §15.4 superseded and point it to `docs/DESIGN.md`. `[S]`

## Phase 1: Foundations (tokens)

- [x] **T1.1** Tokens v3.1 in `tailwind.config.js`: add `ink-3`, `paper`; update `down` → `#F0625F` and `control` → `#6B7470`; new radius scale (2/4/12/16/20); `shadow-overlay`; `duration-slow`, `ease-standard`, `ease-exit`; `text-figure`, `text-display-xl`, `text-micro`; display weight 400. Keep the legacy aliases for now. `[M]`
  *Accept:* `npm run build` passes; the app renders with no visual regressions besides the intended radius and red changes.
- [x] **T1.2** Mirror the T1.1 tokens as CSS variables in `globals.css` (`--ink-3`, `--paper`, `--radius-*`, `--dur-*`, `--ease-*`). Update Clerk `appearance` in `app/layout.tsx` (radius 6, new red). `[S]`
- [x] **T1.3** Retire the landing print palette: remove `paper`, `carbon`, `graphite`, `hazard`, `grotesk`, `plex` from the config and drop the Archivo/Plex `next/font` loads (do this together with T5.1 so the landing page never renders broken). `[S]` *Needs:* T5.1 started
- [x] **T1.10** Glass layer in `globals.css`: `glass-1`, `glass-2`, `glass-hero`, tints `glass-up/down/warn/paper`, sheen + inner highlight, phone blur sizes, `@supports not (backdrop-filter)` and `prefers-reduced-transparency` fallbacks. `[M]`
  *Accept:* each class verified in Chrome, Safari (with `-webkit-`) and Firefox; the fallback renders solid with the same border.
- [x] **T1.11** Ambient light field (`body::before`, product and brand variants) and film grain (`body::after`, inline SVG noise). `[M]`
  *Accept:* no layout shift, no scroll jank on a mid-tier phone; `fg-3` on `glass-1` measures ≥ 4.5:1 at the brightest point of the product light field.
- [x] **T1.12** `.text-silver` utility with a forced-colours fallback. `[S]`
- [x] **T1.4** Write a migration map: legacy alias → v3 token (`bgPrimary`→`ink-0`, `bgSecondary`→`ink-1`, `bgElevated`→`ink-2`, `textPrimary`→`fg`, `textSecondary`→`fg-2`, `textMuted`→`fg-3`, `accentGreen`→`up`, `accentRed`→`down`, `accentAmber`→`warn`, `accentBlue/Purple/Cyan`→`fg-2`, `borderSubtle`→`line`, `borderStrong`→`line-strong`, `.glass-panel`→`Card` (now real glass)). Put it in MEMORY. `[S]`
- [x] **T1.5** Script the mechanical part of the migration (scratch script, not committed): rewrite alias class names using the T1.4 map. Dry run first and review the diff. `[M]`
- [x] **T1.6** Run the migration per folder, one commit each, and review each one visually: `agents/` · `backtest/` · `discover/` + `markets/` · `intel/` · `symbol/` + `Chart*` · `portfolio/` + `home/` · `app/(app)` pages. Track counts in MEMORY (start: 821 alias uses in 27 files). `[L]` (split across sittings)
  *Accept:* `grep -rE "bgPrimary|textSecondary|accentGreen|glass-panel|..."` returns 0.
- [x] **T1.7** Delete the legacy alias block from `tailwind.config.js` and `globals.css`. `[S]` *Needs:* T1.6
- [x] **T1.8** Lint guards: add an ESLint `no-restricted-imports` rule for `locomotive-scroll`, `gsap/ScrollTrigger` and `gsap/SplitText` outside `components/landing/`, and a `no-restricted-syntax` rule (or grep script in `npm run lint`) that flags hex literals in `className`. `[M]`
- [x] **T1.9** Replace the 69 raw hex values in `.tsx` files with tokens (chart colours read CSS variables). `[M]`

## Phase 2: Primitives (`components/ui/`)

Each primitive comes with all its states, keyboard support and a short usage comment. Build a private gallery page first so every primitive can be checked in one place.

- [x] **T2.1** `/dev/ui` gallery route (rendered in development only, 404 in production) showing every primitive in every state. `[S]`
- [x] **T2.2** `Button` v3.1: white primary, outlined secondary, radius 2, `paper` and `lg` variants, fixed-width loading. Update `ButtonLink`. `[S]`
- [x] **T2.3** `IconButton`, with a type-required `aria-label`. `[S]` *(2026-12-24: no component was needed. Every icon-only button has a name and a 44px target, checked with axe on 22 screens.)*
- [x] **T2.4** `Field`, `Input`, `Textarea`, `Select` v3 (ink-2 fill, control border, 16px text on phone, error wiring). `[M]` *(2026-12-24: `ui/Field` and `ui/Select`. The only text area is the Ask Polaris box, 16px on a phone.)*
- [x] **T2.5** `Segmented` (radiogroup semantics, arrow keys). `[M]` *(2026-10-28: capsule chips that wrap on phone. Older inline groups in TopMovers, ChartPanel and BacktestSection not migrated yet.)*
- [x] ~~**T2.6** `Switch` with a text state. `[S]`~~ *(closed 2026-12-24: nothing in the app is an on or off setting. Build it with the first one.)*
- [x] **T2.7** `Card` and `Panel` on `glass-1` (radius 16, header slot with `text-micro` label, flush-table body, `tone` prop for semantic tints). `[M]`
- [x] **T2.8** `Tabs` v3: URL-synced option, sliding underline, horizontal scroll on phone. `[M]` *(2026-12-24: one white underline that slides, and the current tab scrolls into view on a phone.)*
- [x] **T2.9** `Dialog` v3 (radius 14, overlay shadow, scrim, focus trap and return). `[M]` *(2026-12-24: two dialogs on one page each have their own name now.)*
- [x] **T2.10** `Sheet`: right panel on `lg`+, bottom sheet with a handle on phone; focus management; Escape; reduced-motion aware. `[L]`
- [x] **T2.11** `Popover`, `Menu` and `Tooltip` (positioning, Escape, outside click, APG menu keys). `[L]`
- [x] **T2.12** `Badge`/`Chip`, ~~`ModeBadge`~~ (done with T3.4), ~~`SyncBadge`~~ (done with T4.14). `[S]` *(2026-12-24: `.pill`, `DataChip` and `Tone`.)*
- [x] **T2.13** `Figure` and `StatStrip`. `[S]` *(2026-12-24: the hero number and the row of figures are styles on a `dl`, not components.)*
- [x] **T2.14** `Price` with tick flash and throttled `aria-live`; `Change` v3 (true minus, arrow, absolute and/or percent). `[M]` *(2026-12-24: `ui/Price` and `ui/Change`. A price flashes when it moves, and only the header’s price is read out.)*
- [x] **T2.15** `ProvenanceChip` (hover on pointer, inline on touch, amber when stale). `[M]` *(2026-12-24: `DataChip` in `ui/States`, amber when the price is old. A real total in two currencies shows its exchange rate and age.)*
- [x] **T2.16** `DataTable`: sortable headers with `aria-sort`, sticky header and first column, compact density on `lg`+, card list under 768px, built-in loading/empty/error rows. `[L]` *(2026-12-24: as parts instead of one component: `ui/SortHeader`, a Sort by picker for phones, and `lib/sort.ts`, which keeps the order in the address. Used in both holdings tables, Screens and Watchlists. Sticky headers and a compact density were not built.)*
- [x] **T2.17** `Sparkline` v3 (moved from `discover/` to `ui/`, `aria-label` summary). `[S]` *(2026-12-24: `ui/Sparkline`.)*
- [x] **T2.18** `Allocation` stacked bar + legend table. `[M]` *(2026-12-24: `ui/Allocation`, with the sums in `lib/allocation.ts`.)*
- [x] **T2.19** `Skeleton`, `EmptyState`, `ErrorState`, `Banner`, `Disclaimer` v3. `[M]` *(2026-12-24: `ui/States`, the broker notices on Portfolio and Home, and one disclaimer in `lib/legal.ts`.)*
- [x] **T2.20** `Toast` v3 (position per breakpoint, undo, `role="status"`). `[S]` *(2026-12-24: bottom left on a laptop, under the top bar on a phone. Messages wait their turn (`lib/toasts.ts`).)*
- [x] **T2.21** `lib/format.ts`: confirm INR `en-IN` and USD formatting, ISO code when different from base, `Unavailable` for null. Add tests for each case. `[M]` *(2026-12-24: every number goes through `lib/format.ts`, with tests.)*

## Phase 3: Shell

- [x] **T3.1** `Sidebar` (`lg`+): nav groups, active state (ink-3 + bar + text), collapse to a 64px rail with tooltips, collapse state saved per user. `[L]` *Needs:* T2.11
- [x] **T3.2** `TopBar`: title/breadcrumb, search trigger, alerts bell with count, user menu (Clerk `UserButton` themed). `[M]` *(2026-12-24: the bar is for phones and tablets. On a laptop the sidebar has search, alerts and the account.)*
- [x] **T3.3** `BottomTabs` (under `lg`): Home, Markets, Search, Portfolio, More; safe-area padding; "More" opens a sheet with News, Watchlists, Alerts, Settings. `[M]` *Needs:* T2.10
- [x] **T3.4** `PortfolioSwitcher`: grouped list (All real, real accounts, paper portfolios) with ModeBadge; writes `?p=`. `[M]` `[BE]` (`kind` on `/api/accounts`)
- [x] **T3.5** Rebuild `AppShell` from T3.1–T3.4; skip link stays; footer disclaimer. Remove the old top nav. `[M]`
- [x] **T3.6** `CommandPalette` v3 styling + "Go to" entries for the new routes + "Add to watchlist" action. `[M]` *(2026-12-24: search finds the 17 pages too, in a Go to group (`lib/pages.ts`).)*
- [x] **T3.7** Route-level `loading.tsx` and `error.tsx` for `(app)` using the shell skeleton and `ErrorState`. `[S]` *(2026-12-24: `loading.tsx` too, inside the shell.)*
- [x] **T3.8** The sidebar in a short window: the links get less tall, and then the list scrolls, so the account button never leaves the panel. `[S]` *(2026-12-24)*

## Phase 4: Screens

### Home (market pulse)
- [x] **T4.1** Indices strip (India and US indices, session dots, horizontal scroll on phone). `[M]` `[BE]` pulse
- [x] **T4.2** Breadth bar and sector heat table with India/US segmented control. `[M]` `[BE]` pulse
- [x] **T4.3** Movers table (Gainers, Losers, Volume) reusing `DataTable`. `[M]` *(2026-12-24: Home shows the five biggest moves, and Markets has Biggest gains and Biggest falls. Most traded is T4.39.)*
- [x] **T4.4** "Your day" column: real net worth Figure, paper P&L today (blue), triggered alerts, top 8 watchlist rows. `[M]` *(2026-12-24: done another way in T11.4. The real total sits beside the sky, and the first 5 watchlist rows sit under it. Paper money is one link away, never beside real money. Triggered alerts are the number in the navigation.)*
- [x] ~~**T4.5** News on holdings and watchlist (tone-tagged), 5 items + "All news". `[S]`~~ *(closed 2026-12-24: News has a For you tab instead (T4.30), and Home stays about the day.)*
- [x] **T4.6** Assemble the Home layout per `DESIGN.md` §9.1 with phone ordering; all data states. `[M]` *(2026-12-24: done as the night sky, T11.4.)*

### Portfolio
- [x] **T4.7** Portfolio header: switcher, ModeBadge, SyncBadge or "New paper order", Figure + StatStrip. Paper gets the blue top rule. `[M]` *(2026-12-24: New paper order opens a search, then the order ticket on that symbol (`/s/<symbol>?order=1`).)*
- [x] **T4.8** Holdings table: currency per row, converted value in base currency, day and total change, weight; real rows have no trade actions. `[L]` `[BE]` holdings
- [x] **T4.9** "All real" consolidated view: sums real accounts only, FX provenance chip. `[M]` `[BE]` fx *(2026-12-24: a chip such as "1 USD = ₹84.92, 5m ago" beside the total. `/holdings` sends the rate.)*
- [x] **T4.10** Performance tab: TWR/XIRR toggle with a one-line explainer, period Segmented, chart vs benchmark. `[L]` `[BE]` performance
- [x] **T4.11** Allocation tab: by asset class, sector, currency and account (Allocation component). `[M]` *(2026-12-24: by asset class, sector, currency and account. What isn’t known is said, never guessed.)*
- [x] **T4.12** Restyle Risk, Activity and Journal tabs on v3 primitives (no behaviour change). `[M]` *(2026-12-24: Activity, Risk and Journal are on glass, in plain words with the finance term beside them.)*
- [x] **T4.13** Paper order ticket on `Sheet`: books only into paper, shows risk and stop before the button, blue primary, disclaimer. `[L]` *(2026-12-24: `OrderTicket` in a `Sheet`. If the reply gets lost, sending again uses the same id.)*

### Brokers and settings
- [x] **T4.14** Settings → Brokers: list connections with SyncBadge, "Connect Zerodha", "Connect Upstox", Sync now, Disconnect (typed confirm), scopes shown. `[L]` `[BE]` brokers
- [x] **T4.15** `/settings/brokers/callback`: success, cancelled and error states, then return to Brokers. `[S]` `[BE]`
- [x] **T4.15a** Bring-your-own broker keys (2026-10-20). Every broker uses the user's own developer app or read-only token; nothing per broker is on the server (only `BROKER_TOKEN_KEY`). `[L]` `[BE]` brokers
  - [x] Connect form for every broker: the app's fields, a help link to the broker's developer console, the exact Redirect URL with Copy.
  - [x] "Keep this connection" picker, like a GitHub token's expiration: this browser session, until today's broker session ends, 7/30/90 days, or a custom date (max 90). Enforced server side inside the sealed cookie.
  - [x] One-click Reconnect reuses the saved app keys; the row shows when the broker session ends and how long the keys are kept.
  - [x] Disconnect forgets the token and keys at once and logs out at the broker.
  - [x] BFF cookies narrowed to `Path=/api/backend; SameSite=Strict`; browser-session cookies when the user picks "this session".
  - [x] Dhan moved from the partner flow to the individual API-key consent flow (client ID, API key, secret).
  - [x] Verified locally (2026-10-20): real Zerodha login → callback → connected, holdings and watchlist load, with `SameSite=Strict`. Kite's Redirect URL must be the full callback path, not the site root.
  - [ ] Same check on the Vercel deploy (set `BROKER_TOKEN_KEY`, `FLINT_API_URL`, and the Vercel origin in `AUTHORIZED_PARTIES`). `[S]`
  - [ ] Verify each other broker's login once with a real developer app (Upstox, FYERS, Angel One, Dhan). `[M]`
- [x] **T4.16** "Needs reconnect" amber `Banner` on Portfolio and Home when any broker needs attention. Reconnect is one click (saved keys). `[S]` *(2026-12-24: on Portfolio and on Home.)*
- [ ] **T4.17** Settings → Preferences: base currency (INR/USD), density, reduced-motion override. Restyle Profile, Security and Data and privacy sections. `[M]` *(2026-12-24: the currency, risk and markets are done, and so are the other sections. Density and a reduced-motion switch are not built. The app already follows the device’s own reduced-motion setting. *Needs:* the owner’s yes to drop both.)*

### Symbol
- [x] **T4.18** Symbol header v3 (Price, Change, session, ProvenanceChip, watchlist toggle, Paper trade button). `[M]` *(2026-12-24: the session line knows exchange holidays, and nothing moves when the price arrives.)*
- [x] **T4.19** Overview layout (chart 8 cols, plan KeyValueList 4 cols); chart theme reads CSS variables. `[M]` *(2026-12-24: every chart colour is a token.)*
- [x] **T4.20** Restyle AI Desk panels on Card/Panel/Badge; sources and "Model unavailable" states. `[L]` *(2026-12-24: with the headlines a run was written from, and what it had no data for.)*
- [x] **T4.21** Restyle Backtest lab and results; permanent amber In-sample badge. `[M]` *(2026-11-03: setup card, report and chart. The Robustness and Optimizer panels keep their v3 internals.)*
- [x] **T4.22** Restyle Fundamentals and News tabs. `[M]` *(2026-12-24: Fundamentals, Deep Dive, News, and the backtest’s own words.)*

### Markets
- [x] **T4.23** Markets layout: tabs + India/US Segmented in the URL. `[S]` *(2026-10-28: one universe picker in `?u=`, carried by the tabs, instead of India/US.)*
- [x] **T4.24** Restyle Overview, Movers, Ideas, Levels and Screens on DataTable/Card; not-advice line stays. `[L]` *(2026-10-28, on `MoverTable` until T2.16 exists.)*
- [x] **T4.35** Bond ETFs universe (US Treasury, credit, muni and NSE gilt ETFs) so the Overview's Bonds choice works. `[S]` `[BE]`
- [x] **T4.36** More screens modelled on chartink's popular scans, close-only. `[M]` `[BE]`
- [ ] **T4.37** Candle-pattern screens (NR7, inside bar, engulfing). Needs daily OHLC for every symbol, one upstream call each. `[M]` `[BE]` *(2026-12-24: left in the backlog. One Yahoo call for each stock would hold the queue for minutes, so it needs T8.4 or T8.5 first.)*

### Watchlists and alerts (new)
- [x] **T4.25** `/watchlists` (add it to `MORE` in `AppShell.tsx`): list rail (create, rename, delete with undo) + table with sparklines; phone shows lists as a Segmented/Select. `[L]`
- [x] **T4.26** Add/remove from watchlist via the symbol header and palette. `[S]`
- [x] **T4.27** `/alerts` list (add it to `MORE` in `AppShell.tsx`): Active, Triggered, Paused tabs. `[M]` `[BE]` alerts
- [x] **T4.28** Create/edit alert sheet: price cross and % move first; validation; "checked every 60s, delayed data" note. `[M]` `[BE]` alerts
- [x] **T4.34** Alerts from the chart: right-click a price for "Add alert at", Add alert button, active alerts as dashed lines; `/alerts` as Scheduled and Triggered. `[M]`
- [x] **T4.38** Drag an alert line on the chart to move its level. `[M]` *(2026-12-24: with a mouse or a pen. It saves on release, with Undo, and stops one step short of the latest price. A finger scrolls the page.)*
- [ ] **T4.39** Most traded list in Movers. It needs volume for every stock, 25 Yahoo calls that hold the shared queue for about 40 seconds, so it waits for T8.4 or T8.5. `[S]` `[BE]`
- [x] **T4.29** Alerts bell count + triggered list popover in the TopBar. `[S]` `[BE]` *(2026-12-24: the popover is on the phone’s bell. On a laptop the count is in the sidebar, next to Alerts.)*

### News, onboarding, auth
- [x] **T4.30** News page: For you / Markets tabs, tone tags, source and time, filters. `[M]` *(2026-12-24: For you covers up to 10 companies you hold or follow, largest holdings first. The tone is a word, not a score.)*
- [x] **T4.31** Onboarding v3: base currency, markets (India, US), risk per trade, starting paper balance, optional "Connect a broker" step (skippable). `[L]` *(2026-12-24: three steps. Connecting a broker isn’t one of them. Home asks for it on the first visit instead.)*
- [x] **T4.32** Clerk sign-in and sign-up pages framed in the brand register (dark, wordmark, disclaimer). `[S]` *(2026-12-24: the disclaimer is there too. The form’s title still says "My Application", which only the Clerk dashboard can change.)*
- [x] **T4.33** Legal pages restyled (prose width, headings). `[S]` *(2026-12-24: both pages, with the one you’re on underlined.)*

## Phase 5: Landing page (brand register)

- [x] **T5.1** Landing skeleton in the dark system: all 9 sections from `DESIGN.md` §9.6 as static markup with final copy, no motion. Remove `landing.css` print styles. `[L]`
- [x] **T5.2** Hero glass card stack (allocation, portfolio value + sparkline, drift/stop alert) over the brand light field, built from real components with fixture data in `components/landing/fixtures.ts`, labelled "Sample data". Contrast-check each card at its brightest backdrop point. `[L]` *Needs:* T4.6, T4.7
- [x] **T5.3** `LandingMotion` v3: Locomotive v5 on the GSAP ticker, reduced-motion bypass, refresh after fonts and images. `[M]`
- [x] **T5.4** Hero motion: headline line split, product frame rise and scale on scroll. `[M]`
- [x] **T5.5** Scroll-linked indices tape. `[S]`
- [x] **T5.6** Pinned 1: Real ↔ Paper scrub. `[L]`
- [x] **T5.7** Pinned 2: chart draw + plan lines sequence. `[L]`
- [x] **T5.8** AI desk stagger, risk count-ups (once), trust list fade. `[M]`
- [x] **T5.9** Nav background on scroll, anchor links through Locomotive `scrollTo`, focus management for skip links. `[S]`
- [x] **T5.10** Landing QA: reduced motion shows a finished static page; no-JS shows all content; 360px has no horizontal scroll; LCP < 2.5s; JS < 250 KB gzip. `[M]` *(2026-12-24: on a slow phone, 1.6 Mbps with the processor four times slower, the first paint comes at 0.8 s, the headline is readable at 1.9 s and the button at 2.3 s. Chrome reports no LCP for text that fades in, so this was timed by its opacity. Without JavaScript everything shows. First load 246 KB gzip.)*
- [x] **T5.11** Delete the unused print-landing code and any orphaned assets. `[S]`
- [x] ~~**T5.12** (Optional) ThreeUI 3D trial: check the licence, prototype *Advanced Glass Material* or *Liquid Form* in greyscale behind the hero, and compare side by side with the CSS light field. Adopt only if it wins and fits the +150 KB budget (`DESIGN.md` §5.1). `[L]`~~ *(closed 2026-12-24: replaced by the star background, T11.6.)*

## Phase 6: Cleanup

- [x] **T6.1** Remove components made unused by the rebuild (`MarketsTabs`, old `PageHeader` if replaced, old discover `Sparkline`). `[S]` *(2026-12-24: `MarketsTabs` and `PageHeader` are still used. `Sparkline` moved to `ui/`.)*
- [x] **T6.2** Drop `.glass-panel`, `.hover-lift` and `.label` utilities once unused. `[S]` *(2026-12-24: also `.bloom` and `.font-mono`.)*
- [x] **T6.3** Check the dependency list and remove anything unused. `[S]` *(2026-12-24: every package is used.)*

## Phase 7: Quality

- [x] **T7.1** Contrast audit of every screen against `DESIGN.md` §10 (automated with axe in the browser). `[M]` *(2026-12-24: 22 screens at 390 and 1440, the desk while it runs, and the backtest after a run. Text over glass was measured from pictures, because axe can’t.)*
- [x] **T7.2** Keyboard pass per screen: tab order, focus visible and not obscured, overlays return focus. `[M]` *(2026-12-24: 22 screens at 390 and 1440. Every stop shows a ring, none hides under a bar, and there is no trap. Wide tables can be scrolled from the keyboard. The chart’s drawing tools are T7.8.)*
- [x] **T7.3** Phone pass at 360px on every route (thumb reach, 44px targets, no horizontal scroll). `[M]` *(2026-12-24: 26 pages at 360, 768, 1024 and 1440 in a desktop browser. None scrolls sideways, and controls are at least 44px, apart from the ones Clerk draws. A real phone is T10.23.)*
- [x] **T7.4** Performance pass against `ARCHITECTURE.md` §10 budgets; dynamic-import offenders. `[M]` *(2026-12-24: the largest route, the stock page, loads 173 KB beyond the framework, and its heavy tabs load when they’re opened. Pages no longer jump while they load. Layout shift was up to 0.71 on the stock page and is under 0.1 on every screen.)*
- [ ] **T7.5** Propose an E2E harness (Playwright) covering sign-in, switch portfolio, place a paper order, create an alert. Ask before adding the dependency. `[S]`
- [ ] **T7.6** Update `PRODUCT.md` and `CLAUDE.md` if anything drifted during the build. `[S]` *(2026-12-24: `PRODUCT.md` done. `CLAUDE.md` still describes v3.2 with sharp 2px controls, owner call.)*
- [x] **T7.7** Empty values read "Unavailable" (RULES §8), not the "–" placeholder in `lib/format` and 47 call sites. `[M]` *(2026-12-24)*
- [ ] **T7.8** Arrow keys in the chart’s drawing toolbar, and a way to draw from the keyboard. `[M]`

## Phase 8: Speed and AI (agreed 2026-10-28)

- [x] **T8.1** AI desk: fail fast on quota, stop when no analyst files, local model first (`OMNIROUTE_PRIMARY`), model part shared per symbol per day. `[BE]` `[M]`
- [x] **T8.2** Deep Dive: saved teardown shows on open with its date, rewrite only when not today's, new copy. `[BE]` `[S]`
- [x] **T8.3** Apply migration `0006_research_runs.sql` to the branch local dev should use (owner call: `.env` points at production). Until then nothing is saved. `[S]` *(2026-11-03: applied to production with 0007, owner approved.)*
- [ ] **T8.4** Shared market cache in Neon behind `data_source._cache_get` / `_cache_put`, so a serverless start isn't a cold cache. `[BE]` `[M]`
- [ ] **T8.5** Movers board built by a scheduled job (`/internal/jobs/movers`, secret header, cron-job.org every 5 min in NSE hours), read as one row; drop the warming and batch-count UI. `[BE]` `[L]`
- [x] **T8.6** Shared client cache inside `useApi.ts`: one request per path, last data shown on return, quiet refresh. `[M]`
- [x] **T8.7** One quotes request for watchlist rows (`/api/quotes?symbols=`) instead of one per row. `[BE]` `[M]`
- [ ] **T8.8** Strategies from *151 Trading Strategies*: three moving averages (3.13), pivot support and resistance (3.14), channel mean reversion (3.15), time-series momentum (3.1/10.4), short-term reversal (10.3). `[BE]` `[M]`

## Phase 9: Owner review (2026-11-03)

- [x] **T9.1** Desk debate is one exchange: strength opens, caution answers. The 1 to 4 rounds picker goes (rounds repeated round 1). `[BE]` `[S]`
- [x] **T9.2** Desk progress panel while it works: steps with status, elapsed time, which analysts have filed; skeletons where output will land. `[M]`
- [x] **T9.3** Deep Dive reads fresh data: company profile from yfinance, dated headlines with outlets, every section kept. `[BE]` `[M]`
- [x] **T9.4** Deep Dive layout: the one-liner first, sections grouped for reading, sources listed, a writing state with elapsed time. `[M]`
- [x] **T9.5** Chart fills its card on the symbol Overview (no empty band under it). `[S]`
- [x] **T9.6** Landing section for Ask Polaris (it reads the symbol on screen and your paper portfolio). `[S]`
- [x] **T9.7** Ask Polaris keeps a chat history per user: saved conversations, reopen, delete. `[BE]` `[M]`
- [x] **T9.8** Movers board fills in quietly: no warming, exclusion or coverage notes, a spinner while it scans. `[S]`
- [x] **T9.9** Ask Polaris like a chat app: icon buttons (chats pane, new chat), a left chats pane grouped by day with generated titles and start times. `[BE]` `[M]`
- [x] **T9.10** Speed checklist pass: Home polls each market pulse once, the first `/api/me` is reused from the server, Gemini and `serverGet` get timeouts, the alerts check is one UPDATE, functions run in the database's region (`cle1`), the landing video loads only when it plays and its poster is WebP. `[BE]` `[S]`
- [x] **T9.11** Ask Polaris streams its reply as the model writes it (SSE); the Gemini fallback only before the first piece; the turn is saved once complete. `[BE]` `[M]`
- [x] **T9.12** Instant toggles: watchlist add and remove, alert pause, resume, re-arm and delete show at once through the shared cache and roll back on failure. `[S]`
- [x] **T9.13** Onboarding gate in the browser too: when the layout couldn't read the profile, an unfinished onboarding still redirects. `[S]`

## Phase 10: Safe and reliable (agreed 2026-12-24)

Before inviting anyone. Everything here is fixed test first where a test can show it. The reasons are in `MEMORY.md`.

### Done
- [x] **T10.1** Tests can never reach production: they run on a throwaway Postgres with no internet, and the same checks run on every push in both repos. `[BE]` `[M]`
- [x] **T10.2** Money is never guessed: no assumed currency, one exchange-rate rule, London prices in pounds instead of pence, and performance is refused (503) when past prices are missing. `[BE]` `[L]`
- [x] **T10.3** A price source going down doesn't take the app with it: one call shared by everyone waiting, a pause after repeated failures, the last good answer marked stale, and a 503 when there's nothing to show. `[BE]` `[L]`
- [x] **T10.4** AI answers always end: 240 s at most, a cut-off answer says so and offers Ask again, and daily limits live in the database (migration 0008). `[BE]` `[L]`
- [x] **T10.5** Database: dropped connections are tried again, `/api/health/ready` checks the database and its migrations, and `python -m db.migrate` asks for the host name first. `[BE]` `[M]`
- [x] **T10.6** Honest backtests: averages are warm when a training, test or held-back period starts, trailing stops use only what was known, and buy and hold pays costs too. `[BE]` `[L]`
- [x] **T10.7** The landing page opens at once and the live prices follow. In a local test with an API that takes 4 s, the first byte went from 4.11 s to 0.034 s. The API builds its answer with 2 Yahoo calls, and the CDN keeps the last whole one. `[BE]` `[M]`
- [x] **T10.8** Next.js 16.5.3 (security fixes), and broker login values never reach a server other than ours. `[S]`
- [x] **T10.9** Every screen says what happened: old numbers stay with their time, an outage never looks like an empty portfolio, and a crashed page keeps the navigation. `[L]`
- [x] **T10.10** A paper order can't land twice: retrying after a lost reply sends the same id. `[S]`
- [x] **T10.11** Order ticket follows the plan: size from the latest price and stop, an empty stop when the plan is short or its stop is already passed. `[M]`
- [x] **T10.12** Alerts: symbol search, currency, Undo after deleting, and keyboard focus that stays put. `[M]`
- [x] **T10.13** Ask Polaris is a real dialog on phones, shows headings and lists, and suggests questions for the screen you're on. `[M]`
- [x] **T10.14** Every claim on the landing, FAQ, privacy and settings pages checked against the code. `[M]`

### Open
- [ ] **T10.15** Error monitoring and an uptime check on `/api/health/ready`. Needs the owner to choose a service. `[BE]` `[S]`
- [ ] **T10.16** Alerts while the app is closed: a scheduled check plus a way to reach people. Needs a scheduler and a channel (email, Telegram or push). `[BE]` `[L]`
- [ ] **T10.17** Splits, bonuses and dividends on paper positions. Today a split looks like a loss. `[BE]` `[L]`
- [x] **T10.18** Undo of a deleted alert that brings back its date, starting price and history. Needs a delete the API can reverse. `[BE]` `[S]` *(2026-12-24: nothing is deleted while Undo is on screen, so Undo keeps the date, starting price and history without help from the API (`lib/deletes.ts`).)*
- [ ] **T10.19** One real login with each broker (T4.15a lists them), plus Binance from the deployed region, which may refuse US servers. `[S]`
- [ ] **T10.20** A set of test questions for the AI, so a model change can be judged before it ships. `[BE]` `[M]`
- [ ] **T10.21** Take down a shared Deep Dive from the app (today it's one SQL command, in the backend README). `[BE]` `[S]`
- [x] **T10.22** Number formatting in about 25 component lines still uses `toFixed` instead of `lib/format.ts` (RULES §8). `[S]` *(2026-12-24)*
- [ ] **T10.23** Try the app on a real phone, with a screen reader, and signed in against the deployed API. `[M]`
- [x] **T10.24** Sign-in on a company network that puts its own certificate on Clerk's address. `[S]` *(2026-12-25: `next.config.ts`, in development only)*

## Phase 11: Home as a night sky (agreed 2026-12-24)

The owner picked "Sky plus one sentence" from three mock-ups, tried a sample, and said to go ahead.

- [x] **T11.1** A working sample at `/dev/sky` (development only, made-up figures, taken out again in T11.4): six situations, moving prices, a card for each star, keyboard and reduced motion. The maths and the sentence are in `lib/sky.ts`, with tests. `[L]`
- [x] **T11.2** The owner tries the sample and says what to change. `[S]` *(2026-12-24: nothing to change.)*
- [x] **T11.3** What the real page needs from the API: a company name, sector and industry for each holding (`/api/companies`), and one list with today's move for every NIFTY 500 stock (`/api/markets/moves`). The landing answer carries 12 companies too, for the stars planned below its hero. `[BE]` `[M]`
- [x] **T11.4** The real Home: the sky with real holdings, and what it shows on a first visit, with paper money only, after a broker session ends, in an outage, with old prices, when the market is closed, and without an exchange rate. Decide where today's sections go. `[L]` *Needs:* T11.2, T11.3
- [ ] **T11.5** Delete `components/home/IndicesStrip.tsx`, `TopMovers.tsx` and `Watchlist.tsx`, which nothing uses any more. *Needs:* the owner's yes. `[S]`
- [x] **T11.6** A new 4K background for the landing hero, with the stars below it: `HeroBackground.tsx`, `LandingSky.tsx`, and the renderer in `hero-video/still-point`. `[M]` *(2026-12-24: the owner picked "Still point" in the grain of "Two currents".)*
- [ ] **T11.8** Delete `public/hero/hero.mp4` and `poster.webp`, which nothing uses any more. *Needs:* the owner's yes. `[S]`
- [ ] **T11.9** A way to pause the landing's moving background. WCAG 2.2.2 (level A) asks for one when something moves by itself for more than 5 seconds, and `DESIGN.md` §10 makes WCAG 2.2 AA a gate. The old loop had none either. *Needs:* the owner's yes to a small button in the hero. `[S]`

## Phase 13: Learn (agreed 2026-12-24)

Short lessons, each built around one small game, open to everyone without an invite. The owner saw a playable lesson and a map of 14 and said to start with it.

- [x] **T13.1** The pieces every lesson shares (your star and how it's dragged, the faint sky, the slider, the glass panel, the notes) and the first lesson, "How borrowing breaks a fund". `[M]` *(2026-12-24)*
- [x] **T13.2** `/learn`: the map of lessons as a night sky, the same as a list, and what each star means. Open without an account, and inside the app's own frame when signed in. `[L]` *(2026-12-24)*
- [x] **T13.3** `/learn/[lesson]`: the game, videos that play in the page, Reddit threads, and finishing a lesson. Progress is kept in the browser. `[L]` *(2026-12-24)*
- [x] **T13.4** Five more lessons: fees, bets on a rise and a fall, big orders, foreign money in India, and reading a fund's filing. `[L]` *(2026-12-24)*
- [x] **T13.5** "Because of what you own": the lessons that fit a signed-in person's holdings. `[M]` *(2026-12-24)*
- [ ] **T13.6** Videos in order of views, from YouTube's own API. *Needs:* a free key from the owner. `[S]`
- [x] **T13.7** Checks: widths, keyboard, touch, screen reader names, reduced motion, first load, and a production build with the security policy on. `[M]` *(2026-12-24, in Chrome only)*
- [ ] **T13.8** A way into Learn from the landing page. *Needs:* the owner's yes, because the landing page is approved as it is. `[S]`
- [ ] **T13.9** The other 22 lessons on the map. The owner said yes on 2026-12-27. `[L]` *(2026-12-28: 19 are in. They are what a share is, how a price is made, what rising prices do to cash, spot the scam, why own more than one thing, what a bond is, what an index measures, all at once or a little each month, what the rupee does to US shares, profit is not cash, why “3 times the market” is not, what an option is, how a safe bank runs out of cash, a new listing’s first week, what happened with GameStop, when a safe trade goes wrong, borrowing in a cheap currency, why index funds must buy, and when insiders trade.)*
- [ ] **T13.10** Open every subreddit and thread under the lessons and in "More places to learn" once, and watch the first video of "Reading a fund's filing" and the three videos of each new lesson. Reddit doesn't let programs in, so nobody has checked them on the site. *Needs:* the owner. `[S]`

## Phases 14 and 15: Institutions, and Your fund

Built from 24 to 27 December 2026, and not open yet. Their tasks are in `frontend/src/paid/LOG.md`, which stays on the owner’s computer.

## Phase 16: Outside the app

- [x] **T16.1** A system design page for the owner's portfolio: how Polaris answers 45 people with one call, with the numbers measured before and after. It never goes into the app. `[M]` *(2026-12-24: one HTML file in the owner's Downloads folder, `polaris-system-design`.)*

## Phase 17: More of everything, and a waitlist (owner, 2026-12-25 and 2026-12-27)

Institutions, Your fund, and Learn grow. They stay on the owner’s computer until they open, and everybody else gets a sneak peek and a waitlist.

- [x] **T17.1** The plan, and what each part grows into. `[M]` *(2026-12-25)*
- [x] **T17.2** The lock. The code of what isn’t open yet moves to folders that Git leaves out. The owner gets in with an access key and a password. Everybody else keeps the menu links and sees a sneak peek with a button to join the waitlist, without a price. `[BE+FE]` `[L]` *(2026-12-27)*
- [ ] **T17.3** Learn: several subreddits and other places to learn in every lesson, then more lessons (with T13.9). Two lessons stay open to everyone, "What 2 and 20 really costs" and "Who moves India's market". `[L]` *(2026-12-25: each lesson has 4 to 6 subreddits, 25 other places to learn stand below the map, and the map has room for 30 lessons. Two are new, "Why a 50% fall needs a 100% rise" and "Luck or skill". The other 22 are T13.9.)*
- [ ] **T17.4** and **T17.5** More stories in Your fund, and more parts in Institutions. Their tasks are in `frontend/src/paid/LOG.md`.
- [x] **T17.6** "Careful talk about…" under three lessons now reads "People talk carefully about…". `[S]` *(2026-12-25)*
- [x] **T17.7** “Big money” is called Institutions now. Its tabs are Ownership, Order book, FII and DII, Short interest, and Global flows. `[FE+BE]` `[S]` *(2026-12-27)*
- [x] **T17.8** A clearer night sky for the landing page and Home. People found the first one confusing. `[M]` *(2026-12-27: Horizon, the owner’s pick from four drawings of the same day. Every star starts the day on a line, climbs when its price rises, and sinks when it falls.)*
- [x] **T17.11** In Safari the large headlines of the landing page were invisible, the first one included. Each line has its own piece of the silver now. `[S]` *(2026-12-27)*
- [x] **T17.10** With larger text set in the browser, the side menu covered the first letters of a page. The room beside it now grows with it. `[S]` *(2026-12-27)*

## Backlog: to explore (owner, 2026-12-24)

None of these is for now. Each starts with something to look at or read, and nothing goes into the app before the owner says so.

- [x] **T11.7** The landing mix. A look to try outside the app: as you scroll from the landing hero to the second screen, the stars at the bottom gather into the waves of "Two currents", and the waves flow from left to right with the scroll. The owner wants to see how it looks before anything is added, and to be told when work on it starts. `[L]` *(2026-12-25: shown to the owner on a separate page, `polaris-looks` in their Downloads folder. Waits for their verdict.)* *(Later that day: the owner liked it and drew a new version. After three tries they dropped the drawn version, Flow: "this is bad ignore it the first one is better". The first look is the one they want, and they asked to see it on the real landing page. A preview copy of the app shows it there with the glass and the day and night switch. Waits for their verdict.)* *(Closed 2026-12-25: the owner saw it on the page and keeps the background it has now. The stars and waves went to them as a 4K, 60 fps, 30 second video, `polaris-videos/stars-and-waves-4k-30s.mp4` in their Downloads folder.)*
- [x] **T12.1** Explore the NSE MCP servers for the app. Say who runs each one, what data it gives, how fresh it is, what it costs, and what its terms allow. Say where it would help, such as Ask Polaris. `[BE]` `[S]` *(2026-12-25: done. NSE’s two official servers have prices and corporate actions, but no FII, DII, shareholding, or deals. Polaris takes Indian money from what SEBI and the RBI publish once a month instead.)*
- [ ] **T12.2** Liquid glass that moves. The owner's reference is a video, `day-night.mp4` in their Downloads folder: a clear glass switch whose knob stretches as it slides and bends the light behind it. Try it on things that already float above the page, such as a switch between real and paper money, the tabs, and the menu bar on a phone. Keep it off tables and numbers, because text over moving glass is hard to read. Chrome and Edge can bend the light for real. Safari and Firefox get the same shape and movement with a blur, unless they've caught up by then. Under reduced motion it switches at once. One sample first, then the rest. `[M]` *(2026-12-25: sample on the same page, a real and paper switch, tabs, and a phone menu. Waits for their verdict.)* *(Later that day: the owner wants every button and card in the glass of the day and night switch. Sample in the Cards section of the same page. Not in the app yet.)* *(2026-12-25: the glass is on the landing page’s cards and buttons, dark only, scoped to `.landing-glass`. `GlassLens.tsx` cuts the lenses. The signed-in app and the sliding switches wait for the owner.)*
- [x] **T12.3** A light mode, with the day and night switch from the same video, where the sun turns into an eclipse and then the moon. The app is dark only, so today the switch would have nothing to do. A light mode needs a second set of every colour, the star pages and charts drawn again for a light background, and all contrast checks. *Needs:* the owner's yes, because DESIGN.md and PRD §III.5 say dark only. `[L]` *(2026-12-25: sample on the same page, the switch and a sketch of Home in light colours. The app is unchanged.)* *(Closed 2026-12-25, not built: the owner saw day mode on the landing page and said it doesn’t work for this kind of site. Polaris stays dark only, and there’s no switch.)*
