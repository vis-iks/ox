import type { Axis } from './chart-marks';
import type { UnitId } from './model';
import { reduced, stepOf } from './units';
import { timeTicks } from './words';

/** One line, area or row of bars, with its colour as a canvas takes it. */
export interface ChartLine {
  readonly id: string;
  readonly name: string;
  readonly colour: string;
  readonly values: readonly (number | null)[];
  readonly draw: 'line' | 'area' | 'bars';
  readonly dashed?: boolean;
}
/** Boxes in place of lines: how many there are in each step at each moment. */
export interface Heat {
  /** The edges of the steps, from low to high; one more than there are rows. */
  readonly edges: readonly number[];
  /** A row for each step, with a number for each moment. */
  readonly rows: readonly (readonly number[])[];
}
export interface Frame {
  readonly times: readonly number[];
  readonly from: number;
  readonly to: number;
  readonly zone: string;
  readonly lines: readonly ChartLine[];
  readonly heat: Heat | null;
  readonly stack: boolean;
  readonly min: number | null;
  readonly max: number | null;
  /** So that this value is on the chart too. */
  readonly reach: number | null;
  readonly text: (value: number) => string;
  readonly unit: UnitId;
  readonly ink: { readonly text: string; readonly grid: string; readonly font: string; readonly heat: (share: number) => string };
  readonly width: number;
}

/** Room for the numbers at the side. The same for all, so charts above each other line up. */
const SIDE = 54;

/** What chart.js needs to draw this. */
export function frameOf(frame: Frame): { readonly data: object; readonly options: object } {
  const { times, lines, heat, stack, ink } = frame;
  const step = times.length > 1 ? times[1] - times[0] : 60_000;
  const datasets = heat ? heatSets(frame, step) : lines.map(({ name, colour, values, draw, dashed }, at) => ({
    label: name,
    data: values.map((y, time) => ({ x: times[time], y })),
    borderColor: colour,
    ...(draw === 'bars'
      ? { type: 'bar', backgroundColor: colour, borderWidth: 0, barPercentage: 0.86, categoryPercentage: 1, grouped: false, stack: stack ? 'all' : `${at}`, maxBarThickness: 24 }
      : {
          backgroundColor: colour.replace(/, [\d.]+\)$/, `, ${stack ? 0.42 : 0.14})`), borderWidth: 1.75, borderDash: dashed ? [5, 4] : [], pointRadius: 0, pointHitRadius: 0, tension: 0, borderJoinStyle: 'round',
          stack: stack && !dashed ? 'all' : `${at}`, fill: draw === 'area' ? (stack && at && lines[at - 1].draw === 'area' ? '-1' : 'origin') : false,
        }),
  }));
  const tick = { color: ink.text, font: { size: 11, family: ink.font }, maxRotation: 0 };
  const moments = timeTicks(frame.from, frame.to, Math.max(2, Math.floor((frame.width - SIDE) / 76)), frame.zone);
  const words = new Map(moments.map(({ at, text }) => [at, text]));
  return {
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: heat ? undefined : false,
      normalized: true,
      events: [],
      layout: { padding: { top: 6, right: 6 } },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: {
          type: 'linear', min: frame.from, max: frame.to, offset: false, border: { display: false }, grid: { color: ink.grid, drawTicks: false },
          afterBuildTicks: (scale: Axis) => void (scale.ticks = moments.map(({ at }) => ({ value: at }))),
          ticks: { ...tick, padding: 6, autoSkip: false, callback: (value: number | string) => words.get(Number(value)) ?? '' },
        },
        y: heat
          ? {
              type: 'linear', min: 0, max: heat.rows.length, border: { display: false }, grid: { display: false }, afterFit: (scale: Axis) => void (scale.width = Math.max(scale.width, SIDE)),
              ticks: { ...tick, stepSize: 1, padding: 6, maxTicksLimit: 12, callback: (value: number | string) => (heat.edges[Number(value)] === Infinity ? '∞' : frame.text(heat.edges[Number(value)] ?? 0)) },
            }
          : {
              type: 'linear', stacked: stack, border: { display: false }, grid: { color: ink.grid, drawTicks: false }, afterFit: (scale: Axis) => void (scale.width = Math.max(scale.width, SIDE)),
              ...(frame.min === null ? { beginAtZero: true } : { min: frame.min }), ...(frame.max === null ? { suggestedMax: frame.reach ?? undefined, grace: '4%' } : { max: frame.max }),
              ticks: { ...tick, padding: 6, maxTicksLimit: 6, stepSize: stepOf(frame.unit, highest(frame) - (frame.min ?? 0)), callback: (value: number | string) => frame.text(Number(value)) },
            },
      },
    },
  };
}

/** How high the axis has to go. */
function highest({ lines, max, reach, stack, times }: Frame): number {
  if (max !== null) return max;
  const tops = stack ? times.map((_, at) => lines.reduce((sum, { values }) => sum + (values[at] ?? 0), 0)) : lines.map(({ values }) => reduced({ values }, 'max') ?? 0);
  return Math.max(reach ?? 0, ...tops);
}

/** A heat map is made of bars that float: one for each box. */
function heatSets({ heat, times, ink }: Frame, step: number): object[] {
  const most = Math.max(1e-9, ...heat!.rows.flat());
  return heat!.rows.map((row, at) => ({
    type: 'bar',
    label: String(at),
    data: row.map((_, time) => ({ x: times[time] - step / 2, y: [at + 0.04, at + 0.96] })),
    // The root keeps the few slow ones visible beside the many quick ones.
    backgroundColor: row.map((value) => (value > most / 500 ? ink.heat(0.08 + 0.92 * Math.sqrt(value / most)) : 'transparent')),
    borderWidth: 0, barPercentage: 0.94, categoryPercentage: 1, grouped: false,
  }));
}

/** How many there are in each step, from numbers that count everything below an edge. */
export function heatOf(series: readonly { readonly labels: Readonly<Record<string, string>>; readonly values: readonly (number | null)[] }[]): Heat | null {
  const steps = series.filter(({ labels }) => labels['le']).map(({ labels, values }) => ({ edge: labels['le'] === '+Inf' ? Infinity : Number(labels['le']), values })).sort((a, b) => a.edge - b.edge);
  if (steps.length < 2) return null;
  const rows = steps.map(({ values }, at) => values.map((value, time) => Math.max(0, (value ?? 0) - (at ? (steps[at - 1].values[time] ?? 0) : 0))));
  return { edges: [0, ...steps.map(({ edge }) => edge)], rows };
}
