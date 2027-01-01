import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';

/*
 * The paid part is only on the owner's computer (docs/ARCHITECTURE.md §5.5). GitHub has Polaris without it, and that
 * copy has to build and run. So whatever the public code asks the paid part for needs a stand-in with the same address.
 */
const SRC = join(__dirname, '..');
const filesUnder = (dir: string): string[] => existsSync(dir)
  ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? filesUnder(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []) : [];
const open = filesUnder(SRC).filter((f) => !relative(SRC, f).startsWith('paid/'));
const bare = (dir: string) => filesUnder(join(SRC, dir)).map((f) => relative(join(SRC, dir), f).replace(/\.tsx?$/, ''));

const asked = new Set(open.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/['"]@\/paid\/([\w\-/]+)['"]/g)].map((m) => m[1])));

test('everything the public code takes from the paid part has a stand-in', () => {
  assert.ok(asked.size >= 9, 'found too few imports, so this test looks in the wrong place');
  assert.deepEqual([...asked].filter((path) => !bare('without-paid').includes(path)), []);
});

test('nothing reaches into the paid part any other way', () => {
  for (const f of open) assert.doesNotMatch(readFileSync(f, 'utf8'), /(from|import\()\s*['"](\.{1,2}\/)+(src\/)?paid\//, f);
  for (const path of asked) assert.match(path, /^(pages\/[a-z-]+|learn\/labs|here)$/, 'the public code should only know the paid part’s front doors');
});

test('Tailwind reads every folder with a screen in it, the paid part too', () => {
  // A folder it doesn't read keeps its text and loses its layout, and no other test sees that.
  const read = [...readFileSync(join(SRC, '../tailwind.config.js'), 'utf8').matchAll(/"\.\/src\/([\w-]+)\/\*\*\//g)].map((m) => m[1]);
  const screens = filesUnder(SRC).filter((f) => f.endsWith('.tsx') && readFileSync(f, 'utf8').includes('className=')).map((f) => relative(SRC, f).split('/')[0]);
  assert.deepEqual([...new Set([...screens, 'paid'])].filter((folder) => !read.includes(folder)), []);
});

test('Git and Vercel leave the paid part on this computer, and every copy of it', () => {
  const rules = (file: string) => (existsSync(join(SRC, '..', file)) ? readFileSync(join(SRC, '..', file), 'utf8') : '').split('\n').map((l) => l.trim());
  // On a Mac, Duplicate makes "paid copy" and Compress makes a zip, both right beside the folder.
  for (const rule of ['paid*/', '*.zip', '*.tar*', '*.tgz']) assert.ok(rules('../.gitignore').includes(rule), rule);
  // Vercel's own program reads only the file in the folder it starts in.
  assert.ok(rules('.vercelignore').includes('src/paid*'));
  assert.ok(rules('../.vercelignore').includes('frontend/src/paid*'));
});

test('started on this computer, Polaris answers only this computer', () => {
  // The development pages have no gate, so with the paid part here they'd show it to everybody on the same network.
  const { scripts } = JSON.parse(readFileSync(join(SRC, '../package.json'), 'utf8')) as { scripts: Record<string, string> };
  for (const name of ['dev', 'start']) assert.match(scripts[name], / -H localhost$/, name);
});

test('the public styles have nothing that only the paid part uses', () => {
  assert.doesNotMatch(readFileSync(join(SRC, 'app/globals.css'), 'utf8'), /src\/paid/);
});

const here = { skip: !existsSync(join(SRC, 'paid')) && 'only on the owner’s computer' };

test('where the paid part is, each stand-in has the page it stands in for', here, () => {
  const real = bare('paid');
  assert.deepEqual(bare('without-paid').filter((path) => path !== 'nothing' && !real.includes(path)), []);
});

test('a page’s code is fetched only by somebody who opens the page', here, () => {
  // Next sends along the scripts of everything a page imports, also when the gate only shows the sneak peek.
  const doors = readdirSync(join(SRC, 'paid/pages')).filter((f) => f !== 'story.tsx'); // that one is made on the server, and its games are in plays.tsx
  assert.ok(doors.length >= 6);
  for (const file of doors) {
    const code = readFileSync(join(SRC, 'paid/pages', file), 'utf8');
    assert.match(code, /^'use client';/, file);
    assert.match(code, /export default dynamic\(\(\) => import\('\.\.\//, file);
    assert.doesNotMatch(code, / from '\.\.\//, file);
  }
  assert.doesNotMatch(readFileSync(join(SRC, 'paid/fund/plays.tsx'), 'utf8'), / from '\.\/Fund'/);
});
