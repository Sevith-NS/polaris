import type { LessonContent } from '@/types/learn';

export const fundFilings: LessonContent = {
  headline: 'A fund’s filing is like starlight, old by the time it reaches you.',
  intro: 'Big US investors must show their shares 4 times a year, and they get 45 days to do it. Drag the star to the day you read the filing.',
  videos: [
    { id: '-rqxfidfork', title: 'What investors are watching for in hedge funds\' 13F filings', by: 'CNBC Television' },
    { id: 'OiZtR76idR8', title: 'Michael Burry Says the Media Gets His Trades All Wrong | Against The Rules with Michael Lewis', by: 'Michael Lewis' },
    { id: 'lZdm8v1sBSA', title: 'Hedge Funds, with Dr. Giuseppe Paleologo. Yeshiva College C.S. Summer \'21 Data Science Series.', by: 'Yeshiva CompSci' },
  ],
  threads: [
    { title: 'People talk carefully about companies and their filings', where: 'r/SecurityAnalysis', url: 'https://www.reddit.com/r/SecurityAnalysis/' },
    { title: 'What well-known investors bought, and why', where: 'r/ValueInvesting', url: 'https://www.reddit.com/r/ValueInvesting/' },
    { title: 'One famous manager’s filings, read closely by fans', where: 'r/Burryology', url: 'https://www.reddit.com/r/Burryology/' },
    { title: 'Everyday talk about investing, and about what funds file', where: 'r/investing', url: 'https://www.reddit.com/r/investing/' },
  ],
};
