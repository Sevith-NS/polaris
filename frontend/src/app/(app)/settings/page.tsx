'use client';

import { UserProfile, useClerk } from '@clerk/nextjs';
import clsx from 'clsx';
import { useState, type FormEvent } from 'react';
import { LegalLinks } from '@/app/legal/LegalLinks';
import { Brokers } from '@/components/settings/Brokers';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, describedBy, inputClass } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { ErrorState, LoadingBlock } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { usePortfolio } from '@/context/PortfolioContext';
import { API_BASE, apiDelete, apiPatch, errorMessage } from '@/lib/api';
import { announceBrokersChanged } from '@/lib/brokers';
import { currencyOptions } from '@/lib/currency';
import { MARKETS_NOTE, OFFERED_MARKETS, offeredOf, toggled } from '@/lib/markets';
import { refresh as load } from '@/lib/useApi';
import type { Profile } from '@/types/api';

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="glass flex flex-col gap-4 rounded-2xl p-5 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id={id} className="flex items-center gap-3 text-micro uppercase text-fg"><span aria-hidden="true" className="ring-dot text-fg" />{title}</h2>
        {intro && <p className="max-w-prose text-body-sm text-fg-2">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Preferences({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const toast = useToast();
  const { accounts, account } = usePortfolio();
  const [currency, setCurrency] = useState(profile.base_currency);
  const [risk, setRisk] = useState(profile.risk_per_trade_pct);
  // Markets saved before only India and the US were offered don't show. Saving with one of the two ticked drops them.
  const saved = offeredOf(profile.markets);
  const [markets, setMarkets] = useState(saved);
  const [saving, setSaving] = useState(false);
  const riskNum = Number(risk);
  const riskError = !(riskNum > 0 && riskNum <= 10) ? 'Use a number between 0.1 and 10.' : null;
  const dirty = currency !== profile.base_currency || Number(risk) !== Number(profile.risk_per_trade_pct) || markets.join() !== saved.join();
  // With neither saved, an empty form is no mistake: the risk can still change on its own.
  const missing = !markets.length && saved.length > 0;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (riskError || missing) return;
    setSaving(true);
    try {
      await apiPatch('/api/me', { base_currency: currency, risk_per_trade_pct: riskNum.toFixed(2), ...(markets.length ? { markets } : {}) });
      onSaved();
      if (currency !== profile.base_currency) {
        // Real totals come from the API in this currency. Nothing on this screen reads them, so they are asked for here.
        accounts.filter((a) => a.sync?.status === 'connected').forEach((a) => void load(`/api/accounts/${a.id}/holdings`, true));
        announceBrokersChanged(); // and in other tabs
      }
      toast.show({ message: 'Preferences saved' });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex max-w-xl flex-col gap-5" noValidate>
      <Field id="pref-currency" label="Show real holdings in"
             hint={`Your paper portfolio stays in ${account ? `${account.currency}, ` : ''}the currency it started in.`}>
        <Select id="pref-currency" value={currency} onChange={setCurrency} options={currencyOptions(profile.base_currency)} />
      </Field>
      <Field id="pref-risk" label="Risk per trade (%)" error={riskError} hint="Used to work out the size in every plan.">
        <input id="pref-risk" inputMode="decimal" value={risk} onChange={(e) => setRisk(e.target.value)}
               aria-invalid={Boolean(riskError)} aria-describedby={describedBy('pref-risk', Boolean(riskError))} className={inputClass} />
      </Field>
      <fieldset aria-describedby="pref-markets" className="flex flex-col gap-2">
        <legend className="mb-1.5 text-table text-fg-2">Markets you trade</legend>
        <p id="pref-markets" className="text-caption text-fg-3">{MARKETS_NOTE}</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {OFFERED_MARKETS.map((m) => {
            const on = markets.includes(m.id);
            return (
              <label key={m.id} className={clsx('flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-body-sm transition-colors duration-fast',
                on ? 'border-fg bg-white/[0.06]' : 'border-white/15 hover:border-white/30')}>
                <input type="checkbox" checked={on} className="accent-fg"
                       onChange={() => setMarkets(toggled(markets, m.id))} />
                {m.label}
              </label>
            );
          })}
        </div>
        {missing && <p role="alert" className="text-caption text-down">Pick at least one market.</p>}
      </fieldset>
      <div><Button type="submit" loading={saving} disabled={!dirty || Boolean(riskError) || missing}>Save preferences</Button></div>
    </form>
  );
}

function DataAndPrivacy() {
  const { signOut, user } = useClerk();
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const exportData = async () => {
    setExporting(true);
    try {
      const res = await fetch(`${API_BASE}/api/me/export`);
      if (!res.ok) throw new Error('export failed');
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: 'polaris-export.json' });
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.show({ message: 'The export didn’t download. Try again in a moment.', tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setError('');
    try {
      await apiDelete('/api/me', { confirm_email: email });
      await signOut({ redirectUrl: '/' });
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <p className="text-body-sm text-fg-2">Download everything Polaris stores about you. That covers your profile, paper account, every fill, watchlists, desk notes, alerts and chats. Broker data isn&apos;t stored, so it isn&apos;t in the file.</p>
        <Button variant="secondary" onClick={exportData} loading={exporting}>Export my data</Button>
      </div>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-6">
        <p className="text-body-sm text-fg-2">Delete your account and all of its data. This can&apos;t be undone.</p>
        <Button variant="danger" onClick={() => setOpen(true)}>Delete my account</Button>
      </div>
      <Dialog open={open} onClose={() => { setOpen(false); setEmail(''); setError(''); }} title="Delete your account">
        <form onSubmit={remove} className="flex flex-col gap-4" noValidate>
          <p className="text-body-sm text-fg-2">
            This permanently deletes your sign-in, paper account, fills, watchlists, desk notes, alerts and chats. Export first if you want a copy.
          </p>
          <Field id="confirm-email" label={`Type your email${user?.primaryEmailAddress ? ` (${user.primaryEmailAddress.emailAddress})` : ''} to confirm`} error={error || null}>
            <input id="confirm-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)}
                   aria-invalid={Boolean(error)} aria-describedby={error ? 'confirm-email-error' : undefined} className={inputClass} />
          </Field>
          <Button type="submit" variant="danger" loading={deleting}
                  disabled={!email.trim() || email.trim().toLowerCase() !== user?.primaryEmailAddress?.emailAddress.toLowerCase()}>
            Delete everything
          </Button>
        </form>
      </Dialog>
    </div>
  );
}

export default function Settings() {
  const { profile, profileError, refresh } = usePortfolio();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-silver text-h2 font-normal tracking-[-0.03em] md:text-[40px] md:leading-[44px]">Settings</h1>

      <Section id="security-h" title="Account and security"
               intro="Your email, password, two-step verification and the devices signed in to Polaris. Turn on two-step verification to protect your account.">
        <div className="max-w-full overflow-x-auto">
          {/* Clerk draws this after the page. The placeholder is about as tall, so the sections below stay put. */}
          <UserProfile routing="hash" fallback={<LoadingBlock lines={29} label="Loading your account" />} appearance={{ elements: { rootBox: 'w-full', cardBox: 'w-full max-w-none border border-white/10' } }} />
        </div>
      </Section>

      <Section id="brokers-h" title="Brokers"
               intro="Read-only connections that bring your real holdings into Polaris. Real holdings are kept apart from paper ones.">
        <Brokers />
      </Section>

      <Section id="prefs-h" title="Trading preferences">
        {profile ? <Preferences key={[profile.base_currency, profile.risk_per_trade_pct, ...profile.markets].join()} profile={profile} onSaved={() => void refresh()} />
          : profileError ? <ErrorState error={profileError} title="Couldn't load your preferences" onRetry={() => void refresh()} />
          : <LoadingBlock lines={16} label="Loading preferences" />}
      </Section>

      <Section id="data-h" title="Data and privacy">
        <DataAndPrivacy />
      </Section>

      <LegalLinks className="lg:hidden" />
    </div>
  );
}
