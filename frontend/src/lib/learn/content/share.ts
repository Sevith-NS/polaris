import type { LessonContent } from '@/types/learn';

export const share: LessonContent = {
  headline: 'A company cut into more slices is still the same company.',
  intro: 'You and nine friends own a small tea company, one slice each. Cut it into more slices, and then make the company worth more or less.',
  videos: [
    { id: 'p7HKvqRI_Bo', title: 'How does the stock market work? - Oliver Elfenbaum', by: 'TED-Ed' },
    { id: 'fa-VZ-SDxgY', title: 'Price and market capitalization | Stocks and bonds | Finance & Capital Markets | Khan Academy', by: 'Khan Academy' },
    { id: 'rdGqR_3AQ-s', title: "Explained: What does Nvidia's 10-for-1 stock split mean for shareholders?", by: 'Business Standard' },
  ],
  threads: [
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
    { title: 'People talk carefully about investing in India', where: 'r/IndiaInvestments', url: 'https://www.reddit.com/r/IndiaInvestments/' },
    { title: 'People argue about what a whole company is worth', where: 'r/ValueInvesting', url: 'https://www.reddit.com/r/ValueInvesting/' },
    { title: 'Ask why companies sell shares at all. Moderators check the answers', where: 'r/AskEconomics', url: 'https://www.reddit.com/r/AskEconomics/' },
  ],
};
