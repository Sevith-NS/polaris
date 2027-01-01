import type { LessonContent } from '@/types/learn';

export const indexes: LessonContent = {
  headline: 'An index can rise on a day when most of its companies fall.',
  intro: 'Each star is a company, and its size is how much it counts. Select one to push it down. How many can fall before the index does?',
  videos: [
    { id: 'msxI9t8otBM', title: 'How the S&P 500 is calculated | Charts that Count', by: 'Financial Times' },
    { id: 'h6nHqwkZOZg', title: 'Is the S&P 500 Too Concentrated?', by: 'The Plain Bagel' },
    { id: 'dIzd672k8FA', title: "S&P 500 Market Cap vs. Equal Weight: What's the difference?", by: 'Yahoo Finance' },
  ],
  threads: [
    { title: 'People who buy a whole index, and what’s in it', where: 'r/Bogleheads', url: 'https://www.reddit.com/r/Bogleheads/' },
    { title: 'Funds that follow an index, and how they count', where: 'r/ETFs', url: 'https://www.reddit.com/r/ETFs/' },
    { title: 'What moved the largest companies today', where: 'r/stocks', url: 'https://www.reddit.com/r/stocks/' },
    { title: 'People in India talk carefully about index funds', where: 'r/IndiaInvestments', url: 'https://www.reddit.com/r/IndiaInvestments/' },
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
  ],
};
