import type { LessonContent } from '@/types/learn';

export const price: LessonContent = {
  headline: 'A price is only the last deal between one buyer and one seller.',
  intro: 'You run a small market. Orders arrive one at a time, and you say who deals with whom. Then you send in one big order and watch the price run.',
  videos: [
    { id: 'F3QpgXBtDeo', title: 'How The Stock Exchange Works (For Dummies)', by: 'Kurzgesagt – In a Nutshell' },
    { id: 'BJt6PGKeO9I', title: 'Limit order book / Fundamentals of trading / Episode 4', by: 'Initial Return' },
    { id: 'hKaA5miGvp0', title: 'What is a fat-finger alias freak trade?', by: 'Business Standard' },
  ],
  threads: [
    { title: 'First questions about buying and selling shares, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
    { title: 'Ask how prices are made. Moderators check the answers', where: 'r/AskEconomics', url: 'https://www.reddit.com/r/AskEconomics/' },
    { title: 'People who write programs that trade share what worked and what failed', where: 'r/algotrading', url: 'https://www.reddit.com/r/algotrading/' },
    { title: 'People who build trading models for a living talk about the work', where: 'r/quant', url: 'https://www.reddit.com/r/quant/' },
  ],
};
