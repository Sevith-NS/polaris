/*
 * Institutions, Your fund, and most of Learn aren't open yet. Everybody but the owner sees a sneak peek: a picture
 * of the page, what you'd do there, and a way to join the waitlist (docs/ARCHITECTURE.md §5.5).
 */
import { OPEN } from './learn/lessons';

/** These two lessons are open to everyone, without an account too. */
const FREE = ['fees', 'india-flows'];
export const lessonsFor = (unlocked: boolean) => (unlocked ? OPEN : OPEN.filter((id) => FREE.includes(id)));

/** What somebody can do on a locked page: ask for an invitation, join the waitlist, or wait for their turn. */
export type Standing = 'signed-out' | 'join' | 'joined';

type Page = { path: string; over: string; headline: string; /** What you can do there, each with a name. */ points: [string, string][] };

/** What each locked page says about itself. No numbers, dates, or prices, because nobody would remember to update them. */
export const PAGES = {
  ownership: {
    path: '/institutions', over: 'Institutions, ownership', headline: 'See which big funds own your stocks.', points: [
      ['Who owns it', 'Large funds circle a stock of yours. The closer one is, the more of its own money is in it.'],
      ['What its bosses did', 'What the people who run a US company bought and sold themselves.'],
      ['How it trades', 'For a US stock, how many trades met a hidden order, and how many orders get canceled.'],
    ],
  },
  'order-book': {
    path: '/institutions/order-book', over: 'Institutions, order book', headline: 'See what a big order would really cost you.', points: [
      ['Who’s waiting', 'The orders near the price of a coin, drawn as two slopes.'],
      ['Your own order', 'Pick an amount, and see how far it would push the price.'],
      ['Any coin on Binance', 'Search for the one you want, from Bitcoin to the smallest.'],
    ],
  },
  'fii-dii': {
    path: '/institutions/fii-dii', over: 'Institutions, FII and DII', headline: 'See who moves India’s market.', points: [
      ['Money from abroad', 'What foreign investors bought and sold, month by month.'],
      ['Money from home', 'What Indian funds and savings plans did on the other side.'],
      ['Who owns India', 'How much each group keeps, and who does most of the trading.'],
    ],
  },
  'short-interest': {
    path: '/institutions/short-interest', over: 'Institutions, short interest', headline: 'See who bets on a fall, and on what.', points: [
      ['Falling stars', 'The European companies that large firms bet against, and by how much.'],
      ['Hedge funds', 'What they bet on, from gold to the S&P 500.'],
      ['Borrowed money', 'How much hedge funds own for each dollar of their investors.'],
    ],
  },
  'global-flows': {
    path: '/institutions/global-flows', over: 'Institutions, global flows', headline: 'See where the world’s money goes.', points: [
      ['The map', 'The countries that American money went to, and the ones it left.'],
      ['Japan, week by week', 'What foreigners buy there, and what Japan buys abroad.'],
      ['Loans and gold', 'Who lends to the US government, and which countries added the most gold.'],
    ],
  },
  fund: {
    path: '/fund', over: 'Your fund', headline: 'Run a made-up hedge fund through real history.', points: [
      ['True stories', 'Real crashes and real scandals, at the prices of the time.'],
      ['Your decisions', 'Bet on a rise or a fall, borrow, and answer investors who want their money back.'],
      ['Every other way', 'At the end, see how all the other choices would have turned out.'],
    ],
  },
} satisfies Record<string, Page>;
export type PageId = keyof typeof PAGES;

type Still = { alt: string; /** Under the picture: its day, and whose numbers are in it. A lesson has none. */ caption?: string; /** Width and height as shown. The files are twice that. */ wide: [number, number]; phone: [number, number] };
const PAGE = 'This page on 25 December 2026.';
const STILLS: Record<string, Still> = {
  ownership: { wide: [744, 595], phone: [374, 400], caption: `${PAGE} The numbers are what funds told the US Securities and Exchange Commission for 30 September 2026.`, alt: 'Nvidia in the middle, with nine big funds on rings around it. Each name says how much the fund holds, and if it bought or sold.' },
  'order-book': { wide: [744, 446], phone: [374, 408], caption: `${PAGE} Orders from Binance, CC BY-NC-SA 4.0.`, alt: 'Two slopes of waiting orders for Bitcoin. Green orders to buy come down to the price in the middle, and red orders to sell climb after it.' },
  'fii-dii': { wide: [760, 380], phone: [382, 470], caption: `${PAGE} Numbers from SEBI and the Reserve Bank of India.`, alt: 'Two lines from April 2025 to November 2026. What Indian institutions bought climbs to ₹13.09 lakh crore, and foreign investors sold ₹1.88 lakh crore.' },
  'short-interest': { wide: [744, 540], phone: [374, 372], caption: `${PAGE} Numbers from the Autorité des marchés financiers of 22 December 2026, Licence Ouverte 2.0, and from the Autoriteit Financiële Markten of 23 December 2026.`, alt: 'Red stars that fall from a line, one for each company that firms bet against. Akzo Nobel, Renault, and Valeo fell the furthest.' },
  'global-flows': { wide: [744, 408], phone: [374, 226], caption: `${PAGE} Numbers from the US Department of the Treasury for the end of October 2026.`, alt: 'A map of the world. Green and red lines join the United States with the countries its money went to and came back from.' },
  fund: { wide: [744, 336], phone: [374, 298], caption: 'The crash of 2008, one of its stories. Closing prices from Yahoo Finance.', alt: 'A blue line for your fund and a grey one for the S&P 500, from January to October 2008. Both are down about 21%, and what comes next is dark.' },
  'lesson-share': { wide: [760, 426], phone: [374, 476], alt: 'A company cut into 10 slices like a wheel. One slice is lit, and it’s yours.' },
  'lesson-price': { wide: [760, 360], phone: [374, 380], alt: 'A line of prices, with green buyers on the left and red sellers on the right. A new buyer arrives who would pay up to $101.' },
  'lesson-cash': { wide: [760, 408], phone: [374, 416], alt: 'A star at $100 in 1970, and a line that falls away from it. The same $100 buys less and less.' },
  'lesson-way-back': { wide: [744, 510], phone: [374, 446], alt: 'Three columns. You start with $100, lose 50%, then gain 50%, and you have $75.' },
  'lesson-scams': { wide: [760, 450], phone: [374, 522], alt: 'A message with two lit lines. One promises a sure win, and the other wants you to hurry.' },
  'lesson-spread': { wide: [760, 452], phone: [374, 530], alt: 'The bumpy line of money in a single company. Its worst fall, 42%, is marked in red.' },
  'lesson-bonds': { wide: [760, 420], phone: [374, 462], alt: 'A seesaw between two stars. When new bonds pay 5%, the price of yours falls by 15%.' },
  'lesson-indexes': { wide: [760, 432], phone: [374, 602], alt: 'Ten stars of different sizes. The three largest rise and seven fall, and the bright line of the index is still above zero.' },
  'lesson-monthly': { wide: [760, 529], phone: [374, 525], alt: '1,000 made-up years as small stars in piles. In most of them, investing all at once ended ahead.' },
  'lesson-rupee-dollar': { wide: [760, 426], phone: [374, 462], alt: 'The price of a dollar in rupees since 2000. One star marks the day you buy, and another the day you sell.' },
  'lesson-profit-cash': { wide: [760, 462], phone: [374, 474], alt: 'A sky of shops, and a dashed line through it. The shops above it miss a payday, and yours is one of them.' },
  'lesson-fund-filings': { wide: [744, 392], phone: [374, 392], alt: 'What Berkshire Hathaway held on 31 March travels to you like starlight. It’s 50 days old when you read it on 20 May 2020.' },
  'lesson-insiders': { wide: [760, 462], phone: [374, 542], alt: 'A bright horizon under a sky of small stars. One star shines over the line, a few dim ones lie under it, and a large one waits on the line to be sorted.' },
  'lesson-luck-or-skill': { wide: [744, 460], phone: [374, 470], alt: '1,000 dots, sorted by how many years each manager won. One of them won 10 years out of 10.' },
  'lesson-both-sides': { wide: [744, 380], phone: [374, 444], alt: 'A star above a line and its reflection below. After a 10% fall, $130 bet on a rise loses $13, and $70 bet on a fall makes $7.' },
  'lesson-borrowing': { wide: [744, 440], phone: [374, 456], alt: 'A curve that shows how far the market can fall. With 3 times your own money, a 33% fall wipes you out.' },
  'lesson-three-times': { wide: [760, 374], phone: [374, 402], alt: 'The market ends where it began, and a fund that gives 3 times its daily move has lost 26%.' },
  'lesson-options': { wide: [760, 456], phone: [374, 512], alt: 'A line that stays flat at a loss of $4, and climbs once the share costs more than $105.' },
  'lesson-safe-trades': { wide: [760, 492], phone: [374, 446], alt: '1,000 stars, each one a way the year could go. A dashed line crosses them, and whoever is above it has lost everything.' },
  'lesson-cheap-currency': { wide: [760, 485], phone: [374, 469], alt: 'The price of a dollar in yen as a line of stars, one for each day. A bright star marks the day you start, and the line falls through the price at which your money is gone.' },
  'lesson-bank-run': { wide: [760, 401], phone: [374, 423], alt: '1,000 customers of a bank as a queue of stars. The first 300 have their money, and the bank sold bonds at a loss to pay them.' },
  'lesson-gamestop': { wide: [760, 399], phone: [374, 458], alt: 'Stars in piles, one pile for each half hour of trading. The bright ones are a guess, 40 of every 100.' },
  'lesson-big-orders': { wide: [744, 420], phone: [374, 440], alt: 'A share price that dips around a star. Selling everything in 15 minutes costs about $250,000.' },
  'lesson-index-funds': { wide: [760, 482], phone: [374, 476], alt: 'Ten companies joined by thin lines like a constellation. The lines run through your star, and an airline has dropped out.' },
  'lesson-new-listing': { wide: [760, 413], phone: [374, 475], alt: '₹100 of new shares as 100 stars. Half of them have fallen, because people sold them in the first week.' },
};

/** The picture of a locked page (public/sneak-peek), or of a locked lesson, which is called lesson- and its name. */
export const stillOf = (id: string): Still | undefined => STILLS[id];
