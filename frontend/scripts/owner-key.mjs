/*
 * Makes the owner's access key and password for the paid part (docs/ARCHITECTURE.md §5.5).
 * Run it in a terminal with `npm run owner-key`. It saves a hash of the two in the settings of the web app
 * and of the API on this computer, and prints none of what's in those files.
 */
import { randomBytes, randomInt, scryptSync } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz'; // none that look alike
const four = () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const newAccessKey = () => `polaris-${four()}-${four()}-${four()}`;

/** What OWNER_KEY holds. src/lib/owner.ts checks a key and a password against it. */
export function settingFor(accessKey, password) {
  const salt = randomBytes(16);
  const hash = scryptSync(`${accessKey}\n${password}`, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `s1.${salt.toString('base64url')}.${hash.toString('base64url')}`;
}

/** The text of a settings file with OWNER_KEY in it. Everything else stays as it was. */
export function withOwnerKey(text, setting) {
  const line = `OWNER_KEY=${setting}`;
  if (/^OWNER_KEY=.*$/m.test(text)) return text.replace(/^OWNER_KEY=.*$/m, line);
  return `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
}

/** Written beside the file first, so a crash never leaves half of your settings. Only you can read it. */
export function save(file, setting) {
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const mode = existsSync(file) ? statSync(file).mode & 0o777 : 0o600;
  const draft = `${file}.new.tmp`;
  writeFileSync(draft, withOwnerKey(text, setting), { mode });
  chmodSync(draft, mode);
  renameSync(draft, file);
}

/** One line from the terminal, which doesn't show it when it's a `secret`. */
function ask(question, secret = false) {
  const { stdin, stdout } = process;
  stdout.write(`${question}\n> `);
  return new Promise((done) => {
    let typed = '';
    const read = (chunk) => {
      for (const c of chunk) {
        if (c === '\u0003') { stdout.write('\n'); process.exit(130); }
        if (c === '\r' || c === '\n' || c === '\u0004') {
          stdin.setRawMode(false).pause().off('data', read);
          stdout.write('\n\n');
          return done(typed);
        }
        if (c === '\u007f' || c === '\b') {
          if (typed && !secret) stdout.write('\b \b');
          typed = [...typed].slice(0, -1).join('');
        } else if (c >= ' ') {
          typed += c;
          if (!secret) stdout.write(c);
        }
      }
    };
    stdin.setEncoding('utf8').setRawMode(true).resume().on('data', read);
  });
}

async function main() {
  if (!process.stdin.isTTY) {
    console.error('Run this in a terminal window, because it asks for a password.');
    process.exit(1);
  }
  const web = join(dirname(fileURLToPath(import.meta.url)), '..', '.env.local');
  const api = resolve(web, '../../../algo-trader-backend/.env');
  console.log('\nThis makes your own access key and password for Institutions, Your fund, and all of Learn.\nThey work on this computer only.\n');
  if (existsSync(web) && /^OWNER_KEY=./m.test(readFileSync(web, 'utf8')) && (await ask('You already have a key. A new one ends it. Type yes to go on.')).trim().toLowerCase() !== 'yes') {
    console.log('Nothing has changed.');
    return;
  }
  let password = '';
  for (;;) {
    password = await ask('Choose a password with at least 12 characters. It doesn’t show while you type.', true);
    if (password.length < 12) { console.log('That one is too short.\n'); continue; }
    if (password === await ask('Type it again.', true)) break;
    console.log('Those two aren’t the same. Start again.\n');
  }
  const accessKey = newAccessKey();
  const setting = settingFor(accessKey, password);
  save(web, setting);
  const found = existsSync(api);
  if (found) save(api, setting);
  console.log(`Your access key\n\n  ${accessKey}\n\nSave it in your password manager now, with the password. It isn’t shown again.\nIf you lose it, run this again for a new one.\n`);
  console.log(found ? 'Next, restart the backend. Then open http://localhost:3000/unlock'
    : `The backend isn’t at ${dirname(api)}. Add this line to its .env file, and restart it.\n\n  OWNER_KEY=${setting}\n\nThen open http://localhost:3000/unlock`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) void main();
