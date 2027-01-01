'use client';

import { UserButton } from '@clerk/nextjs';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  ChevronRight, Lock, NavAlerts, NavInstitutions, NavFund, NavHome, NavLearn, NavMarkets, NavMore, NavNews, NavPortfolio, NavSettings, NavWatchlists, Search, SlidersHorizontal,
  type IconProps,
} from '@/components/ui/icons';
import { AlertsBell } from '@/components/alerts/AlertsBell';
import { Sheet } from '@/components/ui/Sheet';
import { useBrowserValue } from '@/lib/browser';
import { DISCLAIMER } from '@/lib/legal';
import { useAlertCount } from '@/lib/useAlertCount';
import { CommandPalette } from './CommandPalette';
import { Wordmark } from './Wordmark';

type NavItem = { href: string; label: string; icon: ComponentType<IconProps>; /** Not open to everyone yet. */ peek?: true };

const NAV: NavItem[] = [
  { href: '/home', label: 'Home', icon: NavHome },
  { href: '/markets', label: 'Markets', icon: NavMarkets },
  { href: '/portfolio', label: 'Portfolio', icon: NavPortfolio },
  { href: '/watchlists', label: 'Watchlists', icon: NavWatchlists },
  { href: '/news', label: 'News', icon: NavNews },
  { href: '/alerts', label: 'Alerts', icon: NavAlerts },
  { href: '/institutions', label: 'Institutions', icon: NavInstitutions, peek: true },
  { href: '/fund', label: 'Your fund', icon: NavFund, peek: true },
  { href: '/learn', label: 'Learn', icon: NavLearn },
];

// Where the Alerts badges send you: what fired. (The phone bell opens a popover of it.)
const TRIGGERED_HREF = '/alerts?tab=triggered';

// Phone tab bar: the first three NAV items sit in the bar; the rest live in
// the "More" sheet.
const MORE: NavItem[] = [
  ...NAV.slice(3),
  { href: '/settings', label: 'Settings', icon: NavSettings },
];

const LEGAL = [{ href: '/legal/privacy', label: 'Privacy' }, { href: '/legal/terms', label: 'Terms' }];

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Clerk can be ready before React has taken over the server's page, so its button is only drawn once that has happened. */
function AccountButton() {
  const inBrowser = useBrowserValue(() => true, false);
  return inBrowser && (
    // A finger-sized button around the small picture. Important (!), so Clerk's own styles, which arrive later, can't win.
    <UserButton appearance={{ elements: { userButtonTrigger: 'max-lg:!min-h-11 max-lg:!min-w-11' } }}>
      <UserButton.MenuItems>
        <UserButton.Link label="Settings" labelIcon={<SlidersHorizontal size={14} />} href="/settings" />
      </UserButton.MenuItems>
    </UserButton>
  );
}

/**
 * Signed-in frame (docs/DESIGN.md §7.6). Laptop and up: a floating glass
 * sidebar (icon rail at lg, full at xl). Phone and tablet: a slim glass top
 * bar plus a floating tab bar in thumb reach. Search opens with Ctrl K or /.
 * `locked` is for everybody but the owner: what isn’t open yet keeps a small lock.
 */
export function AppShell({ locked = false, children }: { locked?: boolean; children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const isActive = useActive();
  const moreActive = MORE.some((m) => isActive(m.href));
  const alertCount = useAlertCount();
  const countFor = (href: string) => (href === '/alerts' ? alertCount : 0);
  const openSearch = useCallback(() => setSearchOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="ambient min-h-[100dvh]">
      <a href="#main" className="sr-only z-[70] rounded-sm bg-fg px-3 py-2 text-ink-0 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>

      {/* Laptop and up: floating sidebar. */}
      <aside className="glass fixed bottom-3 left-3 top-3 z-40 hidden w-[76px] flex-col rounded-2xl p-3 lg:flex xl:w-60">
        <Link href="/" aria-label="Polaris, go to the landing page" className="flex h-11 shrink-0 items-center px-2.5">
          <Wordmark className="hidden xl:flex" />
          <Wordmark className="xl:hidden" compact />
        </Link>

        <button type="button" onClick={openSearch}
                className="well mt-4 flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-body-sm text-fg-3 transition-colors duration-fast hover:text-fg xl:justify-between">
          <span className="flex items-center gap-2">
            <Search size={16} />
            <span className="hidden xl:inline">Search</span>
            <span className="sr-only xl:hidden">Search symbols and pages</span>
          </span>
          <kbd className="hidden rounded-sm border border-white/15 px-1.5 text-caption text-fg-2 xl:inline">Ctrl K</kbd>
        </button>

        {/* In a short window the links get less tall, and then they scroll, so your account is always in reach. The padding is room for the focus ring. */}
        <nav aria-label="Main" className="-mx-1 mt-5 flex min-h-0 flex-col gap-1 overflow-y-auto p-1">
          {NAV.map((n) => <SideLink key={n.href} item={n} active={isActive(n.href)} count={countFor(n.href)} locked={locked && n.peek} />)}
        </nav>

        <div className="mt-auto flex shrink-0 flex-col gap-1">
          <SideLink item={{ href: '/settings', label: 'Settings', icon: NavSettings }} active={isActive('/settings')} />
          <div className="mt-3 flex items-center gap-3 border-t border-white/10 px-2 pt-4">
            <AccountButton />
            <p className="hidden text-caption leading-4 text-fg-3 xl:block">Paper trading is simulated. Not advice.</p>
          </div>
        </div>
      </aside>

      {/* Phone and tablet: slim top bar. */}
      <header className="glass sticky top-0 z-40 rounded-none border-x-0 border-t-0 pt-[env(safe-area-inset-top,0px)] lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Link href="/" aria-label="Polaris, go to the landing page"><Wordmark /></Link>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={openSearch} aria-label="Search symbols and pages"
                    className="grid min-h-11 min-w-11 place-items-center rounded-lg text-fg-2 hover:text-fg">
              <Search size={18} />
            </button>
            <AlertsBell count={alertCount} className="relative grid min-h-11 min-w-11 place-items-center rounded-lg text-fg-2 hover:text-fg">
              <NavAlerts size={18} />
              {alertCount > 0 && <CountBadge count={alertCount} className="absolute right-1 top-1.5" />}
            </AlertsBell>
            <AccountButton />
          </div>
        </div>
      </header>

      <div className="flex min-h-[100dvh] flex-col lg:pl-[88px] xl:pl-[16.5rem]">
        <main id="main" tabIndex={-1}
              className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-40 pt-6 outline-none md:px-6 lg:px-8 lg:pb-12 lg:pt-10">
          {children}
        </main>

        <footer className="mx-auto hidden w-full max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-8 pb-6 text-caption text-fg-3 lg:flex">
          <span>{DISCLAIMER}</span>
          <span className="flex gap-4">
            {LEGAL.map(({ href, label }) => <Link key={href} href={href} className="hover:text-fg">{label}</Link>)}
          </span>
        </footer>
      </div>

      {/* Phone and tablet: floating tab bar. */}
      <nav aria-label="Main"
           className="glass fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-40 grid grid-cols-5 rounded-2xl p-1 lg:hidden">
        {NAV.slice(0, 2).map((n) => <TabLink key={n.href} item={n} active={isActive(n.href)} />)}
        <button type="button" onClick={openSearch}
                className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-caption text-fg-3 hover:text-fg">
          <Search size={18} />
          Search
        </button>
        <TabLink item={NAV[2]} active={isActive(NAV[2].href)} />
        <button type="button" onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog" aria-expanded={moreOpen}
                className={clsx('relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-caption transition-colors duration-fast',
                  moreActive ? 'bg-white/[0.08] text-fg' : 'text-fg-3 hover:text-fg')}>
          <NavMore size={18} />
          More
          {alertCount > 0 && <CountBadge count={alertCount} what="alerts" className="absolute right-[22%] top-1.5" />}
          {moreActive && <span className="sr-only">(current section)</span>}
        </button>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <nav aria-label="More">
          <ul className="-mx-2 flex flex-col">
            {MORE.map(({ href, label, icon: Icon, peek }) => (
              <li key={href}>
                <Link href={href} onClick={() => setMoreOpen(false)} aria-current={isActive(href) ? 'page' : undefined}
                      className={clsx('flex min-h-12 items-center gap-3 rounded-lg px-2 text-body transition-colors duration-fast',
                        isActive(href) ? 'bg-white/[0.08] text-fg' : 'text-fg-2 hover:bg-white/[0.04] hover:text-fg')}>
                  <Icon size={18} />
                  {label}
                  {countFor(href) > 0 && <CountBadge count={countFor(href)} className="ml-1" />}
                  {locked && peek && <LockMark />}
                  <ChevronRight size={14} className="ml-auto text-fg-3" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* The page footer is hidden below lg, so these are here too. */}
        <div className="mt-3 border-t border-white/10 pt-2 text-fg-3">
          <div className="flex gap-6">
            {LEGAL.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setMoreOpen(false)} className="flex min-h-11 min-w-11 items-center text-body-sm text-fg-2 hover:text-fg">{label}</Link>
            ))}
          </div>
          <p className="text-caption">{DISCLAIMER}</p>
        </div>
      </Sheet>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

/** New-firings count. The number is the signal, and a screen reader hears "Alerts, 2 new" or "More, 2 new alerts". */
function CountBadge({ count, what, className }: { count: number; what?: string; className?: string }) {
  return (
    <>
      <span className="sr-only">, {count} new {count === 1 ? what?.replace(/s$/, '') : what}</span>
      <span aria-hidden="true"
            className={clsx('min-w-[1.125rem] rounded-full bg-fg px-1 text-center text-[11px] font-medium leading-[18px] text-ink-0 tabular', className)}>
        {count > 99 ? '99+' : count}
      </span>
    </>
  );
}

/** A small lock on a link to a sneak peek. A screen reader hears "Institutions, sneak peek". */
function LockMark({ className }: { className?: string }) {
  return <><span className="sr-only">, sneak peek</span><Lock size={14} className={clsx('text-fg-3', className)} /></>;
}

function SideLink({ item, active, count = 0, locked }: { item: NavItem; active: boolean; count?: number; locked?: boolean }) {
  const Icon = item.icon;
  return (
    <Link href={count ? TRIGGERED_HREF : item.href} aria-current={active ? 'page' : undefined} title={item.label}
          className={clsx(
            'relative flex h-11 min-h-7 items-center justify-center gap-3 rounded-lg px-3 text-body-sm transition-colors duration-fast xl:justify-start',
            active
              ? 'bg-white/[0.08] text-fg shadow-[inset_0_0_0_1px_rgb(255_255_255/0.10)]'
              : 'text-fg-2 hover:bg-white/[0.04] hover:text-fg',
          )}>
      {active && <span aria-hidden="true" className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-fg" />}
      <Icon size={18} />
      <span className="sr-only xl:not-sr-only">{item.label}</span>
      {count > 0 && <CountBadge count={count} className="absolute right-2 top-1.5 xl:static xl:ml-auto" />}
      {locked && <LockMark className="absolute right-1 top-1 xl:static xl:ml-auto" />}
    </Link>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link href={item.href} aria-current={active ? 'page' : undefined}
          className={clsx('flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-caption transition-colors duration-fast',
            active ? 'bg-white/[0.08] text-fg' : 'text-fg-3 hover:text-fg')}>
      <Icon size={18} />
      {item.label}
    </Link>
  );
}
