/** A free place to go on learning, away from Polaris. */
export type Place = { name: string; says: string; url: string };

const reddit = (name: string, says: string): Place => ({ name: `r/${name}`, says, url: `https://www.reddit.com/r/${name}/` });

/** Picked by hand, and opened on 25 December 2026. Reddit lets no program in, so its communities come from a public count of their members and topics. */
export const PLACES: { name: string; places: Place[] }[] = [
  {
    name: 'Courses and books', places: [
      { name: 'Financial Markets', says: 'Robert Shiller’s lectures at Yale, recorded in 2011.', url: 'https://oyc.yale.edu/economics/econ-252' },
      { name: 'Finance Theory I', says: 'Andrew Lo’s lectures at MIT, for people who like maths.', url: 'https://ocw.mit.edu/courses/15-401-finance-theory-i-fall-2008/' },
      { name: 'Money Skills', says: 'Short videos on everyday money, from Marginal Revolution University.', url: 'https://learn.mru.org/courses/money-skills' },
      { name: 'The Economy', says: 'A whole textbook on how economies work, from CORE Econ.', url: 'https://books.core-econ.org/the-economy/index.html' },
      { name: 'Principles of Finance', says: 'The textbook of a first finance course, from OpenStax.', url: 'https://openstax.org/details/books/principles-finance' },
    ],
  },
  {
    name: 'For India', places: [
      { name: 'Varsity', says: 'Zerodha, a broker, explains shares, futures, and options in chapters.', url: 'https://zerodha.com/varsity/' },
      { name: 'NCFE', says: 'A free course from a centre that India’s financial regulators set up.', url: 'https://ncfe.org.in/' },
      reddit('IndiaInvestments', 'Questions about investing, insurance, and the economy.'),
      reddit('mutualfunds', 'People who pick their own mutual funds compare notes.'),
      reddit('personalfinanceindia', 'Everyday money, such as saving, loans, and salaries.'),
    ],
  },
  {
    name: 'Investing', places: [
      { name: 'If You Can', says: 'A short free book by William Bernstein about saving for decades.', url: 'https://www.efficientfrontier.com/ef/0adhoc/ifyoucan.pdf' },
      reddit('Bogleheads', 'People who buy the whole market cheaply and keep it for decades.'),
      reddit('investingforbeginners', 'First questions, answered in plain words.'),
      reddit('investing', 'General talk about investing, mostly from the US.'),
    ],
  },
  {
    name: 'Reading companies', places: [
      { name: 'Accounting class', says: 'Aswath Damodaran of New York University teaches how to read accounts.', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/webcastacctg.htm' },
      reddit('SecurityAnalysis', 'Long write-ups about companies, and letters from fund managers.'),
      reddit('ValueInvesting', 'People argue about what a company is worth.'),
    ],
  },
  {
    name: 'The economy', places: [
      { name: 'What is inflation?', says: 'The Bank of England explains it on one page.', url: 'https://www.bankofengland.co.uk/explainers/what-is-inflation' },
      reddit('AskEconomics', 'Ask anything. Moderators check the answers before they show.'),
      reddit('econmonitor', 'New official numbers and bank notes, without opinions.'),
      reddit('EconomicHistory', 'How economies worked, and broke, in the past.'),
    ],
  },
  {
    name: 'Quant work and careers', places: [
      reddit('quant', 'People who build trading models for a living talk about the work.'),
      reddit('algotrading', 'People who write programs that trade share what worked and what failed.'),
      reddit('FinancialCareers', 'Finance jobs, interviews, and pay, mostly at US banks.'),
      reddit('CFA', 'People studying for the CFA exams help each other.'),
    ],
  },
];
