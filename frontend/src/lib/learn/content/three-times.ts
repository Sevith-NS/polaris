import type { LessonContent } from '@/types/learn';

export const threeTimes: LessonContent = {
  headline: 'The market came back to where it began. Your fund didn’t.',
  intro: 'Some funds move 3 times as much as the market, every day. Shake the market and bring it back to where it began, and then look at what your $100 became.',
  videos: [
    { id: 'ACe5nkbEnT8', title: 'Leveraged ETFs explained', by: 'Yahoo Finance' },
    { id: 'BPgrZRERvFE', title: 'Leveraged ETFs: Is compounding decay really a thing?', by: 'Martin Geissmann' },
    { id: 'x6lEVjufch0', title: 'The Truth About Leveraged ETFs | Rational Reminder 430', by: 'The Rational Reminder Podcast' },
  ],
  threads: [
    { title: 'People who hold these funds argue about how long you can', where: 'r/LETFs', url: 'https://www.reddit.com/r/LETFs/' },
    { title: 'People compare funds that trade like shares', where: 'r/ETFs', url: 'https://www.reddit.com/r/ETFs/' },
    { title: 'People who keep it simple, and why most of them stay away from these', where: 'r/Bogleheads', url: 'https://www.reddit.com/r/Bogleheads/' },
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
  ],
};
