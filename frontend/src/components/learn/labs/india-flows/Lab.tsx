'use client';

import { useState } from 'react';
import { MONTHS, START, tally, type View } from '@/lib/learn/india-flows';
import { BigSum, Note, Notes, Sources } from '../../parts';
import { OtherSide } from './OtherSide';
import { Sky } from './Sky';

/** "Who moves India's market": 63 months of foreign money and prices, and who was on the other side. */
export function Lab() {
  const [month, setMonth] = useState(START);
  const [view, setView] = useState<View>('same');
  return (
    <div className="flex flex-col gap-10">
      <Sky month={month} view={view} onMonth={setMonth} onView={setView} />
      <OtherSide />
      <Notes>
        <Note title="What you saw">
          <BigSum>{tally('same')} of {MONTHS.length}, then {tally('after')}</BigSum>
          <p>
            Money and prices often went the same way in the same month. Yet the market rose in 19 of the 36 months when money left. A month later the link was gone, and
            the market rose about 2 times in 3 whichever way the money had gone.
          </p>
        </Note>
        <Note title="Why it fools people">
          <p>
            Moving together doesn’t say who pushed. The same news can move both, and money also follows prices. In 23 of the 27 months when money came in, the market
            had already risen the month before. When money left, that was true about half the time. Studies disagree about which leads. One from 2002 said prices. One
            from 2020 said money, but only in the pandemic.
          </p>
        </Note>
        <Note title="What really happened" className="md:col-span-2 xl:col-span-1">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-fg">March 2026</dt>
              <dd className="mt-1">
                During the US-Iran conflict, foreign investors took out a record ₹1.18 lakh crore. Indian mutual funds put in a record ₹98,833 crore. The market fell 11.0%.
              </dd>
            </div>
            <div>
              <dt className="text-fg">April 2026</dt>
              <dd className="mt-1">Foreign investors took out another ₹60,847 crore. The market rose 12.3%, the best of all 63 months.</dd>
            </div>
          </dl>
          <Sources>
            Foreign money is net buying of shares by foreign portfolio investors, up to June 2026. That and the market’s values are from the Reserve Bank of India’s July 2026
            handbook. The rest is from SEBI, the market regulator, in its bulletins up to August 2026 and its yearly reports. The 2020 study, in Asian Economics Letters, describes
            the older one.
          </Sources>
        </Note>
      </Notes>
    </div>
  );
}
