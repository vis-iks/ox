import { WORDS } from './word-list';

/** What people choose most: a computer tries these before anything else. */
const FIRST_TRIES = new Set('password passwort wachtwoord welcome welkom letmein secret geheim login admin master qwerty azerty iloveyou monkey dragon football voetbal princess sunshine summer zomer winter lente spring autumn amsterdam holland jesus hello hallo example fake test changeme'.split(' '));
const KNOWN = new Set(WORDS);
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'abcdefghijklmnopqrstuvwxyz', '01234567890'];
const LOOKS: Readonly<Record<string, string>> = { '@': 'a', '4': 'a', '0': 'o', '1': 'l', '!': 'i', '3': 'e', $: 's', '5': 's', '7': 't' };
/** What a computer of today tries in a second, when it has a stolen list to work on. */
const A_SECOND = 1e10;

export interface Strength {
  /** 0 is very weak, 4 is strong. */
  readonly level: 0 | 1 | 2 | 3 | 4;
  readonly name: string;
  /** How long guessing takes. */
  readonly time: string;
  readonly bits: number;
}
const NAMES = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'] as const;
const TIMES: readonly [number, string][] = [[1, 'at once'], [60, 'in seconds'], [3600, 'in minutes'], [86_400, 'in hours'], [86_400 * 60, 'in days'], [31_557_600, 'in months'], [31_557_600 * 100, 'in years'], [Infinity, 'in centuries']];

/** How long a piece from the start is a row of the keyboard, the alphabet, or one sign again and again. */
function rowLength(text: string): number {
  const same = text.length - text.replace(/^(.)\1*/, '').length;
  let longest = same;
  for (const row of ROWS) {
    for (const way of [row, [...row].reverse().join('')]) {
      let many = 0;
      while (many < text.length && way.includes(text.slice(0, many + 1))) many++;
      longest = Math.max(longest, many);
    }
  }
  return longest;
}

/**
 * How hard a password is to guess, as a power of two. A small, honest estimate: it knows a few hundred words, rows of
 * keys and years, and counts every other sign as chance. zxcvbn knows much more; use that when people choose their own.
 */
export function bitsOf(password: string): number {
  const lower = password.toLowerCase();
  const plain = [...lower].map((sign) => LOOKS[sign] ?? sign).join('');
  const kinds = [[/[a-z]/, 26], [/[A-Z]/, 26], [/\d/, 10], [/[^a-zA-Z\d]/, 33]] as const;
  const each = Math.log2(kinds.reduce((all, [kind, many]) => all + (kind.test(password) ? many : 0), 0) || 1);
  const seen = new Set<string>();
  let bits = 0;
  for (let at = 0; at < password.length;) {
    const word = [10, 9, 8, 7, 6, 5, 4].flatMap((many) => [lower, plain].map((text) => text.slice(at, at + many))).find((own) => FIRST_TRIES.has(own) || KNOWN.has(own));
    const row = rowLength(lower.slice(at));
    if (word) {
      // A capital in front or a zero for an o hardly helps: those are tried too.
      const dressed = password.slice(at, at + word.length) !== word ? 1 : 0;
      bits += (FIRST_TRIES.has(word) ? 4 : 10) + (seen.has(word) ? -3 : 0) + dressed;
      seen.add(word);
      at += word.length;
    } else if (row >= 3) {
      bits += 5 + Math.log2(row);
      at += row;
    } else if (/^(19|20)\d\d/.test(lower.slice(at))) {
      bits += 6;
      at += 4;
    } else {
      // The same mark between all words counts once.
      const between = /[^a-z\d]/.test(lower[at]);
      bits += between && seen.has(lower[at]) ? 1 : each;
      if (between) seen.add(lower[at]);
      at++;
    }
  }
  return bits;
}

export function strengthOf(password: string): Strength {
  const bits = bitsOf(password);
  const level = bits < 30 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 75 ? 3 : 4;
  const seconds = 2 ** (bits - 1) / A_SECOND;
  return { level, name: NAMES[level], time: TIMES.find(([most]) => seconds < most)?.[1] ?? 'in centuries', bits };
}
