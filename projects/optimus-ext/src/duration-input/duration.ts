/** Seconds in one unit of time a person types. */
const UNIT_SECONDS: Readonly<Record<string, number>> = {
  w: 604_800, wk: 604_800, wks: 604_800, week: 604_800, weeks: 604_800,
  d: 86_400, day: 86_400, days: 86_400,
  h: 3_600, hr: 3_600, hrs: 3_600, hour: 3_600, hours: 3_600,
  m: 60, min: 60, mins: 60, minute: 60, minutes: 60,
  s: 1, sec: 1, secs: 1, second: 1, seconds: 1,
  // Dutch, for the same box in the other language.
  weken: 604_800, dag: 86_400, dagen: 86_400, u: 3_600, uur: 3_600, uren: 3_600, minuut: 60, minuten: 60, seconde: 1, seconden: 1,
};

/**
 * What a person typed as a length of time, in seconds: `1h 30m`, `90 min`, `2 days`, `1:30` (hours
 * and minutes), `1:30:45`, `:45` (seconds), or a bare number (seconds). Units come in any order and
 * as short or long names. Empty text is `null` (no value); text that is none of these is `undefined`.
 */
export function parseDuration(text: string): number | null | undefined {
  const source = text.trim().toLowerCase();
  if (!source) return null;
  if (source.includes(':')) {
    const parts = source.split(':');
    if (parts.length > 3 || parts.some((part) => part !== '' && !/^\d+$/.test(part))) return undefined;
    const [a, b, c] = parts.map((part) => (part === '' ? 0 : Number(part)));
    if (parts.length === 2) return source.startsWith(':') ? b : a * 3_600 + b * 60;
    return a * 3_600 + b * 60 + c;
  }
  if (/^\d+([.,]\d+)?$/.test(source)) return Math.round(Number(source.replace(',', '.')));
  const token = /(\d+(?:[.,]\d+)?)\s*([a-z]+)/y;
  let total = 0;
  let end = 0;
  for (let match = token.exec(source); match; match = token.exec(source)) {
    const unit = UNIT_SECONDS[match[2]];
    if (unit === undefined) return undefined;
    total += Number(match[1].replace(',', '.')) * unit;
    end = token.lastIndex;
    while (source[end] === ' ' || source[end] === ',') end += 1;
    token.lastIndex = end;
  }
  return end === source.length && end > 0 ? Math.round(total) : undefined;
}

const PARTS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
] as const;

/** `5400` as `1h 30m` (`short`) or `1 hour, 30 minutes` (`long`), in the given language; `0` is `0s`; `null` is empty. */
export function formatDuration(seconds: number | null | undefined, style: 'short' | 'long' = 'short', lang?: string): string {
  if (seconds === null || seconds === undefined) return '';
  let rest = Math.max(0, Math.round(seconds));
  const unitDisplay = style === 'short' ? 'narrow' : 'long';
  const pieces: string[] = [];
  for (const [unit, size] of PARTS) {
    const amount = Math.floor(rest / size);
    rest -= amount * size;
    if (amount > 0) pieces.push(new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay }).format(amount));
  }
  if (!pieces.length) return new Intl.NumberFormat(lang, { style: 'unit', unit: 'second', unitDisplay }).format(0);
  return pieces.join(style === 'short' ? ' ' : ', ');
}
