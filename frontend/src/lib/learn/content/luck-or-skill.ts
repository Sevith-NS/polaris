import type { LessonContent } from '@/types/learn';

export const luckOrSkill: LessonContent = {
  headline: 'Let 1,000 people flip coins, and one of them will look like a genius.',
  intro: 'Each star is somebody who looks after other people’s money. A coin decides whether they beat the market this year. Flip for 10 years, then hire the best one.',
  videos: [
    { id: 'rU4wanoRWbE', title: 'The Myth of Outperforming Funds | Common Sense Investing with Ben Felix', by: 'Ben Felix' },
    { id: '-BS9xiJxA24', title: "Why It's So Hard to Find the Best Fund Managers (Prof. Ken French Explains)", by: 'The Meb Faber Show' },
    { id: 'd6563m9CxzI', title: 'Active Or Passive Funds? What The SPIVA Report Says | Mint Money', by: 'Mint' },
  ],
  threads: [
    { title: 'People who stopped looking for star managers and buy the whole market', where: 'r/Bogleheads', url: 'https://www.reddit.com/r/Bogleheads/' },
    { title: 'Everyday talk about funds, and whether last year’s best one is worth buying', where: 'r/mutualfunds', url: 'https://www.reddit.com/r/mutualfunds/' },
    { title: 'How people who build models tell a real edge from a lucky streak', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
    { title: 'What happens when you test many ideas and keep the luckiest one', where: 'r/algotrading', url: 'https://www.reddit.com/r/algotrading/' },
    { title: 'How sure a result can be, for people who like the maths', where: 'r/econometrics', url: 'https://www.reddit.com/r/econometrics/' },
  ],
};
