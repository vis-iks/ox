import type { Trouble } from './model';

/** Cuts the text of a query into words, for the parser and for the colours in the field. */
export type TokenKind = 'name' | 'number' | 'string' | 'length' | 'mark' | 'variable' | 'end';
export interface Token {
  readonly kind: TokenKind;
  /** What it says; for a string without its quotes. */
  readonly text: string;
  readonly from: number;
  readonly to: number;
}

/** A mistake in a query. It says what is wrong, where, and what to do. */
export class Mistake extends Error {
  constructor(readonly trouble: Trouble) {
    super(trouble.text);
  }
}
export const mistake = (text: string, { from, to }: { readonly from: number; readonly to: number }, hint?: string): Mistake => new Mistake({ text, from, to: Math.max(to, from + 1), hint });

const LENGTH = /^\d+(ms|s|m|h|d|w)(?![a-z0-9])/;
const PARTS: readonly (readonly [TokenKind, RegExp])[] = [
  ['length', LENGTH],
  ['number', /^(\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?/i],
  ['variable', /^\$(\{\w+\}|\w+)/],
  ['name', /^[a-z_][a-z0-9_:]*/i],
  ['mark', /^(=~|!~|!=|==|>=|<=|\|=|[-+*/%^(){}[\],=<>])/],
];

/** The words of a query. With `lenient` it goes on after a mistake, for a text that is still being typed. */
export function tokens(text: string, lenient = false): readonly Token[] {
  const all: Token[] = [];
  let at = 0;
  while (at < text.length) {
    if (/\s/.test(text[at])) {
      at++;
      continue;
    }
    const quote = text[at];
    if (quote === '"' || quote === "'") {
      const end = text.indexOf(quote, at + 1);
      if (end < 0 && !lenient) throw mistake(`This text has no closing ${quote}`, { from: at, to: text.length }, `Put a ${quote} after it.`);
      const to = end < 0 ? text.length : end + 1;
      all.push({ kind: 'string', text: text.slice(at + 1, end < 0 ? to : end), from: at, to });
      at = to;
      continue;
    }
    const rest = text.slice(at);
    const found = PARTS.map(([kind, own]) => [kind, own.exec(rest)?.[0]] as const).find(([, own]) => own);
    if (!found) {
      if (!lenient) throw mistake(`“${text[at]}” does not belong here`, { from: at, to: at + 1 });
      at++;
      continue;
    }
    all.push({ kind: found[0], text: found[1]!, from: at, to: at + found[1]!.length });
    at += found[1]!.length;
  }
  return [...all, { kind: 'end', text: '', from: text.length, to: text.length }];
}

const LENGTHS: Readonly<Record<string, number>> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
/** `5m` in milliseconds, `null` for something else. */
export function lengthOf(text: string): number | null {
  const [, many, unit] = /^(\d+)(ms|s|m|h|d|w)$/.exec(text) ?? [];
  return unit ? Number(many) * LENGTHS[unit] : null;
}
/** Milliseconds as `90s`, `5m` or `2h`. */
export function lengthText(ms: number): string {
  const unit = (['w', 'd', 'h', 'm', 's'] as const).find((own) => ms >= LENGTHS[own] && ms % LENGTHS[own] === 0) ?? 'ms';
  return `${ms / LENGTHS[unit]}${unit}`;
}
