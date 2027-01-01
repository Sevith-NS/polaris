import type { LessonContent } from '@/types/learn';

export const scams: LessonContent = {
  headline: 'Every scam tells a new story, and uses the same few old moves.',
  intro: 'Read a message and select the lines that should worry you. Some lines are fine by themselves.',
  videos: [
    { id: 'SBGfHk91Vrk', title: 'How to spot a pyramid scheme - Stacie Bosley', by: 'TED-Ed' },
    { id: 'gJLZRnfstpM', title: "I (almost) got scammed so you don't have to", by: 'Ben Felix' },
    { id: 'FZXKmD7ZUfk', title: 'What Is Online Share Market Scam And How To Spot It | Tech It Out | WION', by: 'WION' },
  ],
  threads: [
    { title: 'Is this a scam? Paste the message, and people tell you what they see', where: 'r/Scams', url: 'https://www.reddit.com/r/Scams/' },
    { title: 'Everyday money in India, with many posts about fake apps and calls', where: 'r/personalfinanceindia', url: 'https://www.reddit.com/r/personalfinanceindia/' },
    { title: 'Everyday money in the UK, and what to do after a scam', where: 'r/UKPersonalFinance', url: 'https://www.reddit.com/r/UKPersonalFinance/' },
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
  ],
};
