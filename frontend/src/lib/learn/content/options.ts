import type { LessonContent } from '@/types/learn';

export const options: LessonContent = {
  headline: 'An option is a fee you pay today for a choice you may never use.',
  intro: 'You pay $4 for the right to buy a share at $105 in three months. Drag the star to choose what the share costs on the last day.',
  videos: [
    { id: 'RR8RJnQMaYY', title: 'Call Option Explained - in simple terms', by: 'Pat Obi' },
    { id: 'A5w-dEgIU1M', title: 'The Equation That Beat Wall Street', by: 'Veritasium' },
    { id: 'kGHWCwXrl_c', title: 'Why 93% F&O Traders Lost Money? | SEBI Report | Futures & Options Trading', by: 'NEWS9 Live' },
  ],
  threads: [
    { title: 'People learn how options work, with a weekly thread for beginners', where: 'r/options', url: 'https://www.reddit.com/r/options/' },
    { title: 'People in India talk carefully about investing, and mostly stay away from options', where: 'r/IndiaInvestments', url: 'https://www.reddit.com/r/IndiaInvestments/' },
    { title: 'People who price options for a living talk about the work', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
  ],
};
