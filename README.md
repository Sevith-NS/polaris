# Polaris

A personal portfolio manager for India and the US. Polaris reads your real broker holdings, gives you a paper portfolio to practice with, and explains the numbers in plain words. It never places a real order, and it never tells you what to buy or sell.

This repo is the web app. The API is a separate repo, `algo-trader-backend`.

## What you can do

- **See today at a glance.** Home says in one sentence how your day went and why, and shows each holding as a star in a night sky. Every star starts the day on the horizon, climbs when its price rises, and sinks when it falls. A bigger star is a bigger holding. The main indices, your watchlist and the biggest moves are below.
- **Bring in your real holdings.** Connect Zerodha, Upstox, Groww, Angel One, FYERS, Dhan, INDmoney, or Binance. Polaris reads your holdings live and stores none of them. Real money and paper money are never added together.
- **Practice with paper money.** Orders fill at the latest delayed price. Each one keeps its price, its exchange rate, and your stop. The size is suggested from the share of your account you're willing to risk.
- **Know your risk.** Value at risk, the deepest fall from a peak, volatility, beta, and where the money sits. Performance is measured both time-weighted and money-weighted, next to an index.
- **Look for stocks worth a closer look.** Movers across every NSE stock, 20 screens, support and resistance levels, and setups. They're candidates, not calls.
- **Study one symbol.** A chart you can draw on, a trade plan worked out by a published formula, five years of statements with red flags, headlines with their tone, and a backtest.
- **Hear both sides.** On the AI desk, four analysts read the symbol separately. One side then argues for strength and the other for caution, and a summary says where they disagree. A sentence that gives advice, or a figure that isn't in the data, is cut.
- **Ask Polaris.** A chat that knows the symbol on your screen and your paper portfolio.
- **Keep watch.** Watchlists, and alerts when a price crosses a level or moves sharply.

All trading in Polaris is paper trading. The analytics are educational, not financial advice.

## How it works

```
Browser ──▶ Next.js on Vercel ──▶ FastAPI on Vercel ──▶ Neon Postgres
            this repo              algo-trader-backend    one person can only
            signs people in        checks the sign-in     reach their own rows
            with Clerk             again on every call
                                       │
                                       ├─ Yahoo Finance and NSE for prices
                                       ├─ your broker, read only
                                       └─ the AI models
```

- **The browser never talks to the API.** Every call goes through this app's own server, which adds the sign-in token. The API's address and the token stay off the page.
- **Broker logins are never stored on a server.** They're encrypted, and kept in a cookie in the person's own browser that no script can read.
- **A failure never looks like a number.** When a source is down, the last numbers stay on screen with their time. When there are none, the screen says "Unavailable" and offers another try. It never shows 0.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the full picture. `docs/API.md` in the backend repo lists every route.

## Run it on your machine

You need Node 24, a Clerk application, and the backend. Follow the backend's README first. Then, in this repo:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

In `.env.local`, set `FLINT_API_URL` to `http://127.0.0.1:5000` and fill in the two Clerk keys. Then open http://localhost:3000. Only this computer can open it.

To look at a screen without signing in, open `/dev/app/home`, `/dev/app/portfolio`, or `/dev/ui`. These pages exist only in development, and without a session their panels show the error state.

Some names in the code, such as `FLINT_API_URL`, come from Flint, the project's first name.

## Check your changes

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

GitHub runs the same checks on every push ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Deploy it

1. In Vercel, import this repo and set **Root Directory** to `frontend`.
2. Add these for the **Production** environment:

   | Name | Value |
   |---|---|
   | `FLINT_API_URL` | the backend's production address, without a slash at the end |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk's publishable key |
   | `CLERK_SECRET_KEY` | Clerk's secret key, saved as a secret |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/home` |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/home` |

3. Deploy. Then add the site's address to `AUTHORIZED_PARTIES` on the backend, or every signed-in request is refused.

When a change touches both repos, release the backend first.

## Where things are

| Path | What it holds |
|---|---|
| `frontend/` | The Next.js app |
| [PRODUCT.md](PRODUCT.md) | Who Polaris is for, and how it should feel |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Routes, data flow, security, and what happens when something breaks |
| [docs/DESIGN.md](docs/DESIGN.md) | The design system |
| [docs/RULES.md](docs/RULES.md) | How code is written here |
| [docs/TASKS.md](docs/TASKS.md) | The work, done and open |
| [docs/MEMORY.md](docs/MEMORY.md) | What changed, what was decided, and why |
| `brand/`, `hero-video/` | Logo files and landing videos. `hero-video/still-point` draws the one on the page |

## How the backtester stays honest

A backtest is easy to flatter by accident. The rules here lean the other way:

- **No look-ahead.** A signal forms at a bar's close and fills at the next bar's open.
- **Costs count on both sides.** Slippage is taken from the price and commission from the amount. Buy and hold pays for one round trip too, so the comparison is fair.
- **The stop comes first.** When a stop and a target both sit inside one bar, the stop is assumed to hit.
- **A gap through a stop fills at the open**, not at the stop price.
- **Indicators match TradingView.** RSI, ATR, and ADX use Wilder's smoothing, as Pine does.

One result over all of history says little, so three more checks go after it from different sides:

| Check | What it does |
|---|---|
| Out-of-sample | Holds back the last part of the data, fits nothing to it, and looks once |
| Walk-forward | Tunes on one window, trades the next, and joins only the untouched parts |
| Monte Carlo | Draws the trades again at random many times, to show the spread instead of the one path that happened |
