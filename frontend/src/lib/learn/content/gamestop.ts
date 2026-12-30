import type { LessonContent } from '@/types/learn';

export const gamestop: LessonContent = {
  headline: 'The famous story about GameStop leaves out most of the buyers.',
  intro: 'In January 2021, the shares of a chain of game shops went from $20 to $347 in 16 days. People say that hedge funds had bet on a fall, and had to buy when the price rose. Guess how much of the buying was theirs, then check.',
  videos: [
    { id: '3UOJ5tTZEZI', title: 'Everything You Thought You Knew About GameStop Was Wrong!', by: 'Patrick Boyle' },
    { id: 'x2J9s4HMJCY', title: 'What is Short Selling | Office Hours with Gary Gensler', by: 'U.S. Securities and Exchange Commission' },
    { id: 'ggRH4l1FY3o', title: 'Long-awaited SEC report on GameStop is out', by: 'CNBC Television' },
  ],
  threads: [
    { title: 'News stories explained to people who missed them', where: 'r/OutOfTheLoop', url: 'https://www.reddit.com/r/OutOfTheLoop/' },
    { title: 'Hard things such as short selling in simple words', where: 'r/explainlikeimfive', url: 'https://www.reddit.com/r/explainlikeimfive/' },
    { title: 'Ask what really happened, and moderators check the answers', where: 'r/AskEconomics', url: 'https://www.reddit.com/r/AskEconomics/' },
    { title: 'People who still believe in GameStop, and many of them reject the regulator’s report', where: 'r/Superstonk', url: 'https://www.reddit.com/r/Superstonk/' },
    { title: 'Jokes and very large bets, so don’t copy them', where: 'r/wallstreetbets', url: 'https://www.reddit.com/r/wallstreetbets/' },
  ],
};
