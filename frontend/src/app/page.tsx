import { Show, SignInButton } from '@clerk/nextjs';
import { Instrument_Serif } from 'next/font/google';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { GlassLens } from '@/components/landing/GlassLens';
import { HeroBackground } from '@/components/landing/HeroBackground';
import { LandingMotion } from '@/components/landing/LandingMotion';
import { CardLoading, FxCard, LiveSlot, MarketCard, MarketSky, SkyLoading, getLandingMarkets, tapeItems, Change } from '@/components/landing/LiveMarkets';
import { PlanChart } from '@/components/landing/PlanChart';
import { LEVELS } from '@/components/landing/planData';
import { Wordmark } from '@/components/shell/Wordmark';
import { buttonClass } from '@/components/ui/Button';

/**
 * Landing page, brand register (docs/DESIGN.md §9.6). Server-rendered in its
 * finished state; LandingMotion only animates it, so no-JS and reduced-motion
 * visitors get the complete page (the live figures stream in and need JS). No invented figures: market numbers are
 * real (LiveMarkets, sourced and timed), and the plan chart is marked illustrative.
 * Copy describes and explains; it never recommends a trade (SEBI IA/RA rules).
 */

const gutter = 'px-4 md:px-8 xl:px-12';
const micro = 'text-micro uppercase';

// The hero's one italic word. Self-hosted by next/font; landing only.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-serif', display: 'swap' });

const factIcon = 'size-5 shrink-0 min-[1600px]:size-[22px]';
// Plain facts, no invented counts.
const HERO_FACTS = [
  {
    text: 'NSE, BSE, NYSE and NASDAQ',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={factIcon}>
        <defs>
          <linearGradient id="hf-a" x1="3" y1="2" x2="14" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" stopOpacity="0.38" /><stop offset="1" stopColor="#3a3a3a" stopOpacity="0.62" /></linearGradient>
          <linearGradient id="hf-b" x1="13" y1="2" x2="24" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#3a3a3a" stopOpacity="0.38" /><stop offset="1" stopColor="#fff" stopOpacity="0.62" /></linearGradient>
        </defs>
        <rect x="3.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#hf-a)" />
        <rect x="13.4" y="2.6" width="7.2" height="18.8" rx="3.6" fill="url(#hf-b)" />
        <rect x="9.2" y="10.9" width="5.6" height="2.2" rx="1.1" fill="#4a4a4a" />
      </svg>
    ),
  },
  {
    text: 'Broker holdings sync',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={factIcon}>
        <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="6.2" fill="#fff" />
        <path d="M12 7.1v7.4M8.15 12.35L12 16.2l3.85-3.85" fill="none" stroke="#111" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    text: 'Paper money never mixed with real',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={factIcon}>
        <circle cx="9" cy="12" r="6.6" fill="none" stroke="#e8e8e8" strokeWidth="1.6" />
        <circle cx="15" cy="12" r="6.6" fill="none" stroke="var(--paper)" strokeWidth="1.6" strokeDasharray="2.4 2.2" />
      </svg>
    ),
  },
];

const TAPE = [
  'NIFTY 50', 'SENSEX', 'BANK NIFTY', 'NIFTY MIDCAP 100', 'S&P 500', 'NASDAQ', 'DOW JONES', 'USD/INR',
  'NSE', 'BSE', 'NYSE', 'NASDAQ GS',
] as const;

// The desk's steps, in order (backend agents_desk.run_desk).
const DESK = [
  { seat: 'Four analysts', focus: 'One slice of data each', body: 'Fundamentals, technical, news, and sentiment and flow. Each one reads only its own data and says what would change its reading.', src: 'Company accounts · daily bars · headlines' },
  { seat: 'Two cases', focus: 'Strength and caution', body: 'One side sets out what looks strong in the data. The other answers it with what could go wrong.', src: 'One exchange' },
  { seat: 'Summary', focus: 'Both sides, no winner', body: 'What the data shows, where the two cases disagree, and how the plan’s entry and stop were worked out.', src: 'Written by AI · checked for trade calls' },
  { seat: 'Your rules', focus: 'Sized to your risk', body: 'Takes your own risk per trade and works out the size, the loss at the stop and the share of your paper book.', src: 'Arithmetic · no AI' },
];

// What Ask Polaris reads before it answers (backend ai_assistant._build_context).
const ASK = [
  ['The stock on your screen', 'Open a symbol and ask. It reads that stock’s plan levels, quant readings and news mood before it answers.'],
  ['Your paper portfolio', 'Positions and cash from your paper book, so “how risky is my portfolio” gets an answer about your numbers.'],
  ['Any company you name', 'Mention another ticker in the question and it pulls that one’s readings too.'],
  ['Picks up where you left off', 'Your chats are kept in your own history. Reopen one later, or delete it.'],
  ['Explains, never advises', 'It walks you through what the numbers show. It never tells you to buy or sell.'],
] as const;

const RISK = [
  { label: 'One-day VaR, 95%', title: 'A bad day', note: 'About how much your paper holdings could lose on a bad day, one day in 20.' },
  { label: 'Max drawdown', title: 'Deepest fall', note: 'The biggest fall from a high over the past year, if you’d held today’s mix.' },
  { label: 'Concentration', title: 'Largest position', note: 'The share of your invested paper money in one name.' },
];

function SectionHead({ kicker, title, body, id }: { kicker: string; title: ReactNode; body?: string; id: string }) {
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <span data-reveal className={`pill w-fit ${micro}`}>{kicker}</span>
      <h2 id={id} data-split className="text-silver text-[clamp(2.25rem,5vw,4.5rem)] font-normal leading-[1.2] tracking-[-0.035em]">
        {title}
      </h2>
      {body && <p data-reveal className="max-w-xl text-body text-fg-2 md:text-h4 md:font-normal">{body}</p>}
    </div>
  );
}

/* ------------------------------------------------- compare and FAQ -- */

// Only claims checked against each company's own pages (Oct 2026). Facts, no adjectives.
const COMPARE: { row: string; cells: [string, string, string, string] }[] = [
  { row: 'What it is', cells: ['Read-only tracker and paper desk', 'Model portfolios you buy through your broker', 'Research and screener platform', 'Back office for a Zerodha account'] },
  { row: 'Who decides what to buy', cells: ['You. Polaris never recommends', 'SEBI-registered basket managers', 'You. Content is informational', 'You'] },
  { row: 'SEBI status', cells: ['A software tool, not registered', 'Managers are registered RAs, RIAs or PMS', 'No RA or IA licence', 'Registered stockbroker'] },
  { row: 'Price', cells: ['Free during the beta', '₹100 or 1.5% per buy, plus any manager fee', 'Free tier, Pro from ₹399 a month', 'Included with the account'] },
];

const FAQ: [string, ReactNode][] = [
  ['Is this investment advice?', 'No. Polaris is a software tool. It is not registered with SEBI as an Investment Adviser or Research Analyst, and never tells you what to buy or sell. You pick the stock and the risk. Polaris does the maths and shows the readings behind it.'],
  ['Who sets the entry and stop?', 'Polaris works them out from past prices, with one formula for every symbol. You set your risk per trade, and that sets the size. The Plan tab shows the readings behind the levels. You can change the stop and the quantity before you place a paper order.'],
  ['Where does the data come from, and how old is it?', 'Market data comes from Yahoo Finance and NSE public pages, and news from Google News, Bing News and Yahoo Finance. Quotes can be delayed. Each symbol’s page shows where its price comes from and how late it can be.'],
  ['What can Polaris do with my broker login?', 'Read your holdings, today’s positions, and the name and client ID on the account. There’s no order button on a real account. The access token is encrypted and kept in your own browser, used only to read, and never stored on our servers. Disconnect any time and it’s gone.'],
  ['How does Polaris make money?', 'It doesn’t yet. It’s free during the beta. We take no commissions from brokers, basket managers or referrals, and no stock is ever featured for pay.'],
  ['When do US brokers come?', 'US markets are here today. Syncing US broker holdings is planned.'],
  ['How do I delete my data?', 'Go to Settings, then Data and privacy. Delete my account removes everything Polaris stores about you, and Export my data gives you a copy first.'],
];

/* ------------------------------------------------------------- page -- */

function Tape({ items }: { items: ReturnType<typeof tapeItems> }) {
  return [...items, ...items].map((t, i) => (
    <span key={i} className="flex items-center gap-3 text-body-sm">
      <span className={`${micro} text-fg-2`}>{t.name}</span>
      {t.value !== null && <span className="tabular text-fg">{t.value}</span>}
      {t.value !== null && <Change pct={t.pct} />}
    </span>
  ));
}

export default function Landing() {
  const markets = getLandingMarkets(); // not awaited: LiveSlot streams the figures in
  return (
    <LandingMotion>
      <div className={`landing-glass relative isolate min-h-[100dvh] overflow-x-clip bg-ink-0 ${serif.variable}`}>
        <HeroBackground />
        <GlassLens />
        {/* Film grain over the whole page. Tune it in globals.css (.landing-grain). */}
        <div aria-hidden="true" className="landing-grain" />

        <header data-nav className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top,0px)] ${gutter}`}>
          {/* No band, no border: a blur and a dark wash that fade into the page. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[150%] bg-gradient-to-b from-ink-0/90 via-ink-0/55 to-transparent backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_45%,transparent)]" />
          {/* Logo and one action: the page is read by scrolling, so no section links. */}
          <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 md:h-20">
            <Link href="/" data-logo aria-label="Polaris, back to top" className="appear appear--scale inline-flex min-h-11 items-center"><Wordmark large /></Link>
            <div className="appear appear--scale" style={{ '--d': '0.34s' } as CSSProperties}>
              <Show when="signed-out">
                <Link href="/request-access" className={buttonClass('primary', 'md', 'lift min-h-10 px-4')}>Request access</Link>
              </Show>
              <Show when="signed-in">
                <Link href="/home" className={buttonClass('primary', 'md', 'lift min-h-10 px-4')}>Open Polaris</Link>
              </Show>
            </div>
          </div>
        </header>

        <main>
          {/* ------------------------------------------------------ hero -- */}
          {/* One frame: the copy sits low and centred over the light field,
              three plain facts run along the bottom edge. */}
          <section data-hero aria-labelledby="hero-h" className="relative isolate flex min-h-[100dvh] flex-col">
            <div aria-hidden="true" className="hero-scrim absolute inset-0 -z-10" />
            <div className="flex flex-1 items-end justify-center px-5 pb-12 pt-28 md:pb-16 lg:pb-[85px]">
              <div className="flex w-full max-w-[860px] flex-col items-center text-center min-[1600px]:max-w-[980px] min-[1920px]:max-w-[1120px]">
                <span className="appear appear--pop mb-5 inline-flex items-center gap-2 hero-badge px-4 py-2 text-[12.5px] tracking-[-0.01em] min-[1600px]:text-[13.5px]"
                      style={{ '--d': '0.22s' } as CSSProperties}>
                  <span aria-hidden="true" className="ring-dot !size-4 text-fg" />
                  India and US · real and paper, kept apart
                </span>
                <h1 id="hero-h" className="silver-lines flex flex-col items-center text-[min(36px,9.2vw)] font-medium leading-[1.12] tracking-[-0.045em] md:text-[42px] lg:text-[48px] xl:text-[54px] min-[1600px]:text-[64px] min-[1920px]:text-[76px]">
                  <span className="mask-line"><span className="appear appear--mask silver-line block" style={{ '--d': '0.42s', '--line': 0, '--lines': 2 } as CSSProperties}>India and US markets.</span></span>
                  <span className="mask-line"><span className="appear appear--mask silver-line block" style={{ '--d': '0.62s', '--line': 1, '--lines': 2 } as CSSProperties}>One <em className="hero-em">honest</em> view.</span></span>
                </h1>
                <p className="appear appear--soft mt-4 max-w-[470px] text-[16.5px] leading-[1.55] tracking-[-0.015em] text-fg-3 md:text-[15.5px] min-[1600px]:max-w-[540px] min-[1600px]:text-[18px]"
                   style={{ '--d': '0.82s', animationDuration: '1.25s' } as CSSProperties}>
                  Sync your brokers, follow the markets, and test every idea on paper with the maths you can see.
                </p>
                <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
                  <Show when="signed-out">
                    <Link href="/request-access" className={buttonClass('primary', 'md', 'lift appear appear--btn px-5')} style={{ '--d': '0.96s' } as CSSProperties}>Request access</Link>
                    <SignInButton forceRedirectUrl="/home" signUpForceRedirectUrl="/onboarding"><button className={buttonClass('secondary', 'md', 'lift appear appear--side px-5')} style={{ '--d': '1.10s' } as CSSProperties}>Sign in</button></SignInButton>
                  </Show>
                  <Show when="signed-in">
                    <Link href="/home" className={buttonClass('primary', 'md', 'lift appear appear--btn px-5')} style={{ '--d': '0.96s' } as CSSProperties}>Open Polaris</Link>
                  </Show>
                </div>
              </div>
            </div>

            <ul aria-label="At a glance" className="flex flex-col items-center gap-4 px-5 pb-[max(28px,env(safe-area-inset-bottom))] text-[15px] tracking-[-0.015em] text-fg-2 md:flex-row md:justify-between md:gap-6 md:px-12 md:pb-9 md:text-[13.5px] xl:px-[72px] min-[1600px]:px-24 min-[1600px]:text-[15px]">
              {HERO_FACTS.map((f, i) => (
                <li key={f.text} className="appear appear--stat inline-flex items-center gap-3.5 md:whitespace-nowrap" style={{ '--d': `${1.12 + i * 0.16}s` } as CSSProperties}>
                  {f.icon}{f.text}
                </li>
              ))}
            </ul>
          </section>

          {/* ---------------------------------------------- night sky -- */}
          <section id="sky" aria-labelledby="sky-h" className={`relative isolate pt-20 md:pt-32 ${gutter}`}>
            <div aria-hidden="true" className="landing-night pointer-events-none absolute inset-x-0 -bottom-24 -top-16 -z-10" />
            <div className="mx-auto flex max-w-[1400px] flex-col gap-10 md:gap-12">
              <SectionHead id="sky-h" kicker="Your home screen" title="Your day in stocks, as a night sky."
                           body="Each star is a large company. It starts the day on the horizon, climbs when its price rises, and sinks when it falls. Connect a broker to see your own." />
              <LiveSlot markets={markets} fallback={<SkyLoading />}>{(m) => <MarketSky data={m} />}</LiveSlot>
            </div>
          </section>

          {/* --------------------------------------------- live markets -- */}
          <section aria-label="Market figures" className={`relative isolate py-16 md:py-24 ${gutter}`}>
            <div data-stagger className="mx-auto grid max-w-[1400px] gap-4 md:grid-cols-3">
              {/* The grid's children stay put while their content streams in, so the reveal still finds them. */}
              <div className="flex">
                <LiveSlot markets={markets} fallback={<CardLoading title="India" className="min-h-[297px]" />}>
                  {(m) => <MarketCard title="India" market={m?.india ?? null} />}
                </LiveSlot>
              </div>
              <div className="flex">
                <LiveSlot markets={markets} fallback={<CardLoading title="United States" className="min-h-[297px]" />}>
                  {(m) => <MarketCard title="United States" market={m?.us ?? null} />}
                </LiveSlot>
              </div>
              <div className="flex">
                <LiveSlot markets={markets} fallback={<CardLoading title="USD / INR" className="min-h-[147px]" />}>
                  {(m) => <FxCard fx={m?.fx ?? null} />}
                </LiveSlot>
              </div>
            </div>
            <p className="mt-6 text-center">
              <span className="pill bg-ink-0/85 text-fg">Delayed market data</span>
            </p>
          </section>

          {/* ------------------------------------------------------ tape -- */}
          {/* The light carries on through the tape: a bridge between the hero and
              the next section, its core below the tape so the tape's text only
              meets its faint edge. */}
          <div aria-hidden="true" className="relative isolate">
            <div className="overflow-hidden py-6 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
              <div data-tape className="flex w-max gap-10 whitespace-nowrap">
                <LiveSlot markets={markets} fallback={<Tape items={tapeItems(null, TAPE)} />}>
                  {(m) => <Tape items={tapeItems(m, TAPE)} />}
                </LiveSlot>
              </div>
            </div>
          </div>

          {/* -------------------------------------- pinned 1: real/paper -- */}
          <section id="real-paper" data-pin-rp aria-labelledby="rp-h" className={`relative isolate py-24 md:py-16 ${gutter}`}>
            <div className="mx-auto grid max-w-[1400px] items-center gap-12 lg:min-h-[80dvh] lg:grid-cols-2">
              <SectionHead id="rp-h" kicker="Two books, one view" title="Real and paper, never mixed."
                           body="Your broker holdings sync read-only and stay exactly as they are. Ideas live in a paper book with its own totals, marked in blue." />
              <div className="relative isolate">
                <div className="relative flex flex-col gap-4">
                  <PortfolioFace mode="real" />
                  <PortfolioFace mode="paper" />
                </div>
              </div>
            </div>
          </section>

          {/* ------------------------------------------ pinned 2: plan -- */}
          <section id="plan" data-plan aria-labelledby="plan-h" className={`relative isolate py-8 ${gutter}`}>
            <div className="mx-auto flex max-w-[1400px] flex-col gap-12 lg:min-h-[90dvh] lg:justify-center">
              <SectionHead id="plan-h" kicker="From symbol to plan" title="The plan comes before the button."
                           body="Entry, stop, two targets and a size that stays within the risk you chose, together on the symbol’s page." />
              <div className="relative isolate grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="glass rounded-2xl p-4 md:p-6">
                  <p className="mb-4 flex items-center justify-between">
                    <span className={`${micro} text-fg`}>Example · Daily candles</span>
                  </p>
                  <PlanChart />
                </div>
                <div className="glass flex flex-col rounded-2xl p-6">
                  <p className="flex items-center justify-between"><span className={`${micro} text-fg`}>Plan</span><span className="pill text-paper">Paper</span></p>
                  <dl className="mt-4 flex flex-col">
                    {[...LEVELS].reverse().map((l) => (
                      <div key={l.key} data-ticket-row className="flex items-baseline justify-between border-t border-white/[0.07] py-3">
                        <dt className="text-body-sm text-fg-2">{l.label}</dt>
                        <dd className={`text-right ${l.key === 'stop' ? 'text-down' : 'text-fg'}`}>
                          {l.rule}<span className="ml-2 text-caption text-fg-3">{l.note}</span>
                        </dd>
                      </div>
                    ))}
                    <div data-ticket-row className="flex items-baseline justify-between border-t border-white/[0.07] py-3">
                      <dt className="text-body-sm text-fg-2">Size</dt>
                      <dd className="text-right">Risk ÷ (entry − stop)<span className="ml-2 text-caption text-fg-3">you pick the risk</span></dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </section>

          {/* ----------------------------------------------------- desk -- */}
          <section id="desk" aria-labelledby="desk-h" className={`relative isolate py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto flex max-w-[1400px] flex-col gap-12">
              <SectionHead id="desk-h" kicker="AI desk" title="An AI desk that shows its work."
                           body="Four analysts, two cases, one summary and your own risk setting. The desk describes and never tells you to buy or sell." />
              <div className="relative isolate">
              <div data-stagger className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {DESK.map((d, i) => (
                  <article key={d.seat} className={`glass flex flex-col gap-4 rounded-2xl p-6 ${i === 3 ? 'glass-warn' : ''}`}>
                    <p className="flex items-center gap-3"><span aria-hidden="true" className="ring-dot text-fg" /><span className={`${micro} text-fg`}>{d.seat}</span></p>
                    <p className="text-h4 font-medium">{d.focus}</p>
                    <p className="text-body-sm text-fg-2">{d.body}</p>
                    <p className="mt-auto border-t border-white/[0.07] pt-3 text-caption text-fg-3">{d.src}</p>
                  </article>
                ))}
              </div>
              </div>
            </div>
          </section>

          {/* ---------------------------------------------- ask polaris -- */}
          <section id="ask" aria-labelledby="ask-h" className={`py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-2">
              <SectionHead id="ask-h" kicker="Ask Polaris" title="Ask about what is on your screen."
                           body="A chat that already knows which stock you have open and what your paper book holds, so you skip the copy and paste." />
              <ul data-stagger className="flex flex-col">
                {ASK.map(([t, b]) => (
                  <li key={t} className="flex gap-4 border-t border-white/10 py-6">
                    <span aria-hidden="true" className="ring-dot mt-0.5 shrink-0 text-fg" />
                    <span><span className="block text-h4 font-medium">{t}</span><span className="mt-1 block text-body-sm text-fg-2">{b}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* ----------------------------------------------------- risk -- */}
          <section aria-labelledby="risk-h" className={`relative isolate py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto flex max-w-[1400px] flex-col gap-12">
              <SectionHead id="risk-h" kicker="Risk" title="Risk you can read." body="Your paper book’s risk, with a plain explanation of what each number means." />
              <div className="relative isolate">
              <dl data-stagger className="grid gap-4 md:grid-cols-3">
                {RISK.map((r) => (
                  <div key={r.label} className="glass flex flex-col gap-3 rounded-2xl p-6">
                    <dt className={`${micro} text-fg-3`}>{r.label}</dt>
                    <dd className="text-silver text-[clamp(2rem,3.5vw,3rem)] font-normal leading-[1.2] tracking-[-0.03em]">{r.title}</dd>
                    <dd className="text-body-sm text-fg-2">{r.note}</dd>
                  </div>
                ))}
              </dl>
              </div>
            </div>
          </section>

          {/* ---------------------------------------------------- trust -- */}
          <section id="trust" aria-labelledby="trust-h" className={`py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-2">
              <SectionHead id="trust-h" kicker="Security" title="Built to be honest." />
              <ul data-stagger className="flex flex-col">
                {[
                  ['Read-only broker access', 'Polaris can see your holdings. It can never place an order on a real account.'],
                  ['Your broker token stays with you', 'It is encrypted and stored in your own browser and only used to read. Nothing about your broker account is stored on our servers.'],
                  ['No commissions, no featured stocks', 'We take nothing from brokers, basket managers or referrals, and never promote a stock for pay.'],
                  ['Your login, protected', 'Sign-in by Clerk with two-step verification. Polaris never stores a password.'],
                  ['Paper is always labelled', 'Your paper book carries a blue label and is never added to real totals. Every paper trade stays on record, losers included.'],
                  ['Your data, your call', 'Export everything or delete your account from Settings at any time.'],
                  ['Prices show their source', 'Each symbol’s page says where its price comes from and how late it can be. NSE and US quotes can be delayed.'],
                  ['Information, not advice', 'Polaris is not registered with SEBI as an Investment Adviser or Research Analyst, or with the SEC or FINRA. Nothing here is a recommendation to buy or sell.'],
                ].map(([t, b]) => (
                  <li key={t} className="flex gap-4 border-t border-white/10 py-6">
                    <span aria-hidden="true" className="ring-dot mt-0.5 shrink-0 text-fg" />
                    <span><span className="block text-h4 font-medium">{t}</span><span className="mt-1 block text-body-sm text-fg-2">{b}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* -------------------------------------------------- compare -- */}
          <section id="compare" aria-labelledby="compare-h" className={`py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto flex max-w-[1400px] flex-col gap-12">
              <SectionHead id="compare-h" kicker="Compared" title="Where Polaris fits."
                           body="Polaris doesn't replace a broker or a basket. It shows what you own across markets and lets you test ideas first." />
              <div data-reveal className="glass overflow-x-auto rounded-2xl">
                <table className="w-full min-w-[760px] text-left text-body-sm">
                  <caption className="sr-only">Polaris compared with smallcase, Tickertape and Zerodha Console</caption>
                  <thead>
                    <tr className="text-caption text-fg-3">
                      <th scope="col" className="p-4 font-normal"><span className="sr-only">Feature</span></th>
                      {['Polaris', 'smallcase', 'Tickertape', 'Zerodha Console'].map((h, i) => (
                        <th key={h} scope="col" className={`p-4 font-normal ${micro} ${i === 0 ? 'text-fg' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map(({ row, cells }) => (
                      <tr key={row} className="border-t border-white/[0.07] align-top">
                        <th scope="row" className="p-4 font-normal text-fg-2">{row}</th>
                        {cells.map((c, i) => <td key={i} className={`p-4 ${i === 0 ? 'text-fg' : 'text-fg-2'}`}>{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* ------------------------------------------------------ faq -- */}
          <section id="faq" aria-labelledby="faq-h" className={`py-12 md:py-8 ${gutter}`}>
            <div className="mx-auto grid max-w-[1400px] gap-12 lg:grid-cols-2">
              <SectionHead id="faq-h" kicker="FAQ" title="Straight answers." />
              <div data-stagger className="flex flex-col">
                {FAQ.map(([q, a]) => (
                  <details key={q} className="group border-t border-white/10">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-h4 font-medium">
                      {q}
                      <span aria-hidden="true" className="text-fg-3 transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="-mt-2 max-w-xl pb-5 text-body-sm text-fg-2">{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* ---------------------------------------------------- close -- */}
          <section aria-labelledby="close-h" className="relative isolate">
            <div className={`relative z-10 mx-auto flex max-w-[1400px] justify-center py-28 md:py-40 ${gutter}`}>
              <div data-reveal className="glass-hero flex w-full max-w-3xl flex-col items-center gap-8 rounded-[28px] px-6 py-16 text-center md:px-16">
                <span className={`pill ${micro} text-fg`}>Invite only</span>
                <h2 id="close-h" data-split className="text-silver max-w-[14ch] text-[clamp(2.5rem,6vw,5rem)] font-normal leading-[1.2] tracking-[-0.04em]">
                  Know what you own.
                </h2>
                <div className="flex flex-wrap justify-center gap-4">
                  <Show when="signed-out">
                    <Link href="/request-access" className={buttonClass('primary', 'lg')}>Request access</Link>
                  </Show>
                  <Show when="signed-in">
                    <Link href="/home" className={buttonClass('primary', 'lg')}>Open Polaris</Link>
                  </Show>
                </div>
              </div>
            </div>
          </section>
        </main>

        <div aria-hidden="true" className="mx-auto h-px max-w-[1400px] bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        <footer className={`flex flex-wrap items-center justify-between gap-4 py-8 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] text-caption text-fg-3 ${gutter}`}>
          <span className="max-w-3xl">
            Paper trading is simulated. Analytics are for information only, not investment advice or a
            recommendation. Polaris is not a SEBI-registered Investment Adviser or Research Analyst, nor a US broker-dealer
            or investment adviser. Quotes can be delayed. Investments in securities are subject to market risks.
          </span>
          <span className="flex gap-6">
            <Link href="/legal/privacy" className="py-3.5 hover:text-fg">Privacy</Link>
            <Link href="/legal/terms" className="py-3.5 hover:text-fg">Terms</Link>
            <span className="py-3.5">© 2026 Polaris</span>
          </span>
        </footer>
      </div>
    </LandingMotion>
  );
}

/** One portfolio card in two states; the pinned scroll crossfades real into paper. */
function PortfolioFace({ mode }: { mode: 'real' | 'paper' }) {
  const paper = mode === 'paper';
  const rows = paper
    ? [['Orders', 'Filled at the latest price, simulated'], ['Cash and P&L', 'The book’s own, from its fills'], ['Plans', 'Entry, stop and size, worked out for you']]
    : [['Holdings', 'Read from your broker, never stored'], ['Currency', 'INR and USD side by side'], ['Orders', 'None. Real accounts are read-only']];
  return (
    <div data-face={mode} aria-label={paper ? 'Paper book, simulated' : 'Real holdings, synced read-only'}
         className={`glass-hero rounded-2xl p-6 ${paper ? 'glass-paper' : ''}`}>
      {paper && <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-paper" />}
      <p className="flex items-center justify-between">
        <span className={`pill ${paper ? 'text-paper' : 'text-fg'}`}>{paper ? 'Paper' : 'Real'}</span>
      </p>
      <p className="mt-5 text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-none tracking-[-0.03em]">
        {paper ? 'Your paper book' : 'Your broker holdings'}
      </p>
      <dl className="mt-6 text-body-sm">
        {rows.map(([t, d]) => (
          <div key={t} className="flex justify-between gap-4 border-t border-white/[0.07] py-3">
            <dt className="font-bold">{t}</dt>
            <dd className="text-right text-fg-2">{d}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}