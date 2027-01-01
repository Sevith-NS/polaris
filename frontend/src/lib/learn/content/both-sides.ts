import type { LessonContent } from '@/types/learn';

export const bothSides: LessonContent = {
  headline: 'Betting both ways can protect you from the market, but not from the crowd.',
  intro: 'Drag the star up to bet on a rise. Drag its reflection down to bet on a fall. Then make them match.',
  videos: [
    { id: 'CAs_aX95tVQ', title: 'How Short Selling Works', by: 'The Plain Bagel' },
    { id: 'nTco9qQ2elM', title: 'Hedge fund strategies: Long short 1 | Finance & Capital Markets | Khan Academy', by: 'Khan Academy' },
    { id: 'hWX8V9KSZM8', title: 'A conversation with Renaissance Technologies CEO Peter Brown', by: 'Goldman Sachs' },
  ],
  threads: [
    { title: 'Short Selling: Much more than you wanted to know', where: 'r/slatestarcodex', url: 'https://www.reddit.com/r/slatestarcodex/comments/la88gv/short_selling_much_more_than_you_wanted_to_know/' },
    { title: 'Trading like this for a living', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
    { title: 'Long write-ups about companies, some on why a price is too high', where: 'r/SecurityAnalysis', url: 'https://www.reddit.com/r/SecurityAnalysis/' },
    { title: 'People argue about what a company is worth', where: 'r/ValueInvesting', url: 'https://www.reddit.com/r/ValueInvesting/' },
    { title: 'Everyday talk about investing, and about bets on a fall', where: 'r/investing', url: 'https://www.reddit.com/r/investing/' },
  ],
};
