'use client';

import { useEffect } from 'react';
import { lensPixels } from '@/lib/lens';

const GLASS = '.landing-glass :is(.glass, .glass-hero, .btn-solid, .btn-frost)';
const SVG = 'http://www.w3.org/2000/svg';

function svg(name: string, attributes: Record<string, string | number>) {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
}

/** Drawn at half size: a bend is smooth, so the browser can stretch it, and it takes a quarter of the time. */
function picture(width: number, height: number, rim: number, radius: number) {
  const w = Math.ceil(width / 2), h = Math.ceil(height / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')?.putImageData(new ImageData(lensPixels(w, h, rim / 2, Math.min(radius / 2, w / 2, h / 2)), w, h), 0, 0);
  return canvas.toDataURL();
}

/**
 * Cuts a lens to the size of every glass card and button on the landing page, so
 * the background bends at their edges (docs/DESIGN.md, v4 overrides). Only
 * Chromium can filter what's behind an element with SVG. Everyone else keeps the
 * blur from globals.css, and so does anyone who asked for less transparency.
 */
export function GlassLens() {
  useEffect(() => {
    if (!/Chrom(e|ium)\//.test(navigator.userAgent) || matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
    const defs = svg('svg', { 'aria-hidden': 'true', width: 0, height: 0 });
    defs.style.position = 'absolute';
    document.body.append(defs);
    const lenses = new Map<HTMLElement, { size: string; filter: SVGElement }>();
    let made = 0;

    const cut = (el: HTMLElement) => {
      const w = el.offsetWidth, h = el.offsetHeight, size = `${w} ${h}`;
      const old = lenses.get(el);
      if (!w || !h || old?.size === size) return;
      const button = el.matches('.btn-solid, .btn-frost');
      const radius = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, h / 2, w / 2);
      const box = { x: 0, y: 0, width: w, height: h };
      const filter = svg('filter', { ...box, id: `lens-${made++}`, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
      filter.append(
        svg('feImage', { ...box, href: picture(w, h, button ? h * 0.46 : 26, radius), preserveAspectRatio: 'none', result: 'lens' }),
        svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'lens', scale: button ? h * 0.9 : 58, xChannelSelector: 'R', yChannelSelector: 'G' }),
      );
      defs.append(filter);
      el.style.backdropFilter = `url(#${filter.id}) var(--see)`;
      old?.filter.remove();
      lenses.set(el, { size, filter });
    };

    // One at a time, so the page can still scroll while they're cut.
    const waiting = new Set<HTMLElement>();
    let turn = 0;
    const next = () => {
      const [el] = waiting;
      if (el) {
        waiting.delete(el);
        if (el.isConnected) cut(el);
      }
      turn = waiting.size ? window.setTimeout(next, 16) : 0;
    };
    const sizes = new ResizeObserver((entries) => {
      for (const { target } of entries) waiting.add(target as HTMLElement);
      turn ||= window.setTimeout(next, 0);
    });

    // The market cards stream in after the page, so new glass gets its lens when it arrives.
    const scan = () => {
      document.querySelectorAll<HTMLElement>(GLASS).forEach((el) => sizes.observe(el)); // observing twice does nothing
      for (const [el, { filter }] of lenses) {
        if (el.isConnected) continue;
        sizes.unobserve(el);
        filter.remove();
        lenses.delete(el);
      }
    };
    let wait = window.setTimeout(scan, 250); // after React has taken over the server's page
    const arrivals = new MutationObserver((changes) => {
      if (changes.every((c) => defs.contains(c.target))) return;
      window.clearTimeout(wait);
      wait = window.setTimeout(scan, 250);
    });
    arrivals.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(turn);
      arrivals.disconnect();
      sizes.disconnect();
      defs.remove();
      for (const el of lenses.keys()) el.style.backdropFilter = '';
    };
  }, []);
  return null;
}
