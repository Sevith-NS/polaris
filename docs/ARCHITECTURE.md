# Polaris Frontend Architecture

**Status:** Current. What isn't built yet says so. · **Checked against the code:** 2026-12-24 · **Repo:** `algo-trader-frontend` (this repo holds the web app only)

This file describes how the frontend is built today. Product scope lives in `PRD.md`, visual rules in `DESIGN.md`, coding rules in `RULES.md`. The API has its own documents in the backend repo: `docs/API.md` lists every route, and `README.md` covers running it, deploying it, and keeping it running.

---

## 1. System context

```
 Browser ──HTTPS──▶ Next.js 16 app (Vercel)                     FastAPI backend (separate repo)
   │                  ├─ proxy.ts: Clerk session + strict CSP      ├─ verifies Clerk JWT on every call
   │                  ├─ Server components ── serverGet() ───────▶ ├─ market data (Yahoo, NSE), quant,
   │                  └─ /api/backend/[...path] (BFF) ──────────▶ │  risk, backtests, AI desk (SSE), news
   │                       adds `Authorization: Bearer <Clerk>`    ├─ Neon Postgres (RLS by Clerk user id)
   │                       and the sealed broker cookies           └─ broker connectors, read-only
   └──────── Clerk (hosted auth, MFA, sessions)
```

Rules that follow from this:
- **The browser never talks to the backend directly.** `FLINT_API_URL` is server-only. Client code calls `/api/backend/*` through `src/lib/api.ts`.
- **Auth is checked three times:** `(app)/layout.tsx` calls `auth.protect()`, the BFF refuses requests without a session, and the API verifies the token again.
- **No secrets in the browser** except Clerk's publishable key.
- **Broker keys and tokens live only in the user's browser, sealed.** The API seals the token and the user's own app keys (AES-GCM, bound to the Clerk user), and the BFF keeps them as httpOnly `pb_*` cookies that no script can read. The BFF hands them to the API with each request and writes back what the API returns. Neither server stores them.
- **Broker login values never reach another server.** Brokers send people back with one-time values in the address. `proxy.ts` moves them into the fragment before Clerk sees the address, because browsers never send a fragment.

---

## 2. Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 16 App Router, React 19 | Read `frontend/node_modules/next/dist/docs/` before using an unfamiliar API (see `frontend/AGENTS.md`). |
| Language | TypeScript, `strict: true` | Path alias `@/*` → `src/*` |
| Auth | `@clerk/nextjs` 7 | `clerkMiddleware` in `src/proxy.ts`; themed from tokens in `app/layout.tsx` |
| Styling | Tailwind CSS 3.4 + CSS variables | Tokens in `tailwind.config.js` and `src/app/globals.css`; classes composed with `clsx` |
| Charts | lightweight-charts 5 | Candles, panes, drawings (`lib/drawings.ts`) |
| Motion | GSAP 3 + `@gsap/react`, Locomotive Scroll 5 | Locomotive and ScrollTrigger on the landing page only |
| Tests | `node:test` via `tsx --test "src/**/*.test.ts"` | Pure logic in `src/lib`, the BFF and the proxy, and what shared components render on the server |
| Lint | ESLint 9, `eslint-config-next` core-web-vitals + TS | Zero warnings is the bar |
| CI | GitHub Actions (`.github/workflows`) | Lint, tests, and a production build (which type-checks) on every push. Needs no secrets. |
| Hosting | Vercel | `next build`; every page is dynamic so the CSP nonce reaches scripts. Functions run in `cle1` (Cleveland, AWS us-east-2, set in `frontend/vercel.json`), the region of the API and its Neon database, so the BFF and SSR calls stay in one region. |

---

## 3. Routes

### 3.1 Current

```
Public
  /                         Landing (brand register)
  /request-access           Clerk waitlist: how to ask for an invitation
  /unlock                   The owner’s way into what isn’t open yet (404 without OWNER_KEY, §5.5)
  /sign-in/[[...]]  /sign-up/[[...]]   Clerk
  /legal/privacy  /legal/terms
  /learn                    The map of lessons, or the list (?view=list)
  /learn/[lesson]           One lesson: its game, finishing it, videos (?videos=watched) and threads
Gated (auth.protect)
  /onboarding               First run (base currency, markets, risk, paper balance)
  /(app)/home               Your day: one sentence, what you own is worth, the sky, then the market, a watchlist and the biggest moves
  /(app)/markets            Overview · /movers · /ideas · /levels · /screens   (universe in ?u=)
  /(app)/s/[symbol]         Overview · Plan · AI desk · Backtest · Fundamentals · News
  /(app)/portfolio          Holdings · /performance · /allocation · /activity · /risk · /journal   (?p=<account id>, or ?p=real for every real account)
  /(app)/watchlists         Named lists (the open one in ?list=<id>)
  /(app)/alerts             Scheduled · Triggered
  /(app)/institutions       Ownership · /order-book · /fii-dii · /short-interest · /global-flows   (a sneak peek until they open, §5.5)
  /(app)/fund               Your fund · /[story]   (a sneak peek until it opens, §5.5)
  /(app)/news               For you · Markets   (?tab=)
  /(app)/settings           Account and security · Brokers · Trading preferences · Data and privacy
  /(app)/settings/brokers/callback[/<broker>]   Where a broker sends people back
API
  /api/backend/[...path]    BFF proxy to FastAPI
Development only (404 in production)
  /dev/ui  /dev/shell  /dev/app/[screen]
```

Learn is outside `(app)` because it needs no account. `lib/learn/viewer.ts` decides on the server which frame it gets: the app’s own for somebody signed in, and `PublicFrame` for a visitor or somebody who hasn’t finished setting up.

Performance, Activity, Risk and Journal are for the paper portfolio. A real account is read live from the broker and nothing about it is stored, so it has no history to work from.

URL is the source of truth for tabs, the selected portfolio, the market (India/US) and table sort (`?sort=`), so every view can be deep-linked and the back button works.

---

## 4. Source layout

```
frontend/src/
  app/                    Routes only: page.tsx, layout.tsx, error.tsx, global-error.tsx
    (app)/                Signed-in shell (AppShell, providers, AI assistant)
    api/backend/          BFF route
    globals.css           Tokens as CSS variables + base layer
  components/
    ui/                   Primitives (DESIGN.md §7). No data fetching, no domain words.
    shell/                AppShell (sidebar, phone top bar and bottom tabs), CommandPalette, UserStorage
    landing/              Brand-register sections + LandingMotion (the only Locomotive user)
    <domain>/             agents, alerts, backtest, discover, home, intel, learn, legal, markets, news, portfolio,
                          settings (brokers), sneak-peek, symbol, watchlists
    learn/labs/<lesson>/  Each lesson’s game, loaded only on its own page
  context/                PortfolioContext (selected portfolio, positions)
  lib/                    Data:  api.ts, server-api.ts, useApi.ts, useQuotes.ts, sse.ts
                          Money: format.ts, instrument.ts, sizing.ts, orders.ts, positions.ts, real.ts, allocation.ts, currency.ts
                          Lists: sort.ts, useSort.ts, watchlist.ts, useAlerts.ts, deletes.ts, toasts.ts, pages.ts (search)
                          Rest:  one file per topic (alerts, alertDrag, assistant, brokers, focus, homeSky, legal, news, sessions, sky, chart*)
                          Learn: learn/ (the map in lessons.ts, progress, content/<lesson>.ts, each game’s sums, and other places to learn in places.ts)
                          Lock:  owner.ts (the key and the pass), access.ts (who gets in), sneak-peek.ts (the words and pictures)
                          Tests sit beside each file as *.test.ts
  paid/                   What isn’t open yet. Only on the owner’s computer (§5.5)
  without-paid/           What stands in for it everywhere else
  types/                  API payload types, one file per domain
  proxy.ts                Clerk middleware + CSP
```

Dependency direction is one-way: `app → components/<domain> → components/ui → lib`. `ui` never imports from a domain folder, and `lib` never imports React components.

---

## 5. Data flow

### 5.1 Reads

| Where | How | Notes |
|---|---|---|
| Server component or layout | `serverGet<T>(path)` (`lib/server-api.ts`) | Returns `null` on any failure or after 10 s; the caller decides what an outage means. `cache: 'no-store'`. |
| Client component | `useApi<T>(path, { refreshMs, markets, freshMs })` (`lib/useApi.ts`) | One shared in-memory store keyed by path: one request per path at a time, the last data shown at once when a view returns (quiet refresh), every reader of a path updated together, polls only while the tab is visible, and only every 10 minutes while the markets it's about are closed. A request ends after 60 s. After a failure `data` stays beside `error`, with `updatedAt` for how old it is. With no data to keep, polls are quiet and the error stays on screen until something better arrives. `optimistic(path, update, write)` shows a write at once and rolls back on failure. Cleared when another user signs in. |
| Watchlist rows, stars on Home | `useQuotes(symbols)` (`lib/useQuotes.ts`) | One `/api/quotes` request for a whole list (quote + month of closes), refreshed every minute. Prices missing from an answer are asked for again after 10 seconds (`useAskAgain`). |
| What this person owns | `useHeld()` (`components/portfolio/useHeld.ts`) | Real holdings of every broker, or else paper positions, or else nothing, with what's still on its way or failed. Home, Learn and Institutions use it. |
| Company names and sectors | `useCompanies(symbols)` (`lib/useCompanies.ts`) | One `/api/companies` request for up to 250 symbols, read once a day. |
| Streams | `lib/sse.ts`, `apiStream` (`lib/api.ts`) | AI desk, backtests and Ask Polaris replies (SSE through the BFF). A stream that ends without its last event counts as cut off, never as a finished answer. |

**What the BFF allows.** Paths under `/api/` only, bodies up to 1 MB, and writes only from this origin (`Sec-Fetch-Site` and `Origin`). It ends a request after 45 s, except the routes that are slow on purpose: `ai-chat`, `agents`, `backtest`, `deep-analysis`, `portfolio-analytics` and `holdings-intel`. The host ends those at 300 s. AI answers and backtest sweeps end themselves at 240 s, so people get a sentence instead of a dropped connection.

### 5.2 Writes

`apiPost` / `apiPatch` / `apiDelete` from `lib/api.ts`. Errors arrive as `ApiError` (message, status, code, ref, retryAfter); render them with `errorMessage()`. A delete with Undo waits: `deleteLater` (`lib/deletes.ts`) hides the row at once and sends the request when its message goes, so every reader of a list leaves out `deletedIds`. Messages are shown one at a time from a queue (`lib/toasts.ts`). Deletes that can’t be undone are confirmed first.

### 5.3 Endpoints in use (non-exhaustive)

`/api/me`, `/api/me/onboarding`, `/api/accounts`, `/api/watchlists`, `/api/journal`, `/api/quote`, `/api/chart`, `/api/search`, `/api/movers`, `/api/quant-signals`, `/api/ml-insights`, `/api/portfolio-analytics`, `/api/holdings-intel`, `/api/news`, `/api/news-intel`, `/api/deep-analysis`, `/api/backtest/optimize`, `/api/backtest/walk-forward`, `/api/ai-chat`, plus discover/screens/desk routes.

### 5.4 Backend contracts for v3

The backend's `docs/API.md` is the source for every route. This table keeps the parts the web app leans on. All routes need the Clerk session (through the BFF). A failure is `{error, code, ref, fields?}`, where `error` is a sentence to show, `ref` finds the log line, and `fields` names the parts of the request the API couldn't read. The two repos are released together, the backend first.

| Capability | Contract as built |
|---|---|
| Accounts | `GET /api/accounts` → `{accounts: [{id, name, kind: 'paper' \| 'real', currency, starting_cash (null for real), created_at, broker (null for paper), sync: {connection_id, status, last_synced_at} \| null}]}`. Paper accounts are rows in the database. A real one is a broker connection in this browser, and its id is the connection id. Field is `currency`, not `base_currency`; the user's base currency is `GET /api/me`. |
| Real is read-only | Orders and `/positions` on a real account → **403**. No route can place a real order. |
| Broker connect | Brokers with a login page (Zerodha, Upstox, FYERS, Angel One, Dhan): `POST /api/brokers/{broker}/connect {redirect_uri, app, keep}` with the user's own app keys, or `{connection_id}` to reconnect with the saved ones → the broker's login URL and a one-time state (10 min). The broker sends the **browser** to `/settings/brokers/callback`, which `POST`s the one-time values to `/api/brokers/{broker}/session`. A reused, expired or other user's state is refused. Brokers with a pasted token (Groww, INDmoney, Binance): `POST /api/brokers/{broker}/link {credentials, keep}`. |
| Broker status | `GET /api/brokers` → `{connections: [{id, broker, label, status, kept_until, session_only, token_expires_at, last_error, scopes, ...}], available: [{broker, label, markets, auth, fields, help, help_url, callback_path}], max_keep_days}`. There's no sync to run: holdings are read live each time. `DELETE /api/brokers/{id}` forgets the connection and its keys. Broker sessions end daily (Kite at 06:00 IST), so "needs reconnect" is a normal state. |
| Real holdings | `GET /api/accounts/{id}/holdings` (real only), live from the broker → `{account, as_of, base_currency, holdings[], not_shown[], totals}`. `not_shown` names what the broker lists that Polaris can't read, and `totals.left_out` names holdings without a price. A total with nothing to add up is null. An ended broker session → **409 `code: needs_reconnect`**. Money fields are strings. |
| FX | `GET /api/fx?pair=USDINR` → `{pair, base, quote, rate, source, as_of, stale}`. |
| Market pulse | `GET /api/markets/pulse?market=in\|us` → `{session: {state, hours, note}, indices[], breadth: {universe, advancing, declining, unchanged, priced, scanned, coverage_pct, partial, as_of}, sectors[], missing[], source, computed_at}`. Each index/sector row: `{symbol, name, price, change, change_pct, spark[], as_of}`. Day change is close-to-close by calendar day (as `/api/quote`), never Yahoo's spark `fullday` fields, which are wrong for ETFs. The one exception is a day that Yahoo leaves out of its daily closes, where its own change decides (`_previous_close` and `with_missing_close` in `data_source.py`). India breadth is NIFTY 500 once the scan has priced at least half of it, otherwise the 11 NSE sector indices; US breadth is the 11 S&P sector ETFs. `breadth.universe` always says which. |
| Performance | Paper only. `GET /api/accounts/{id}/performance?period=1m\|3m\|6m\|1y\|ytd\|all` → `{twr_pct, xirr_pct, xirr_note, series: [{date, value, index}], benchmark: {symbol, name, return_pct, series}, method, start, end}`. XIRR is null under 30 days of history. When past prices or exchange rates don't load the answer is a **503**, never a chart at the price paid. |
| Alerts | `GET /api/alerts?status=` · `POST /api/alerts {symbol, kind: 'price_above' \| 'price_below' \| 'move_pct', threshold, note?}` · `PATCH /api/alerts/{id} {threshold?, note?, status?: 'active' \| 'paused'}` (active re-arms a triggered alert) · `DELETE /api/alerts/{id}` · `GET /api/alerts/firings?limit=` → `{firings[], unseen, note}` · `POST /api/alerts/firings/seen`. One-shot: a fired alert moves to `triggered`. No background worker: alerts are checked when the app lists alerts or polls firings, at most once a minute per user, on delayed quotes; stale quotes never fire. Poll firings every 60s for the bell (T4.29). |
| Watchlists | `GET/POST /api/watchlists`, `PATCH/DELETE /api/watchlists/{id}`, `POST /api/watchlists/{id}/items`, `DELETE /api/watchlists/{id}/items/{symbol}` |
| Batch quotes | `GET /api/quotes?symbols=A,B,...` (1 to 250) → `{quotes: {SYM: Quote}, closes: {SYM: [close, ...]}}`, a month of daily closes. One Yahoo spark call per 20 uncached symbols; same fields and previous-close rule as `/api/quote`. A symbol Yahoo can't price has `error`; last good data while Yahoo fails comes back with `stale: true`. |
| Ask Polaris | `POST /api/ai-chat {messages, thread_id?, symbol?, portfolio?, stream: true}` → SSE: `{type: 'delta', text}` as the model writes, then `{type: 'done', thread_id}` once the turn is saved, or `{type: 'error', message}` (nothing saved). Without `stream` it answers one JSON `{reply, thread_id}`. `portfolio` is left out until the paper book has loaded, so the chat never takes a missing book for an empty one. Past the daily allowance → **429**. |

Brokers: Zerodha, Upstox, Groww, Angel One, FYERS, Dhan, INDmoney and Binance, all read-only. Only Zerodha's login has been tried for real so far (T4.15a). No US broker is built (PRD §III.6).

### 5.5 What isn’t open yet

Institutions, Your fund, and all lessons but two are finished, and only the owner can use them for now. Everybody else sees a sneak peek and can join the waitlist (DESIGN §9.8).

- **The code stays on the owner’s computer.** It’s in `src/paid/`, which Git and the Vercel CLI leave out, with every copy and archive of it. GitHub has Polaris without it, and that copy builds, runs, and passes its tests. The API is split the same way, with a `paid/` folder of its own.
- **Front doors.** The public code asks for `@/paid/pages/*`, `@/paid/learn/labs`, and `@/paid/here`, and nothing else. Each one has a stand-in with the same path in `src/without-paid/`. `tsconfig.json` looks in `src/paid/` first, and then there. `lib/paid.test.ts` fails when a stand-in is missing. A front door fetches its page’s code only when the page is opened, because Next sends along the scripts of everything a page imports.
- **The gate.** Every page of Institutions and Your fund is inside `<Gate>` (`components/sneak-peek/`). The owner gets the page. Everybody else gets the sneak peek. The page isn’t made, and its code isn’t sent. A script still opens for anybody who has its address, which matters once the paid part is deployed.
- **This computer only.** `npm run dev` and `npm start` listen on `localhost`. The development pages (`/dev/app/…`) have no gate, so nobody else on the network may reach them.
- **The owner’s key.** `npm run owner-key` makes an access key, asks for a password, and saves one line, `OWNER_KEY`, for the web app and the API. The line has a salt and a hash in it, so nobody can read the key or the password from it. `/unlock` checks both and gives the browser a pass for 30 days (`lib/owner.ts`). Without `OWNER_KEY`, as on the live site, nobody gets in and `/unlock` answers 404.
- **The API checks the pass again.** The BFF adds it to requests for `/api/institutions/*`, and to no others. Without a good pass the API answers 403 `not_open`.
- **The waitlist.** A visitor goes to `/request-access`. Somebody with an account joins with one click, which writes the date to `waitlist` in their private metadata in Clerk. The first date stays, because it says who was first. To see who joined, filter the users in Clerk’s dashboard by that key.

---

## 6. State

| State | Lives in | Why |
|---|---|---|
| Server data | Backend; `useApi`'s shared in-memory store in the browser, `serverGet` on the server | One request per path, instant data on return, writes shown before the server confirms. Never `localStorage`, and dropped when another user signs in. |
| Selected portfolio | URL `?p=` + `PortfolioContext` | Deep-linkable; context avoids prop drilling |
| UI preferences (sidebar collapsed, density, last tab) | `localStorage` via `UserStorage`, namespaced by Clerk user id | Per-device conveniences only |
| User preferences (base currency, reduced motion) | Backend `/api/me` | Follow the user across devices |
| Form state | Local component state | No form library yet |

`localStorage` is never the record for anything financial.

---

## 7. Styling pipeline

1. `tailwind.config.js` defines the tokens (DESIGN.md §11) and **replaces** `borderRadius` and `boxShadow`, so unapproved values don't exist.
2. `globals.css` mirrors the tokens as CSS variables (for inline SVG, charts and Clerk) and holds the base layer: focus ring, reduced motion, `.tabular`, `.skeleton`.
3. Components compose classes with `clsx`. Variants live in a `Record<Variant, string>` beside the component (see `ui/Button.tsx`).

---

## 8. Motion architecture

| Surface | Tools | Boundary |
|---|---|---|
| Landing `/` | Locomotive Scroll 5 (dynamic import), GSAP ScrollTrigger + SplitText, `useGSAP` scoped to the page root | Only `components/landing/LandingMotion.tsx` instantiates Locomotive. GSAP ticker drives it so ScrollTrigger stays in sync. Destroyed on unmount. |
| App `(app)` | CSS transitions and keyframes via Tailwind tokens | No smooth scroll, no ScrollTrigger. GSAP is allowed only for the price-tick flash if CSS can't do it. |
| Both | `gsap.matchMedia()` (landing) + the global CSS block | Reduced motion skips all JS motion and renders final states. |

A lint guard (T1.8) blocks importing `locomotive-scroll` or `gsap/ScrollTrigger` outside `components/landing/`.

---

## 9. Security

- **CSP:** strict nonce + `strict-dynamic` via Clerk middleware; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`. All pages render dynamically so the nonce is present. No inline `<script>`; no third-party script tags. `frame-src` adds one site to Clerk’s, `www.youtube-nocookie.com`, for the videos in Learn. The frame is only made when somebody presses play.
- **Errors:** the user sees a message and a reference id, never internals.
- **Rendering untrusted text:** AI and news text goes through the escaped renderer. `dangerouslySetInnerHTML` is banned.
- **Broker:** read-only scopes, shown in the UI. Tokens and app keys sit sealed in the user's browser for as long as they chose (section 1), and Disconnect forgets them at once.
- **Previews:** every `/dev` page answers 404 in production.
- **What isn’t open yet:** the owner’s pass is a cookie that no script can read, signed with the hash of the password, so a new password ends every older pass. After 5 wrong tries, `/unlock` waits 15 minutes. The web server and the API each check the pass (§5.5).

---

## 10. Performance budgets

| Metric | Budget |
|---|---|
| LCP (landing, 4G mid-tier phone) | < 2.5s |
| CLS | < 0.1 (skeletons match final layout) |
| INP | < 200ms |
| JS per app route (gzip, excluding framework) | < 180 KB |
| Landing JS (gzip) | < 250 KB incl. GSAP + Locomotive |

Heavy modules (charts, GSAP, Locomotive, the stock page’s AI desk, Backtest and Fundamentals tabs, and each lesson’s game) load with dynamic `import()` on the routes that need them. In a server file `dynamic()` doesn’t split the code of client components, so call it from a client file, as `components/learn/SignedIn.tsx` does.

**Glass cost.** `backdrop-filter` is GPU work that runs again whenever content scrolls under it. Limits: about 8 blurred surfaces on screen at once, none on rows or list items, smaller blur radii on phones, and a solid fallback (`DESIGN.md` §2.3). The light field and grain are static CSS pseudo-elements, so they add no JavaScript or per-frame work.

---

## 11. Environments

| Variable | Where | Purpose |
|---|---|---|
| `FLINT_API_URL` | Server only | FastAPI base URL (default `http://127.0.0.1:5000` in dev) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Clerk |
| `CLERK_SECRET_KEY` | Server only | Clerk |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | `/sign-in` and `/sign-up`, so Clerk uses our pages |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Public | `/home`, or people land on the public page after signing in |
| `OWNER_KEY` | Server only, on the owner’s computer | Opens what isn’t open yet (§5.5). `npm run owner-key` makes it. Never set it on Vercel |

Dev: run `npm run dev` in `frontend/` with the backend running locally.

---

## 12. When something breaks

Nothing here shows a made-up number, a zero for a missing one, or a blank page.

| What breaks | What people see | Where it's handled |
|---|---|---|
| A price source is down | The last good numbers, an amber line with their time, and Try again. If nothing ever loaded, an error with Try again. | The API sends its last good answer marked `stale`, or a 503. `useApi` keeps `data` beside `error`; `StaleNote` and `ErrorState` (`ui/States.tsx`) show it. |
| The API is down or waking up | The page and the navigation still open. Each panel says Polaris is unavailable, and nobody is sent to onboarding by mistake. | `(app)/layout.tsx` waits 1.5 s for the profile, then sends the page without it. The BFF answers 503 with a reference. |
| A request hangs | "That took too long", and a way to try again | 45 s in the BFF, 60 s in the browser |
| The reply to a paper order gets lost | Selecting the button again places the order once | The ticket sends the same `client_order_id` until the order changes (`lib/orders.ts`) |
| An AI answer stops half way | What arrived so far, "The answer was cut off before it finished", and Ask again | `lib/assistant.ts`, `lib/agentsDesk.ts`. Nothing half-finished is saved. |
| A broker session ends | An amber note with Reconnect in the portfolio header. The other accounts still show. Home says it too, and shows 12 large companies, marked as not yours, until an account can be read. | The API answers 409 `needs_reconnect` (`portfolio/Reconnect.tsx`) |
| A page crashes | The navigation stays, with Try again, Go to Home and a reference | `(app)/error.tsx`, and `global-error.tsx` for everything outside it |
| Someone asks too often | A sentence that says to wait | The API's limits answer 429 with `Retry-After` |
