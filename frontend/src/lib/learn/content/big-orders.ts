import type { LessonContent } from '@/types/learn';

export const bigOrders: LessonContent = {
  headline: 'Sell a lot in a hurry, and you push the price down on yourself.',
  intro: 'You start with 1 million shares to sell. Drag the star to choose how long you take.',
  videos: [
    { id: 'hq9waP7goSc', title: 'Dark pools explained', by: 'Marketplace APM' },
    { id: 'TDaFwnOiKVE', title: 'How algorithms shape our world | Kevin Slavin', by: 'TED' },
    { id: 'aq1Ln1UCoEU', title: 'Flash Crash 2010 | VPRO documentary | 2011', by: 'vpro documentary' },
  ],
  threads: [
    { title: 'Execution Algorithms', where: 'r/algotrading', url: 'https://www.reddit.com/r/algotrading/comments/62cuq2/execution_algorithms/' },
    { title: 'Hi, I work in the high frequency trading industry', where: 'r/Economics', url: 'https://www.reddit.com/r/Economics/comments/l7ges/hi_i_work_in_the_high_frequency_trading_industry/' },
    { title: 'Writing your own trading programs', where: 'r/algotrading', url: 'https://www.reddit.com/r/algotrading/' },
    { title: 'How very fast trading works', where: 'r/highfreqtrading', url: 'https://www.reddit.com/r/highfreqtrading/' },
    { title: 'People who build trading models talk about their work', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
    { title: 'People who trade futures compare notes. You can lose more than you put in', where: 'r/FuturesTrading', url: 'https://www.reddit.com/r/FuturesTrading/' },
  ],
};
