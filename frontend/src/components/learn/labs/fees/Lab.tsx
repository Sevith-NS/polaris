'use client';

import { useState } from 'react';
import { FEES, STUDY, sumWords } from '@/lib/learn/fees';
import { BigSum, Note, Notes, Sources } from '../../parts';
import { Paths, type Choice } from './Paths';
import { TwoFunds } from './TwoFunds';

/** "What 2 and 20 really costs": years to drag, and two funds that cancel out while their fees don't. */
export function Lab() {
  const [choice, setChoice] = useState<Choice>({ growth: 8, fee: FEES[0], years: 20 });
  const sum = sumWords(choice.growth, choice.fee);
  return (
    <div className="flex flex-col gap-10">
      <Paths {...choice} onChange={(next) => setChoice((now) => ({ ...now, ...next }))} />
      <TwoFunds />
      <Notes>
        <Note title="What you saw">
          <BigSum><span className="whitespace-nowrap">{sum.first}</span> <span className="whitespace-nowrap">{sum.second}</span></BigSum>
          <p className="text-pretty">{sum.why}</p>
        </Note>
        <Note title="After a bad year">
          <p className="text-pretty">
            A fund that loses money usually gives none of its old fees back. Most have to earn back the loss before they take another cut. That
            only helps if you stay. Many people leave first, and some funds close.
          </p>
        </Note>
        <Note title="What really happened" className="md:col-span-2 xl:col-span-1">
          <dl className="grid gap-x-8 gap-y-4 text-pretty sm:grid-cols-2">
            <div>
              <dt className="text-fg">5,917 hedge funds, 1995 to 2016</dt>
              <dd className="mt-1">
                Contracts asked for 19% of the gain on average. Added up, managers took about {STUDY.took}%. Losing funds, and people leaving
                them, made the difference.
              </dd>
            </div>
            <div>
              <dt className="text-fg">Every $1 made above safe interest</dt>
              <dd className="mt-1">Managers got {STUDY.managers} cents, yearly fee included. Investors got {STUDY.investors}.</dd>
            </div>
          </dl>
          <Sources>
            Estimates by Ben-David, Birru, and Rossi, from the December 2021 draft of a study published in 2026. 2 and 20 is the top of what the
            SEC, a US regulator, calls typical for hedge funds, and 1 and 15 is the bottom. Its economists found that the average dollar in US
            index funds that trade like shares paid 0.12% in 2024.
          </Sources>
        </Note>
      </Notes>
    </div>
  );
}
