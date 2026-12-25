import type { Reduce, Series, UnitId } from './model';

/** How a value reads: with its unit, and no more digits than somebody needs. */
export const UNITS: readonly { readonly id: UnitId; readonly name: string }[] = [
  { id: 'plain', name: 'None' },
  { id: 'short', name: 'Count (1.2k)' },
  { id: 'perSecond', name: 'Per second' },
  { id: 'perMinute', name: 'Per minute' },
  { id: 'percent', name: 'Per cent, of 100' },
  { id: 'share', name: 'Per cent, of 1' },
  { id: 'seconds', name: 'Time, in seconds' },
  { id: 'bytes', name: 'Bytes' },
  { id: 'bytesRate', name: 'Bytes per second' },
  { id: 'euro', name: 'Euro' },
];
const formats = new Map<string, Intl.NumberFormat>();
function digits(value: number, decimals: number | null, most: number): string {
  const size = Math.abs(value);
  const wanted = decimals ?? (size >= 100 || Number.isInteger(value) ? 0 : size >= 10 ? Math.min(1, most) : most);
  const key = `${wanted}/${decimals === null}`;
  if (!formats.has(key)) formats.set(key, new Intl.NumberFormat('en', { maximumFractionDigits: wanted, minimumFractionDigits: decimals === null ? 0 : wanted }));
  return formats.get(key)!.format(value);
}
const scaled = (value: number, decimals: number | null, base: number, names: readonly string[]): readonly [string, string] => {
  const power = Math.min(names.length - 1, Math.max(0, Math.floor(Math.log(Math.max(1, Math.abs(value))) / Math.log(base))));
  return [digits(value / base ** power, decimals, 2), names[power]];
};
/** The number and its unit apart, for a panel that writes them in two sizes. */
export function parts(value: number, unit: UnitId, decimals: number | null = null): readonly [number: string, unit: string] {
  switch (unit) {
    case 'plain': return [digits(value, decimals, 2), ''];
    case 'short': return scaled(value, decimals, 1000, ['', 'k', 'M', 'B']);
    case 'perSecond': { const [own, name] = scaled(value, decimals, 1000, ['', 'k', 'M']); return [own, `${name}/s`]; }
    case 'perMinute': { const [own, name] = scaled(value, decimals, 1000, ['', 'k', 'M']); return [own, `${name}/min`]; }
    case 'percent': return [digits(value, decimals, 1), '%'];
    case 'share': return [digits(value * 100, decimals, 1), '%'];
    case 'bytes': return scaled(value, decimals, 1024, ['B', 'KB', 'MB', 'GB', 'TB']);
    case 'bytesRate': return scaled(value, decimals, 1024, ['B/s', 'KB/s', 'MB/s', 'GB/s']);
    case 'euro': { const [own, name] = Math.abs(value) >= 10_000 ? scaled(value, decimals, 1000, ['', 'k', 'M', 'B']) : [digits(value, decimals ?? (Number.isInteger(value) || Math.abs(value) >= 1000 ? 0 : 2), 2), '']; return [`€${own}`, name]; }
    case 'seconds': {
      const size = Math.abs(value);
      if (size && size < 0.001) return [digits(value * 1e6, decimals, 0), 'µs'];
      if (size && size < 1) return [digits(value * 1000, decimals, 0), 'ms'];
      if (size < 90) return [digits(value, decimals, 2), 's'];
      return size < 5400 ? [digits(value / 60, decimals, 1), 'min'] : size < 172_800 ? [digits(value / 3600, decimals, 1), 'h'] : [digits(value / 86_400, decimals, 1), 'days'];
    }
  }
}
const GLUED = new Set(['%', '', 'k', 'M', 'B/', '/s', 'k/s', 'M/s', '/min', 'k/min']);
export function format(value: number | null | undefined, unit: UnitId = 'plain', decimals: number | null = null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '–';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
  const [own, name] = parts(value, unit, decimals);
  return `${own}${GLUED.has(name) || (unit === 'short' || unit === 'euro') ? '' : ' '}${name}`;
}

const TIMES = [60, 120, 300, 600, 900, 1800, 3600, 7200, 10_800, 21_600, 43_200, 86_400];
/** The step between numbers at an axis, where tens do not do: 5 minutes, 256 MB. */
export function stepOf(unit: UnitId, reach: number): number | undefined {
  if (unit === 'seconds' && reach > 90) return TIMES.find((own) => reach / own <= 5) ?? Math.ceil(reach / 432_000) * 86_400;
  if ((unit === 'bytes' || unit === 'bytesRate') && reach > 1024) return 2 ** Math.ceil(Math.log2(reach / 5));
  return undefined;
}

/** One value out of a line. */
export function reduced({ values }: Pick<Series, 'values'>, how: Reduce): number | null {
  const own = values.filter((value) => value !== null);
  if (!own.length) return null;
  switch (how) {
    case 'last': return own.at(-1)!;
    case 'min': return Math.min(...own);
    case 'max': return Math.max(...own);
    case 'total': return own.reduce((sum, value) => sum + value, 0);
    case 'mean': return own.reduce((sum, value) => sum + value, 0) / own.length;
  }
}
export const REDUCES: readonly { readonly id: Reduce; readonly name: string }[] = [
  { id: 'last', name: 'Last' },
  { id: 'mean', name: 'Mean' },
  { id: 'min', name: 'Min' },
  { id: 'max', name: 'Max' },
  { id: 'total', name: 'Total' },
];
