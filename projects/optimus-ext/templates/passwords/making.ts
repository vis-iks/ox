import { WORDS } from './word-list';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SIGNS = '!@#$%^&*?-_+=';
/** These look like each other on paper. */
const ALIKE = /[0Oo1lI]/g;

export interface PasswordWish {
  readonly length: number;
  readonly upper: boolean;
  readonly lower: boolean;
  readonly digits: boolean;
  readonly signs: boolean;
  /** At least so many of them. */
  readonly leastDigits: number;
  readonly leastSigns: number;
  /** Without letters that look alike. */
  readonly clear: boolean;
}
export interface PhraseWish {
  readonly words: number;
  readonly between: string;
  readonly capital: boolean;
  readonly digit: boolean;
}
export interface NameWish {
  /** A few words, or your own address with something after the plus, or anything at a domain of your own. */
  readonly way: 'words' | 'plus' | 'domain';
  readonly email: string;
  readonly domain: string;
  readonly capital: boolean;
  readonly digit: boolean;
}

/** A number below `many`, each as likely as the others. A plain remainder would favour the low ones, so those draws are done again. */
export function chance(many: number): number {
  const most = Math.floor(2 ** 32 / many) * many;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= most);
  return box[0] % many;
}
const pick = <T>(all: ArrayLike<T>): T => all[chance(all.length)];

export function makePassword(wish: PasswordWish): string {
  const sets = [
    { on: wish.lower, signs: UPPER.toLowerCase(), least: 1 },
    { on: wish.upper, signs: UPPER, least: 1 },
    { on: wish.digits, signs: DIGITS, least: wish.leastDigits },
    { on: wish.signs, signs: SIGNS, least: wish.leastSigns },
  ].filter(({ on }) => on).map((set) => ({ ...set, signs: wish.clear ? set.signs.replace(ALIKE, '') : set.signs }));
  if (!sets.length) return '';
  const made = sets.flatMap(({ signs, least }) => Array.from({ length: Math.max(1, least) }, () => pick(signs))).slice(0, wish.length);
  const all = sets.map(({ signs }) => signs).join('');
  while (made.length < wish.length) made.push(pick(all));
  // The ones that had to be in it came first: shuffle, so nobody knows where they are.
  for (let at = made.length - 1; at > 0; at--) {
    const other = chance(at + 1);
    [made[at], made[other]] = [made[other], made[at]];
  }
  return made.join('');
}

const capital = (word: string): string => word[0].toUpperCase() + word.slice(1);
export function makePhrase(wish: PhraseWish): string {
  const words = Array.from({ length: wish.words }, () => pick(WORDS)).map((word) => (wish.capital ? capital(word) : word));
  if (wish.digit) words[chance(words.length)] += chance(10);
  return words.join(wish.between);
}

export function makeName(wish: NameWish): string {
  const words = [pick(WORDS), pick(WORDS)];
  const own = (wish.capital ? words.map(capital) : words).join('') + (wish.digit ? String(chance(9000) + 1000) : '');
  const [before, after] = wish.email.split('@');
  if (wish.way === 'plus' && after) return `${before}+${words[0]}${chance(900) + 100}@${after}`;
  if (wish.way === 'domain' && wish.domain) return `${words[0]}${chance(900) + 100}@${wish.domain.replace(/^@/, '')}`;
  return own;
}
