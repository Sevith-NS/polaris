import type { LessonContent } from '@/types/learn';

export const newListing: LessonContent = {
  headline: 'People sell the new shares that rose, and keep the ones that fell.',
  intro: 'A company sells its shares to the public for the first time, and a week later many of them have new owners. Guess how much was sold, five times, and check each guess against what India’s market regulator counted.',
  videos: [
    { id: 'bHld1DexgiQ', title: 'What Is IPO? Initial Public Offering In detail | How To Invest In IPOs | Explained For Beginners', by: 'ET Now' },
    { id: '3bJ7DigLqtM', title: "\"54% IPO Shares Sold Within Week; 70% Within Year, 'Flipping' Rampant \"; Says SEBI", by: 'Mint' },
    { id: 'CgMOmRv6xao', title: 'IPO Crorepatis: The New Jhunjhunwalas Of India? SEBI Study On Retail Investors Seek Short-Term Gains', by: 'ET Now' },
  ],
  threads: [
    { title: 'News and talk about Indian shares, and many tips nobody checks', where: 'r/IndianStockMarket', url: 'https://www.reddit.com/r/IndianStockMarket/' },
    { title: 'People talk carefully about investing in India', where: 'r/IndiaInvestments', url: 'https://www.reddit.com/r/IndiaInvestments/' },
    { title: 'General talk about investing, and about new listings', where: 'r/investing', url: 'https://www.reddit.com/r/investing/' },
    { title: 'Long write-ups about companies', where: 'r/SecurityAnalysis', url: 'https://www.reddit.com/r/SecurityAnalysis/' },
    { title: 'First questions about investing, answered simply', where: 'r/investingforbeginners', url: 'https://www.reddit.com/r/investingforbeginners/' },
  ],
};
