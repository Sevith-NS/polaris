import type { Time } from 'lightweight-charts';

/**
 * Chart labels in the exchange's own time zone. lightweight-charts draws every
 * time in UTC, so an Indian stock's 09:15 open would read 03:45. Bars of a day
 * or longer carry a date ('2026-12-24'), which is the same in every zone.
 */
function format(time: Time, timeZone: string | null, options: Intl.DateTimeFormatOptions): string {
  const date = typeof time === 'number' ? new Date(time * 1000)
    : new Date(typeof time === 'string' ? time : Date.UTC(time.year, time.month - 1, time.day));
  return new Intl.DateTimeFormat('en-IN', {
    ...options, hourCycle: options.hour ? 'h23' : undefined, timeZone: typeof time === 'number' ? timeZone ?? 'UTC' : 'UTC',
  }).format(date);
}

const DATE = { day: 'numeric', month: 'short', year: 'numeric' } as const;
const CLOCK = { hour: '2-digit', minute: '2-digit' } as const;
// By lightweight-charts' TickMarkType: year, month, day, and then times.
const TICKS: Intl.DateTimeFormatOptions[] = [{ year: 'numeric' }, { month: 'short' }, { day: 'numeric' }];

/** The label under the crosshair: "24 Dec 2026", with the clock on bars shorter than a day. */
export function barTime(time: Time, timeZone: string | null): string {
  if (typeof time !== 'number') return format(time, timeZone, DATE);
  return `${format(time, timeZone, DATE)}, ${format(time, timeZone, CLOCK)}${timeZone ? '' : ' UTC'}`;
}

/** One label on the time axis. */
export const tickTime = (time: Time, type: number, timeZone: string | null) => format(time, timeZone, TICKS[type] ?? CLOCK);

/** Whose clock the times are on: "Times are in Mumbai time." India's zone is named after Kolkata, but its exchanges are in Mumbai. */
export function zoneNote(timeZone: string | null): string {
  const city = timeZone === 'Asia/Kolkata' ? 'Mumbai' : timeZone?.split('/').slice(1).pop()?.replace(/_/g, ' ');
  return `Times are in ${city ? `${city} time` : timeZone ?? 'UTC'}.`;
}
