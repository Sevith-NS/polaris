import type { LessonContent } from '@/types/learn';

export const indexFunds: LessonContent = {
  headline: 'Some buyers have no choice, and everybody knows when they’ll come.',
  intro: 'An index is a list. This one is the ten largest companies. Index funds must hold what’s on the list, so when a company gets in, they buy it that same day, at any price. Lift your company onto the list, and see who drops out.',
  videos: [
    { id: 'ssuaVMbRtCo', title: "Why Index Funds Aren't Going to Break the Market | Common Sense Investing with Ben Felix", by: 'Ben Felix' },
    { id: '7muCjZjykDE', title: 'Are Passive Index Funds Driving the Stock Market Bubble?', by: 'PensionCraft' },
    { id: 'kVwesHcxQFo', title: 'Why Tesla was added to the S&P 500 and what it could mean for investors', by: 'Yahoo Finance' },
  ],
  threads: [
    { title: 'People who buy cheap funds that hold the whole market', where: 'r/Bogleheads', url: 'https://www.reddit.com/r/Bogleheads/' },
    { title: 'People compare funds that trade like shares', where: 'r/ETFs', url: 'https://www.reddit.com/r/ETFs/' },
    { title: 'People in India compare funds, including index funds', where: 'r/mutualfunds', url: 'https://www.reddit.com/r/mutualfunds/' },
    { title: 'General talk about investing, including what joining an index does', where: 'r/investing', url: 'https://www.reddit.com/r/investing/' },
    { title: 'People argue about whether index funds bend prices', where: 'r/ValueInvesting', url: 'https://www.reddit.com/r/ValueInvesting/' },
  ],
};
