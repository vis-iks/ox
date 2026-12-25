import { type Dice, disc, each, line, n, rect, shape } from './draw';
import { lampLight } from './light';
import type { Scene } from './view';

const words = (x: number, y: number, text: string, size: number, more = '', font = 'Helvetica, Arial, sans-serif'): string => `<text x="${n(x)}" y="${n(y)}" font-family="${font}" font-size="${n(size)}" fill="#26262a" ${more}>${text}</text>`;

/** What a receipt, a letter or a note says: names are made up, and it can be found by its words. */
export const PAPERS: readonly { readonly name: string; readonly lines: readonly string[] }[] = [
  { name: 'Receipt', lines: ['CAFE DE MOLEN', '2 cappuccino   7,00', '1 apple pie    4,75', '1 toast        6,50', 'Total         18,25', 'Thank you'] },
  { name: 'Parking ticket', lines: ['PARKING', 'Zone 214', 'From 11:04', 'Until 13:04', 'Paid 5,60'] },
  { name: 'Recipe', lines: ['Apple pie', '300 g flour', '200 g butter', '150 g sugar', '1 kg apples', 'An hour at 180'] },
  { name: 'Warranty', lines: ['WASHING MACHINE', 'Model WM 5140', 'Bought 14 March', 'Two years', 'Keep this paper'] },
  { name: 'School letter', lines: ['Dear parents,', 'the school trip is', 'on Thursday. Bring', 'lunch, a raincoat', 'and old shoes.'] },
];
export const paperOf = (dice: Dice): (typeof PAPERS)[number] => dice.pick(PAPERS);

/** A piece of paper on a table, photographed in a hurry. */
export const paper: Scene = ({ w, h, dice, light: day }) => {
  const light = lampLight(day);
  const own = paperOf(dice);
  const [pw, ph] = [Math.min(w, h) * 0.62, Math.min(w * 1.3, h) * 0.86];
  const size = pw / 13;
  const table = dice.pick(['#8d6242', '#3f454c', '#c9b18f', '#5f7f86']);
  const stamp = dice.chance(0.4) ? disc(pw * 0.72, ph * 0.8, size * 1.8, 'none', 'stroke="#3b5fa5" stroke-width="4" opacity="0.5"') : '';
  return rect(0, 0, w, h, light.on(table)) + each(9, () => line(`M0 ${n(dice.next() * h)}q${n(w / 2)} 12 ${w} 0`, '#000', 2, 'opacity="0.12"')) + `<g transform="translate(${n((w - pw) / 2)} ${n((h - ph) / 2)}) rotate(${n(dice.between(-8, 8))} ${n(pw / 2)} ${n(ph / 2)})">${rect(9, 12, pw, ph, '#000', 'opacity="0.26"')}${rect(0, 0, pw, ph, light.on('#fdfbf5'))}${shape(`M0 ${n(ph * 0.48)}H${n(pw)}V${n(ph * 0.52)}H0Z`, '#000', 'opacity="0.05"')}${own.lines.map((text, at) => words(size, size * 2.4 + at * size * 1.9, text, at ? size : size * 1.18, `xml:space="preserve"${at ? '' : ' font-weight="700"'}`, 'monospace')).join('')}${each(Math.max(0, Math.floor((ph - size * (own.lines.length * 1.9 + 3.4)) / (size * 1.1))), (at) => rect(size, size * (own.lines.length * 1.9 + 2.6) + at * size * 1.1, pw * dice.between(0.4, 0.82), size * 0.28, '#b9b6ae'))}${stamp}</g>`;
};

/** A whiteboard after a meeting. */
export const whiteboard: Scene = ({ w, h, dice }) => {
  const pens = ['#23548a', '#c8313a', '#2f7a4a', '#26262a'];
  const note = (at: number): string => { const [x, y] = [w * (0.56 + (at % 3) * 0.13), h * (0.16 + Math.floor(at / 3) * 0.2)]; return `<g transform="rotate(${dice.whole(-5, 5)} ${n(x)} ${n(y)})">${rect(x, y, w * 0.11, w * 0.11, dice.pick(['#ffe37a', '#ffb3c4', '#b5e3f5', '#c8efb0']))}${each(3, (row) => line(`M${n(x + 9)} ${n(y + 18 + row * 15)}h${n(w * dice.between(0.04, 0.085))}`, '#3a3a3e', 2.4))}</g>`; };
  return rect(0, 0, w, h, '#c9ccd0') + rect(w * 0.03, h * 0.05, w * 0.94, h * 0.84, '#8f959b') + rect(w * 0.038, h * 0.062, w * 0.924, h * 0.816, '#fbfcfd') + words(w * 0.08, h * 0.17, dice.pick(['Plan for spring', 'Who does what', 'Ideas', 'Week 14']), h * 0.07, `style="font-family: 'Comic Sans MS', cursive; fill: ${pens[0]}"`) + each(6, (at) => line(`M${n(w * 0.08)} ${n(h * (0.28 + at * 0.09))}l8 8 14-17`, pens[2], 3.6) + line(`M${n(w * 0.125)} ${n(h * (0.28 + at * 0.09))}${each(dice.whole(4, 9), () => `q8 ${n(dice.between(-14, 14))} 18 0`)}`, pens[at % 4], 3.4)) + each(8, note) + line(`M${n(w * 0.08)} ${n(h * 0.83)}Q${n(w * 0.2)} ${n(h * 0.72)} ${n(w * 0.32)} ${n(h * 0.8)}T${n(w * 0.5)} ${n(h * 0.7)}l-16-3M${n(w * 0.5)} ${n(h * 0.7)}l-6 15`, pens[1], 4) + rect(w * 0.3, h * 0.885, w * 0.4, h * 0.02, '#777d84') + shape(`M${n(w * 0.7)} ${n(h * 0.06)}h${n(w * 0.12)}L${n(w * 0.55)} ${n(h * 0.88)}h${n(-w * 0.12)}Z`, '#ffffff', 'opacity="0.4"');
};

/** What was on a phone: a talk, a ticket or a map. */
export const screenshot: Scene = ({ w, h, dice }) => {
  const kind = dice.whole(0, 2);
  const bar = rect(0, 0, w, h * 0.035, '#ffffff') + words(w * 0.05, h * 0.026, `${dice.whole(9, 22)}:${dice.whole(10, 59)}`, h * 0.017, 'font-weight="700"') + rect(w * 0.86, h * 0.013, w * 0.08, h * 0.012, '#26262a', 'rx="3"');
  if (kind === 0) {
    let y = h * 0.13;
    const bubbles = each(9, (at) => { const mine = dice.chance(0.5); const rows = dice.whole(1, 3); const [bw, bh] = [w * dice.between(0.3, 0.66), h * (0.028 + rows * 0.022)]; const x = mine ? w * 0.96 - bw : w * 0.04; const own = rect(x, y, bw, bh, mine ? '#2f7de0' : '#e6e8ec', 'rx="18"') + each(rows, (row) => rect(x + 18, y + h * 0.017 + row * h * 0.022, (bw - 36) * (row === rows - 1 ? 0.62 : 1), h * 0.009, mine ? '#cfe2fb' : '#9a9fa8', 'rx="4"')); y += bh + h * (at % 2 ? 0.026 : 0.012); return y < h * 0.9 ? own : ''; });
    return rect(0, 0, w, h, '#ffffff') + bar + rect(0, h * 0.035, w, h * 0.07, '#f6f7f9') + disc(w * 0.13, h * 0.07, h * 0.022, '#e0a83a') + rect(w * 0.23, h * 0.057, w * 0.32, h * 0.012, '#3a3d44', 'rx="4"') + rect(w * 0.23, h * 0.077, w * 0.2, h * 0.009, '#a9adb5', 'rx="4"') + bubbles + rect(w * 0.04, h * 0.93, w * 0.92, h * 0.045, '#eef0f3', 'rx="22"');
  }
  if (kind === 1) return rect(0, 0, w, h, '#1f3550') + words(w * 0.08, h * 0.09, 'Boarding pass', h * 0.026, 'style="fill:#fff" font-weight="700"') + rect(w * 0.06, h * 0.13, w * 0.88, h * 0.76, '#ffffff', 'rx="24"') + words(w * 0.12, h * 0.23, dice.pick(['AMS', 'EIN']), h * 0.05, 'font-weight="700"') + words(w * 0.62, h * 0.23, dice.pick(['LIS', 'CPH', 'BCN']), h * 0.05, 'font-weight="700"') + line(`M${n(w * 0.4)} ${n(h * 0.215)}h${n(w * 0.17)}l-12-9m12 9l-12 9`, '#2f7de0', 4) + each(4, (at) => rect(w * (0.12 + (at % 2) * 0.42), h * (0.29 + Math.floor(at / 2) * 0.08), w * 0.16, h * 0.009, '#a9adb5', 'rx="4"') + words(w * (0.12 + (at % 2) * 0.42), h * (0.332 + Math.floor(at / 2) * 0.08), ['Gate D7', 'Seat 14A', '07:35', 'Group 2'][at], h * 0.024, 'font-weight="600"')) + line(`M${n(w * 0.06)} ${n(h * 0.47)}h${n(w * 0.88)}`, '#c9ccd2', 3, 'stroke-dasharray="4 14"') + each(17, (row) => each(17, (column) => ((row * 7 + column * 13 + row * column) % 3 === 0 || (row < 5 && column < 5) || (row < 5 && column > 11) || (row > 11 && column < 5) ? rect(w * 0.24 + column * w * 0.031, h * 0.53 + row * w * 0.031, w * 0.032, w * 0.032, '#1b1b1e') : '')));
  const roads = each(9, () => line(`M${n(dice.between(-0.1, 1.1) * w)} -10Q${n(dice.next() * w)} ${n(h * 0.5)} ${n(dice.between(-0.1, 1.1) * w)} ${h}`, '#ffffff', dice.between(7, 20)) + line(`M-10 ${n(dice.next() * h)}Q${n(w * 0.5)} ${n(dice.next() * h)} ${w + 10} ${n(dice.next() * h)}`, '#ffffff', dice.between(6, 15)));
  return rect(0, 0, w, h, '#e9ece4') + each(5, () => shape(`M${n(dice.next() * w)} ${n(dice.next() * h)}q${n(w * 0.2)} ${n(-h * 0.08)} ${n(w * 0.3)} ${n(h * 0.04)}t${n(-w * 0.1)} ${n(h * 0.12)}Z`, '#c5dfb4')) + shape(`M0 ${n(h * 0.6)}Q${n(w * 0.4)} ${n(h * 0.5)} ${w} ${n(h * 0.7)}V${n(h * 0.78)}Q${n(w * 0.4)} ${n(h * 0.58)} 0 ${n(h * 0.68)}Z`, '#a9d3e8') + roads + line(`M${n(w * 0.2)} ${n(h * 0.72)}Q${n(w * 0.3)} ${n(h * 0.45)} ${n(w * 0.55)} ${n(h * 0.42)}T${n(w * 0.74)} ${n(h * 0.24)}`, '#2f7de0', 11) + disc(w * 0.2, h * 0.72, 14, '#ffffff', 'stroke="#2f7de0" stroke-width="7"') + shape(`M${n(w * 0.74)} ${n(h * 0.24)}l-26-42a30 30 0 1 1 52 0Z`, '#d8433b') + disc(w * 0.74, h * 0.24 - 56, 10, '#ffffff') + bar + rect(w * 0.05, h * 0.05, w * 0.9, h * 0.055, '#ffffff', 'rx="24"') + rect(w * 0.13, h * 0.073, w * 0.44, h * 0.011, '#6a6e76', 'rx="4"') + rect(0, h * 0.86, w, h * 0.14, '#ffffff', 'rx="22"') + words(w * 0.07, h * 0.91, `${dice.whole(12, 48)} min`, h * 0.032, 'font-weight="700" style="fill:#2f7a4a"') + rect(w * 0.07, h * 0.935, w * 0.4, h * 0.011, '#a9adb5', 'rx="4"');
};
