import type { ChartLine } from './chart-frame';
import { huesFor, hueColour } from './colours';
import type { Answer, Options, Override, Series, Tone, Word } from './model';

/** A line with how it is drawn: what the panel says, and what is different for this one. */
export interface Drawn extends ChartLine {
  readonly series: Series;
}
export const overrideFor = (options: Pick<Options, 'overrides'>, name: string): Override | undefined => options.overrides.find(({ series }) => series === name);

export function drawnFrom({ series }: Answer, options: Options): readonly Drawn[] {
  const hues = huesFor(series.map(({ name }) => name));
  return series.flatMap((own): readonly Drawn[] => {
    const other = overrideFor(options, own.name);
    if (other?.hidden) return [];
    return [{ series: own, id: own.id, name: other?.rename || own.name, colour: hueColour(other?.hue ?? hues.get(own.name)!), values: own.values, draw: other?.draw ?? options.draw, dashed: other?.dashed }];
  });
}

/** What a value means: the tone of the highest limit it is over. */
export function toneOf(value: number | null, { base, thresholds }: Pick<Options, 'base' | 'thresholds'>): Tone {
  if (value === null) return 'none';
  return thresholds.reduce((own, one) => (value >= one.from && one.from >= own.from ? one : own), { from: -Infinity, tone: base }).tone;
}
export const wordFor = (value: number | null, { words }: Pick<Options, 'words'>): Word | undefined => words.find((own) => own.value === value);
/** The icon that goes with a tone, so it does not depend on the colour alone. */
export const TONE_ICONS: Readonly<Partial<Record<Tone, string>>> = { warn: 'pi pi-exclamation-triangle', bad: 'pi pi-exclamation-circle' };
