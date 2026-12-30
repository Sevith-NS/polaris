'use client';

import { Panel } from '@/components/PageHeader';
import { KV } from '@/components/symbol/PlanPanels';
import type { RulesEvent } from '../../types/agents';
import { formatMoney, formatQuantity, formatShare } from '../../lib/format';

/**
 * What the user's own risk-per-trade setting implies for the computed plan:
 * equity × risk% ÷ per-share risk, capped by cash on a long. Pure arithmetic
 * from the backend, no model; the user decides whether to place anything.
 */
export default function RulesPanel({ rules }: { rules: RulesEvent }) {
  const base = rules.account_currency;
  const sized = rules.shares !== null;
  // With no plan or no size there is a reason in the notes, so the rows only say which it is.
  const size = (text: string) => (sized ? text : 'Not sized');
  return (
    <Panel title="Your rules" level={2} id="desk-rules-h">
      <p className="mb-3 text-body-sm text-fg-2">Worked out from your own risk setting, without AI.</p>

      <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
        <dl>
          <KV label="Risk per trade (Settings)">{rules.risk_pct !== null ? formatShare(rules.risk_pct, 2) : 'Not set'}</KV>
          <KV label="Paper portfolio value">{formatMoney(rules.equity, base, 0)}</KV>
          <KV label="Plan side">{rules.side === 'short' ? 'Short' : rules.side === 'long' ? 'Long' : 'No plan'}</KV>
          <KV label="Entry / stop">
            {rules.entry !== null && rules.stop !== null
              ? `${formatMoney(rules.entry, rules.currency)} / ${formatMoney(rules.stop, rules.currency)}` : 'No plan'}
          </KV>
        </dl>
        <dl>
          <KV label="Shares at your risk">{size(formatQuantity(rules.shares))}</KV>
          <KV label="At risk if stopped">
            <span className={sized ? 'text-down' : undefined}>{size(`−${formatMoney(rules.risk_amount, base)}`)}</span>
          </KV>
          <KV label="Position value">{size(formatMoney(rules.position_value, base))}</KV>
          <KV label="Share of portfolio after">{size(formatShare(rules.pct_of_equity_after))}</KV>
        </dl>
      </div>

      {rules.existing_position && (
        <p className="mt-3 text-body-sm text-fg-2">
          You already hold {formatQuantity(rules.existing_position.shares)}
          {rules.existing_position.pct_of_equity !== null && ` (${formatShare(rules.existing_position.pct_of_equity)} of your paper portfolio)`}.
          {sized && ' The share above includes them.'}
        </p>
      )}
      {rules.capped_by_cash && <p className="mt-2 text-body-sm text-warn">Cash limits this below your risk budget.</p>}
      {rules.notes.map((n) => <p key={n} className="mt-2 text-body-sm text-fg-2">{n}</p>)}

      <p className="mt-3 border-t border-line pt-3 text-caption text-fg-3">
        These numbers follow from your settings and the plan formula. Placing a paper order is up to you,
        from the symbol&apos;s Overview.
      </p>
    </Panel>
  );
}
