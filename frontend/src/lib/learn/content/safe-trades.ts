import type { LessonContent } from '@/types/learn';

export const safeTrades: LessonContent = {
  headline: 'You can be right about a price, and lose everything before it gets there.',
  intro: 'Two bonds pay the same amount on the same day, and one is $1 cheaper. In a year the $1 is yours. It’s so little that people borrow to make it more, and then they can’t wait a year. Choose how much to borrow, and watch 1,000 ways the year could go.',
  videos: [
    { id: 'Ft4TMtamMKs', title: 'The Failure of Long Term Capital Management', by: 'Ludwig Chincarini' },
    { id: 'UbryvB60Tuc', title: 'The Hedge Fund That Nearly Froze the Financial System | LTCM', by: "Ryan O'Connell, CFA, FRM" },
    { id: 'uDaFGR1wDss', title: 'How Financial Regulation Fed a Treasury Bond Crisis', by: 'Chicago Booth Review' },
  ],
  threads: [
    { title: 'People ask how bonds work and why their prices move', where: 'r/bonds', url: 'https://www.reddit.com/r/bonds/' },
    { title: 'People who trade small price gaps for a living talk about the work', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
    { title: 'Articles about past crashes, including famous fund failures', where: 'r/EconomicHistory', url: 'https://www.reddit.com/r/EconomicHistory/' },
    { title: 'Ask an economics question, and moderators check the answers', where: 'r/AskEconomics', url: 'https://www.reddit.com/r/AskEconomics/' },
    { title: 'New official numbers and bank notes, including on government bonds', where: 'r/econmonitor', url: 'https://www.reddit.com/r/econmonitor/' },
  ],
};
