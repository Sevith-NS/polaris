import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import AIAssistant from '@/components/AIAssistant';
import Alerts from '@/app/(app)/alerts/page';
import FundLayout from '@/app/(app)/fund/layout';
import Home from '@/app/(app)/home/page';
import InstitutionsLayout from '@/app/(app)/institutions/layout';
import MarketsLayout from '@/app/(app)/markets/layout';
import MarketsPage from '@/app/(app)/markets/page';
import MoversPage from '@/app/(app)/markets/movers/page';
import DiscoverView from '@/components/markets/DiscoverView';
import NewsPage from '@/app/(app)/news/page';
import Activity from '@/app/(app)/portfolio/activity/page';
import Allocation from '@/app/(app)/portfolio/allocation/page';
import Journal from '@/app/(app)/portfolio/journal/page';
import PortfolioLayout from '@/app/(app)/portfolio/layout';
import Holdings from '@/app/(app)/portfolio/page';
import Performance from '@/app/(app)/portfolio/performance/page';
import Risk from '@/app/(app)/portfolio/risk/page';
import BrokerCallback from '@/app/(app)/settings/brokers/callback/page';
import Settings from '@/app/(app)/settings/page';
import Watchlists from '@/app/(app)/watchlists/page';
import { AppShell } from '@/components/shell/AppShell';
import { PublicFrame } from '@/components/shell/PublicFrame';
import { Because } from '@/components/learn/Because';
import { LearnMap } from '@/components/learn/LearnMap';
import { LessonView } from '@/components/learn/LessonView';
import { MorePlaces } from '@/components/learn/MorePlaces';
import { SneakPeek } from '@/components/sneak-peek/SneakPeek';
import { OPEN as LESSONS } from '@/lib/learn/lessons';
import { lessonsFor, PAGES, type PageId, type Standing } from '@/lib/sneak-peek';
import { SymbolView } from '@/components/symbol/SymbolView';
import { ToastProvider } from '@/components/ui/Toast';
import { PortfolioProvider } from '@/context/PortfolioContext';
import FiiDii from '@/paid/pages/fii-dii';
import Fund from '@/paid/pages/fund';
import GlobalFlows from '@/paid/pages/global-flows';
import OrderBook from '@/paid/pages/order-book';
import Ownership from '@/paid/pages/ownership';
import ShortInterest from '@/paid/pages/short-interest';
import Story from '@/paid/pages/story';

/**
 * Development-only: the real signed-in screens inside the real shell and
 * providers, without the auth gate, so layout can be checked without a Clerk
 * session. Data calls fail without a session, which also shows the error
 * states. 404 in production.
 */
const SCREENS: Record<string, () => ReactNode> = {
  home: () => <Home />,
  // Empty in a copy without the paid part.
  ownership: () => <InstitutionsLayout>{Ownership && <Ownership />}</InstitutionsLayout>,
  'order-book': () => <InstitutionsLayout>{OrderBook && <OrderBook />}</InstitutionsLayout>,
  'fii-dii': () => <InstitutionsLayout>{FiiDii && <FiiDii />}</InstitutionsLayout>,
  'short-interest': () => <InstitutionsLayout>{ShortInterest && <ShortInterest />}</InstitutionsLayout>,
  'global-flows': () => <InstitutionsLayout>{GlobalFlows && <GlobalFlows />}</InstitutionsLayout>,
  fund: () => <FundLayout>{Fund && <Fund />}</FundLayout>,
  markets: () => <MarketsLayout><MarketsPage /></MarketsLayout>,
  movers: () => <MarketsLayout><MoversPage /></MarketsLayout>,
  // DiscoverView reads its view from the last path segment, so these preview as themselves.
  ideas: () => <MarketsLayout><DiscoverView /></MarketsLayout>,
  levels: () => <MarketsLayout><DiscoverView /></MarketsLayout>,
  screens: () => <MarketsLayout><DiscoverView /></MarketsLayout>,
  portfolio: () => <PortfolioLayout><Holdings /></PortfolioLayout>,
  risk: () => <PortfolioLayout><Risk /></PortfolioLayout>,
  performance: () => <PortfolioLayout><Performance /></PortfolioLayout>,
  allocation: () => <PortfolioLayout><Allocation /></PortfolioLayout>,
  activity: () => <PortfolioLayout><Activity /></PortfolioLayout>,
  journal: () => <PortfolioLayout><Journal /></PortfolioLayout>,
  news: () => <NewsPage />,
  settings: () => <Settings />,
  'broker-callback': () => <BrokerCallback />,
  alerts: () => <Alerts />,
  watchlists: () => <Watchlists />,
  learn: () => <LearnMap mine={LESSONS}><Because mine={LESSONS} /><MorePlaces /></LearnMap>,
  symbol: () => <SymbolView symbol="RELIANCE.NS" />,
};

/** What everybody but the owner sees of Learn, a lesson, or a page that isn't open yet: peek-learn, peek-lesson-fees, peek-fii-dii, with ?as=joined or signed-out. */
function peek(name: string, standing: Standing): ReactNode {
  const mine = lessonsFor(false);
  if (name === 'learn') return <LearnMap mine={mine}><MorePlaces /></LearnMap>;
  const lesson = name.replace(/^lesson-/, '');
  if (LESSONS.includes(lesson)) return <LessonView id={lesson} views={null} mine={mine} standing={mine.includes(lesson) ? null : standing} />;
  if (!(name in PAGES)) notFound();
  const Layout = name === 'fund' ? FundLayout : InstitutionsLayout;
  return <Layout><SneakPeek page={name as PageId} standing={standing} /></Layout>;
}

/** A page as the owner sees it: a lesson, a story of Your fund (fund-2008), or one of SCREENS. */
function screenOf(name: string): ReactNode {
  const lesson = name.replace(/^lesson-/, '');
  if (LESSONS.includes(lesson)) return <LessonView id={lesson} views={null} mine={LESSONS} standing={null} />;
  if (Story && name.startsWith('fund-')) return <FundLayout><Story id={name.slice(5)} /></FundLayout>;
  if (!SCREENS[name]) notFound();
  return SCREENS[name]();
}

type Props = { params: Promise<{ screen: string }>; searchParams: Promise<{ as?: Standing }> };

export default async function DevScreen({ params, searchParams }: Props) {
  if (process.env.NODE_ENV === 'production') notFound();
  const { screen } = await params;
  const { as = 'join' } = await searchParams;
  const locked = screen.startsWith('peek-');
  const page = locked ? peek(screen.slice(5), as) : screenOf(screen);
  if (locked && as === 'signed-out') return <PublicFrame userId={null}><Suspense>{page}</Suspense></PublicFrame>;
  return (
    <ToastProvider>
      <PortfolioProvider>
        <AppShell locked={locked}><Suspense>{page}</Suspense></AppShell>
        <Suspense fallback={null}><AIAssistant /></Suspense>
      </PortfolioProvider>
    </ToastProvider>
  );
}
