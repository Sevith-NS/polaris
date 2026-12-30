import type { LessonContent } from '@/types/learn';
import { bankRun } from './bank-run';
import { bigOrders } from './big-orders';
import { bonds } from './bonds';
import { borrowing } from './borrowing';
import { bothSides } from './both-sides';
import { cash } from './cash';
import { cheapCurrency } from './cheap-currency';
import { fees } from './fees';
import { fundFilings } from './fund-filings';
import { gamestop } from './gamestop';
import { indexFunds } from './index-funds';
import { indexes } from './indexes';
import { indiaFlows } from './india-flows';
import { insiders } from './insiders';
import { luckOrSkill } from './luck-or-skill';
import { monthly } from './monthly';
import { newListing } from './new-listing';
import { options } from './options';
import { price } from './price';
import { profitCash } from './profit-cash';
import { rupeeDollar } from './rupee-dollar';
import { safeTrades } from './safe-trades';
import { scams } from './scams';
import { share } from './share';
import { spread } from './spread';
import { threeTimes } from './three-times';
import { wayBack } from './way-back';

/** The lessons that can be played, by the last part of their address. */
export const CONTENT: Record<string, LessonContent> = {
  share,
  price,
  cash,
  'way-back': wayBack,
  scams,
  spread,
  bonds,
  indexes,
  fees,
  monthly,
  'rupee-dollar': rupeeDollar,
  'profit-cash': profitCash,
  'fund-filings': fundFilings,
  insiders,
  'luck-or-skill': luckOrSkill,
  'both-sides': bothSides,
  borrowing,
  'three-times': threeTimes,
  options,
  'safe-trades': safeTrades,
  'cheap-currency': cheapCurrency,
  'bank-run': bankRun,
  gamestop,
  'india-flows': indiaFlows,
  'big-orders': bigOrders,
  'index-funds': indexFunds,
  'new-listing': newListing,
};
