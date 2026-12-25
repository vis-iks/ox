import { disc, each, fade, hex, inside, line, mix, moved, n, oval, poly, rect, rgb, shape, times } from './draw';
import { deeper, grassOf, leafOf, lighter } from './draw-things';
import { skyOf } from './light';
import { type Scene, type View, people } from './view';

const WALLS = ['#e9dfd0', '#cfd8d2', '#e6cdbb', '#d8dde4', '#f0e7d8', '#a9b8ad', '#c9a58f', '#8fa3b0'];

/** Indoors the lamps are on when it is dark outside: warm, and a bit less bright. */
export const inLamp = (dark: number, colour: string, more = 1): string => hex(times(times(rgb(colour), mix([1, 1, 0.99], [0.86, 0.68, 0.48], dark)), more));

/** A window with what is outside, and the light it lets in. */
export function pane(view: View, x: number, y: number, wide: number, tall: number): string {
  const { dice, light, month } = view;
  const frame = inLamp(light.dark, '#f7f2e8');
  const id = `M${n(x)} ${n(y)}h${n(wide)}v${n(tall)}h${n(-wide)}Z`;
  const outside = `<g transform="translate(${n(x)} ${n(y)})">${skyOf(dice, light, wide, tall, 0, false)}${each(5, () => disc(dice.next() * wide, tall * dice.between(0.78, 1.05), tall * dice.between(0.1, 0.22), light.on(month > 11 || month < 4 ? '#6b665e' : leafOf(dice, month), 0.2)))}${rect(0, tall * 0.9, wide, tall * 0.1, light.on(grassOf(month), 0.1))}</g>`;
  return inside(id, outside) + `<path d="${id}M${n(x + wide / 2)} ${n(y)}v${n(tall)}M${n(x)} ${n(y + tall * 0.36)}h${n(wide)}" fill="none" stroke="${frame}" stroke-width="9"/>` + rect(x - 16, y + tall, wide + 32, 13, frame, 'rx="2"');
}

export function plant(view: View, x: number, y: number, tall: number): string {
  const { dice, light } = view;
  const on = (colour: string, more = 1): string => inLamp(light.dark, colour, more);
  const leaf = dice.pick(['#4d7f52', '#3f6e4a', '#6a9a58']);
  return shape(`M${n(x - tall * 0.13)} ${n(y - tall * 0.24)}h${n(tall * 0.26)}l${n(-tall * 0.04)} ${n(tall * 0.24)}h${n(-tall * 0.18)}Z`, on(dice.pick(['#c7784f', '#e9e3d8', '#5c6d78'])))
    + each(9, (at) => { const lean = (at / 8 - 0.5) * 1.9; const [ex, ey] = [x + Math.sin(lean) * tall * dice.between(0.34, 0.52), y - tall * 0.24 - Math.cos(lean) * tall * dice.between(0.42, 0.74)]; return line(`M${n(x)} ${n(y - tall * 0.22)}Q${n(x + (ex - x) * 0.25)} ${n(ey)} ${n(ex)} ${n(ey)}`, on(leaf, 0.8), 3) + moved(ex, ey, tall / 420, shape('M0 22C-44 6-40-46 0-64 40-46 44 6 0 22Z', on(leaf, dice.between(0.85, 1.2))) + line('M0 20V-58', on(leaf, 0.7), 3), lean * 62); });
}

/** A room: the window, a sofa or a table, what hangs on the wall, and in December a tree. */
export const room: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const on = (colour: string, more = 1): string => inLamp(light.dark, colour, more);
  const paint = dice.pick(WALLS);
  const floor = h * dice.between(0.68, 0.78);
  const wood = dice.pick(['#b98a5e', '#9c6f49', '#d3b48c', '#7f5b41']);
  const left = dice.chance(0.5);
  const [wx, wy, ww, wh] = [left ? w * 0.06 : w * 0.6, h * 0.1, w * 0.34, h * 0.42];
  const colour = dice.pick(['#3f6470', '#c08457', '#7d8f6a', '#a94f45', '#d8cdb8', '#4c4f63', '#d6a43f']);
  const parts = [rect(0, 0, w, floor, on(paint)), rect(0, floor, w, h - floor, on(wood)), each(8, (at) => line(`M${n((at / 7) * w * 1.6 - w * 0.3)} ${h}L${n(w * 0.2 + (at / 7) * w * 0.6)} ${n(floor)}`, on(wood, 0.82), 1.6, 'opacity="0.7"')), rect(0, floor - 12, w, 12, on('#f7f2e8')), pane(view, wx, wy, ww, wh)];
  if (light.dark < 0.4 && light.sky !== 'grey') parts.push(shape(poly([[wx + 20, floor + 10], [wx + ww, floor + 10], [wx + ww + (left ? 120 : -60), h], [wx + (left ? 90 : -120), h]]), '#fff4d2', 'opacity="0.3"'));
  parts.push(oval(w * 0.5, h * 0.93, w * 0.42, h * 0.075, on(lighter(colour, 0.45))), oval(w * 0.5, h * 0.93, w * 0.36, h * 0.06, 'none', `stroke="${on('#fbf5ea')}" stroke-width="4" stroke-dasharray="14 10"`));
  const px = left ? w * 0.6 : w * 0.12;
  if (dice.chance(0.8)) parts.push(each(dice.whole(1, 3), (at) => { const [fx, fy, fw, fh] = [px + at * w * 0.1, h * dice.between(0.12, 0.2), w * 0.08, h * dice.between(0.12, 0.17)]; return rect(fx, fy, fw, fh, on('#3a3330')) + rect(fx + 4, fy + 4, fw - 8, fh - 8, on('#f7f1e4')) + disc(fx + fw / 2, fy + fh * 0.45, fw * 0.2, on(dice.pick(['#c8653f', '#3f7f86', '#e0a83a', '#5b6f4a']))) + line(`M${n(fx + 10)} ${n(fy + fh * 0.75)}h${n(fw - 20)}`, on('#4a4a4a'), 2.4); }));
  const sofa = (x: number, y: number, s: number): string => moved(x, y, s, oval(0, 2, 170, 10, '#000', 'opacity="0.2"') + rect(-150, -96, 300, 70, on(colour, 0.88), 'rx="22"') + rect(-140, -52, 138, 34, on(colour, 1.06), 'rx="10"') + rect(2, -52, 138, 34, on(colour, 1.06), 'rx="10"') + rect(-168, -70, 36, 62, on(colour), 'rx="14"') + rect(132, -70, 36, 62, on(colour), 'rx="14"') + rect(-150, -20, 300, 14, on(colour, 0.8)) + rect(-140, -8, 10, 12, on('#4c3a2c')) + rect(130, -8, 10, 12, on('#4c3a2c')) + moved(-96, -66, 1, rect(-24, -24, 48, 46, on(dice.pick(['#e8c46a', '#f3ece0', '#c8653f'])), 'rx="8"'), -9) + moved(92, -66, 1, rect(-24, -24, 48, 46, on(dice.pick(['#5a8f94', '#f3ece0', '#d99aa0'])), 'rx="8"'), 12));
  const sx = left ? w * 0.62 : w * 0.38;
  parts.push(sofa(sx, h * 0.88, h * 0.00235));
  if (month === 12) {
    const [x, y, tall] = [left ? w * 0.2 : w * 0.8, h * 0.93, h * 0.76];
    const lamps = each(46, () => { const down = dice.between(0.12, 0.9); const [bx, by] = [x + dice.between(-1, 1) * tall * 0.27 * down, y - tall * (1 - down)]; return dice.chance(0.45) ? disc(bx, by, 8, on(dice.pick(['#c8313a', '#e0a83a', '#e9e4da', '#3f6f9f']), 1.1)) + disc(bx - 2.5, by - 2.5, 2.2, '#fff', 'opacity="0.8"') : disc(bx, by, 14, '#ffd98a', `opacity="${n(0.2 + 0.15 * Math.sin(time * 4 + bx))}"`) + disc(bx, by, 3, '#fff2c4'); });
    parts.push(rect(x - 12, y - tall * 0.1, 24, tall * 0.1, on('#5b4637')), each(5, (at) => { const t = 4 - at; const [top, reach] = [y - tall + t * tall * 0.17, tall * (0.13 + t * 0.05)]; return shape(`M${n(x)} ${n(top)}Q${n(x + reach * 0.4)} ${n(top + tall * 0.18)} ${n(x + reach)} ${n(top + tall * 0.25)}Q${n(x)} ${n(top + tall * 0.29)} ${n(x - reach)} ${n(top + tall * 0.25)}Q${n(x - reach * 0.4)} ${n(top + tall * 0.18)} ${n(x)} ${n(top)}Z`, on('#2f5a43', 0.82 + at * 0.08)); }), lamps, moved(x, y - tall, 1, shape('M0-24 6-7 24-6 10 5 15 22 0 12-15 22-10 5-24-6-6-7Z', '#ffd66b')));
    parts.push(each(5, (at) => { const [gx, gw, gh] = [x + (at - 2) * 46, dice.between(36, 62), dice.between(24, 48)]; const wrap = dice.pick(['#c8313a', '#2f6f5f', '#e6d9bd', '#3f5f8f', '#d9a43f']); return rect(gx, y + 14 - gh, gw, gh, on(wrap), 'rx="2"') + rect(gx + gw / 2 - 4, y + 14 - gh, 8, gh, on(lighter(wrap, 0.6))) + rect(gx, y + 14 - gh / 2 - 3, gw, 6, on(lighter(wrap, 0.6))); }));
  } else {
    parts.push(plant(view, left ? w * 0.42 : w * 0.56, h * 0.86, h * dice.between(0.3, 0.46)));
    const lx = left ? w * 0.95 : w * 0.05;
    parts.push(line(`M${n(lx)} ${n(h * 0.88)}V${n(h * 0.34)}`, on('#3a3634'), 5), light.dark > 0.2 ? disc(lx, h * 0.33, h * 0.26, '#ffdc94', 'opacity="0.24"') : '', shape(`M${n(lx - 34)} ${n(h * 0.38)}L${n(lx - 20)} ${n(h * 0.27)}h40L${n(lx + 34)} ${n(h * 0.38)}Z`, light.dark > 0.2 ? '#ffe9b8' : '#f3e7cf'));
  }
  if (who.length) parts.push(people(view, w * 0.5, h * 0.98, h * dice.between(0.5, 0.64), { stances: ['sit', 'stand', 'wave', 'cheer'] }));
  return parts.join('');
};

/** Building blocks on the floor, and what became of them. */
export const toys: Scene = (view) => {
  const { w, h, dice, light } = view;
  const on = (colour: string, more = 1): string => inLamp(light.dark, colour, more);
  const paints = ['#d8433b', '#f0b632', '#3b82b5', '#4f9c5f', '#f4efe4', '#e8824a'];
  const block = (x: number, y: number, many: number, size: number, paint: string): string => rect(x, y, many * size, size * 0.8, on(paint)) + rect(x, y, many * size, size * 0.12, on(lighter(paint, 0.3))) + rect(x, y + size * 0.68, many * size, size * 0.12, on(deeper(paint, 0.2))) + each(many, (at) => rect(x + at * size + size * 0.22, y - size * 0.15, size * 0.56, size * 0.17, on(lighter(paint, 0.14)), 'rx="2"'));
  const size = h * 0.07;
  const foot = h * 0.86;
  const towers = each(3, (tower) => { const x = w * (0.14 + tower * 0.27); const levels = dice.whole(3, 8); return each(levels, (at) => { const many = Math.max(1, Math.round((3.4 - at * 0.34) * dice.between(0.7, 1.2))); return block(x + dice.between(-0.4, 0.6) * size + at * size * 0.1, foot - (at + 1) * size * 0.8, many, size, dice.pick(paints)); }); });
  const loose = each(12, () => { const [x, y] = [dice.next() * w, dice.between(0.84, 1) * h]; return moved(x, y, 1, block(0, 0, dice.whole(1, 3), size * 0.8, dice.pick(paints)), dice.whole(-34, 34)); });
  const rug = dice.pick(['#cdbda4', '#b7c4c6', '#dfc3b0', '#9fae9a']);
  return rect(0, 0, w, h * 0.5, on('#e9dfd0')) + rect(0, h * 0.5, w, h * 0.5, on(rug)) + each(120, () => line(`M${n(dice.next() * w)} ${n(dice.between(0.52, 1) * h)}l${n(dice.between(-6, 6))} ${n(dice.between(5, 12))}`, on(rug, dice.chance(0.5) ? 0.88 : 1.1), 2.4, 'opacity="0.6"')) + rect(0, h * 0.47, w, h * 0.035, on('#f8f3ea')) + oval(w * 0.45, foot + 6, w * 0.42, 14, '#000', 'opacity="0.18"') + towers + loose;
};

/** What a child drew: a house, the sun, and everybody. */
export const crayons: Scene = ({ w, h, dice, light }) => {
  const on = (colour: string): string => inLamp(light.dark, colour);
  const paper = `M${n(w * 0.06)} ${n(h * 0.09)}L${n(w * 0.93)} ${n(h * 0.05)}L${n(w * 0.95)} ${n(h * 0.92)}L${n(w * 0.08)} ${n(h * 0.95)}Z`;
  const wax = (d: string, colour: string, width = 7): string => line(d, on(colour), width) + line(d, on(lighter(colour, 0.35)), width * 0.4, 'stroke-dasharray="3 9" opacity="0.8"');
  const fill = (x: number, y: number, wide: number, tall: number, colour: string): string => wax(`M${n(x)} ${n(y)}${each(Math.max(2, Math.round(wide / 12)), (at) => `l6 ${n(at % 2 ? -tall : tall)}l6 0`)}`, colour, 5);
  const [x, y] = [w * dice.between(0.16, 0.3), h * 0.44];
  const size = Math.min(w, h) * 0.3;
  const folk = each(dice.whole(3, 5), (at) => { const [px, tall] = [w * (0.52 + at * 0.085), h * (at < 2 ? 0.24 : 0.15)]; const foot = h * 0.8; const colour = dice.pick(['#d8433b', '#3b72b5', '#8a4fa0', '#e8824a', '#3f9c5f']); return wax(`M${n(px)} ${n(foot - tall * 0.36)}l-10 ${n(tall * 0.36)}M${n(px)} ${n(foot - tall * 0.36)}l10 ${n(tall * 0.36)}M${n(px - 18)} ${n(foot - tall * 0.56)}h36`, '#3a3a3a', 4) + shape(`M${n(px)} ${n(foot - tall * 0.74)}l17 ${n(tall * 0.4)}h-34Z`, on(colour), 'opacity="0.85"') + disc(px, foot - tall * 0.86, tall * 0.13, on('#fbe3cd'), `stroke="${on('#3a3a3a')}" stroke-width="3.4"`) + line(`M${n(px - 5)} ${n(foot - tall * 0.84)}q5 6 10 0`, on('#c8313a'), 2.8) + wax(`M${n(px - tall * 0.12)} ${n(foot - tall * 0.93)}q${n(tall * 0.12)} ${n(-tall * 0.12)} ${n(tall * 0.24)} 0`, dice.pick(['#8a5a2f', '#e0a83a', '#3a2a22']), 6); });
  return rect(0, 0, w, h, on(dice.pick(['#b98a5e', '#c9d0cf', '#8d6a4c']))) + shape(paper, '#000', 'opacity="0.18" transform="translate(7 10)"') + shape(paper, on('#fdfbf4')) + inside(paper, fill(w * 0.08, h * 0.83, w * 0.9, h * 0.06, '#5fae4d') + fill(w * 0.12, h * 0.1, w * 0.5, h * 0.05, '#7fc0e6') + disc(w * 0.84, h * 0.17, size * 0.22, on('#f7c933')) + each(10, (at) => wax(`M${n(w * 0.84 + Math.cos(at * 0.63) * size * 0.28)} ${n(h * 0.17 + Math.sin(at * 0.63) * size * 0.28)}l${n(Math.cos(at * 0.63) * size * 0.14)} ${n(Math.sin(at * 0.63) * size * 0.14)}`, '#f7b933', 6)) + fill(x + 5, y + 8, size - 12, size * 0.82, dice.pick(['#f3b06a', '#e88f8f', '#a9c8ea'])) + wax(`M${n(x)} ${n(y)}h${n(size)}v${n(size * 1.02)}h${n(-size)}ZM${n(x - 14)} ${n(y)}L${n(x + size / 2)} ${n(y - size * 0.6)}L${n(x + size + 14)} ${n(y)}Z`, '#c8313a', 8) + wax(`M${n(x + size * 0.38)} ${n(y + size)}v${n(-size * 0.42)}h${n(size * 0.24)}v${n(size * 0.42)}M${n(x + size * 0.12)} ${n(y + size * 0.16)}h${n(size * 0.24)}v${n(size * 0.24)}h${n(-size * 0.24)}ZM${n(x + size * 0.64)} ${n(y + size * 0.16)}h${n(size * 0.24)}v${n(size * 0.24)}h${n(-size * 0.24)}Z`, '#3b5fa5', 5) + folk + (dice.chance(0.6) ? wax(`M${n(w * 0.4)} ${n(h * 0.32)}A${n(w * 0.2)} ${n(h * 0.2)} 0 0 1 ${n(w * 0.74)} ${n(h * 0.32)}`, '#d8433b') + wax(`M${n(w * 0.42)} ${n(h * 0.32)}A${n(w * 0.18)} ${n(h * 0.17)} 0 0 1 ${n(w * 0.72)} ${n(h * 0.32)}`, '#f0b632') + wax(`M${n(w * 0.44)} ${n(h * 0.32)}A${n(w * 0.16)} ${n(h * 0.14)} 0 0 1 ${n(w * 0.7)} ${n(h * 0.32)}`, '#3b82b5') : ''));
};

/** A framed picture on a white wall, and who looks at it. */
export const museum: Scene = (view) => {
  const { w, h, dice, who } = view;
  const wall = dice.pick(['#ece9e3', '#33443f', '#5b2f36', '#d9dde0', '#27364a']);
  const [x, y, fw, fh] = [w * dice.between(0.2, 0.34), h * 0.13, w * dice.between(0.4, 0.5), h * dice.between(0.42, 0.52)];
  const tones = dice.pick([['#d8433b', '#f0b632', '#23548a', '#f4efe4', '#1f1f24'], ['#e8a07a', '#5a8f94', '#f3e2c4', '#2f3f4f', '#c8653f'], ['#6a4c93', '#f7b2ad', '#8ac6d0', '#fff5e4', '#2d3047']]);
  const area = `M${n(x)} ${n(y)}h${n(fw)}v${n(fh)}h${n(-fw)}Z`;
  const abstract = dice.whole(0, 2);
  const art = abstract === 0 ? each(8, () => rect(x + Math.floor(dice.next() * 5) * (fw / 5), y + Math.floor(dice.next() * 5) * (fh / 5), fw * dice.pick([0.2, 0.4, 0.6]), fh * dice.pick([0.2, 0.4]), dice.pick(tones))) + line(each(4, (at) => `M${n(x + (at + 1) * fw * 0.2)} ${n(y)}v${n(fh)}M${n(x)} ${n(y + (at + 1) * fh * 0.2)}h${n(fw)}`), '#1b1b1e', 7)
    : abstract === 1 ? each(11, () => disc(x + dice.next() * fw, y + dice.next() * fh, dice.between(0.05, 0.3) * fh, dice.pick(tones), 'opacity="0.86"')) + line(`M${n(x)} ${n(y + fh * 0.7)}Q${n(x + fw * 0.4)} ${n(y)} ${n(x + fw)} ${n(y + fh * 0.4)}`, tones[4], 9)
      : each(9, (at) => shape(`M${n(x)} ${n(y + (at / 9) * fh)}q${n(fw * 0.25)} ${n(dice.between(-60, 60))} ${n(fw * 0.5)} 0t${n(fw * 0.5)} 0V${n(y + fh)}H${n(x)}Z`, tones[at % 5]));
  const shine = fade([[0, '#fff8e2', 0.5], [1, '#fff8e2', 0]], { round: true });
  return shine.def + rect(0, 0, w, h * 0.8, wall) + disc(x + fw / 2, y + fh * 0.4, fw * 1.1, shine.url) + rect(0, h * 0.8, w, h * 0.2, '#a98660') + rect(0, h * 0.79, w, 7, '#000000', 'opacity="0.2"') + rect(x - 12, y - 6, fw + 34, fh + 28, '#000000', 'opacity="0.18"') + rect(x - 14, y - 14, fw + 28, fh + 28, dice.pick(['#c79a4b', '#2a2624', '#efe9dc'])) + rect(x, y, fw, fh, tones[3]) + inside(area, art) + rect(x + fw + 34, y + fh * 0.7, 32, 22, '#fbfaf6') + (who.length ? people({ ...view, light: { ...view.light, dark: 0, on: (colour) => (typeof colour === 'string' ? colour : hex(colour)) } }, w * dice.between(0.42, 0.62), h * 0.985, h * 0.56, { behind: dice.chance(0.65), stances: ['stand'] }) : '');
};
