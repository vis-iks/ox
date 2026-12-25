import { type Dice, disc, each, fade, hex, line, mix, moved, n, oval, rect, rgb, shape, inside } from './draw';
import { deeper, lighter } from './draw-things';
import { inLamp } from './scenes-home';
import type { Scene } from './view';

type On = (colour: string, more?: number) => string;

/** Leaves of basil or mint. */
const leaves = (dice: Dice, on: On, many: number, reach: number, size: number, colour = '#4f8f3f'): string => each(many, () => { const [turn, off] = [dice.next() * 6.28, Math.sqrt(dice.next()) * reach]; return moved(Math.cos(turn) * off, Math.sin(turn) * off, 1, shape(`M0 ${n(-size)}C${n(size * 0.7)} ${n(-size * 0.5)} ${n(size * 0.6)} ${n(size * 0.6)} 0 ${n(size)}C${n(-size * 0.6)} ${n(size * 0.6)} ${n(-size * 0.7)} ${n(-size * 0.5)} 0 ${n(-size)}Z`, on(colour, dice.between(0.85, 1.2))) + line(`M0 ${n(-size * 0.8)}V${n(size * 0.8)}`, on(colour, 0.7), size * 0.08), dice.whole(0, 360)); });
const spread = (dice: Dice, many: number, reach: number, draw: (x: number, y: number) => string): string => each(many, () => { const [turn, off] = [dice.next() * 6.28, Math.sqrt(dice.next()) * reach]; return draw(Math.cos(turn) * off, Math.sin(turn) * off); });

/** What can be on a plate of 100 around 0, 0. */
const DISHES: Readonly<Record<string, (dice: Dice, on: On) => string>> = {
  pizza: (dice, on) => disc(0, 0, 90, on('#d79a53')) + disc(0, 0, 90, 'none', `stroke="${on('#b8742f')}" stroke-width="5" stroke-dasharray="26 14 9 18"`) + disc(0, 0, 77, on('#c4452c')) + spread(dice, 15, 68, (x, y) => oval(x, y, dice.between(9, 17), dice.between(7, 13), on('#f7ecd2'), 'opacity="0.95"')) + spread(dice, 9, 60, (x, y) => disc(x, y, 11, on('#a8322a')) + disc(x - 2, y - 2, 8.5, on('#c14a3a'))) + leaves(dice, on, 7, 58, 11) + line('M-90 0H90M0-90V90M-64-64 64 64M64-64-64 64', on('#8a5a2a'), 1.4, 'opacity="0.35"'),
  pancakes: (dice, on) => each(5, (at) => disc(dice.between(-5, 5), dice.between(-5, 5) - at * 3, 62 - at, on('#c98a42')) + disc(-at, -at * 3 - 1, 57 - at, on('#eab96a')) + disc(-at, -at * 3 - 1, 46 - at, on('#d59a4a'), 'opacity="0.55"')) + shape('M-40-24C-20-50 30-46 42-16 48 10 38 30 44 52 30 60 26 36 12 30-6 50-22 30-34 36-48 14-52-4-40-24Z', on('#8d4a1c'), 'opacity="0.72"') + rect(-13, -26, 26, 22, on('#fbe48a'), 'rx="4" transform="rotate(14)"') + spread(dice, 12, 74, (x, y) => disc(x, y, 7, on(dice.pick(['#3f4a86', '#c22f45', '#2f3a70']))) + disc(x - 2, y - 2, 2, '#fff', 'opacity="0.5"')),
  salad: (dice, on) => disc(0, 0, 84, on('#f3efe6')) + disc(0, 0, 77, on('#5c7f38')) + leaves(dice, on, 26, 66, 23, '#74a043') + leaves(dice, on, 14, 60, 20, '#94b85a') + spread(dice, 9, 58, (x, y) => disc(x, y, 12, on('#d23b2f')) + disc(x, y, 8, on('#e8604a')) + disc(x - 3, y - 4, 2.6, '#fff', 'opacity="0.6"')) + spread(dice, 7, 58, (x, y) => disc(x, y, 13, on('#7fae58')) + disc(x, y, 11, on('#dcebb9')) + disc(x, y, 5, on('#c4dc96'))) + spread(dice, 12, 60, (x, y) => rect(x, y, 13, 11, on('#fdfaf2'), `rx="2" transform="rotate(${dice.whole(0, 80)} ${n(x)} ${n(y)})"`)) + spread(dice, 7, 58, (x, y) => disc(x, y, 6.5, on('#33283f')) + disc(x, y, 2.4, on('#8d7a8a'))),
  pasta: (dice, on) => disc(0, 0, 60, on('#e0a94c')) + each(46, () => { const turn = dice.next() * 6.28; const off = dice.between(4, 50); return line(`M${n(Math.cos(turn) * off)} ${n(Math.sin(turn) * off)}q${n(dice.between(-34, 34))} ${n(dice.between(-34, 34))} ${n(dice.between(-38, 38))} ${n(dice.between(-38, 38))}`, on('#f2cd78', dice.between(0.84, 1.1)), 5); }) + spread(dice, 7, 30, (x, y) => oval(x, y, dice.between(9, 19), dice.between(8, 14), on('#c03f28'), 'opacity="0.92"')) + spread(dice, 7, 38, (x, y) => disc(x, y, 8, on('#7a4a30')) + disc(x - 2, y - 2, 5, on('#96603f'))) + leaves(dice, on, 5, 26, 13) + spread(dice, 26, 46, (x, y) => rect(x, y, 6, 2.4, on('#fff8e0'), `transform="rotate(${dice.whole(0, 180)} ${n(x)} ${n(y)})"`)),
  eggs: (dice, on) => disc(0, 0, 92, on('#26272b')) + rect(86, -10, 70, 20, on('#26272b'), 'rx="9"') + disc(0, 0, 82, on('#b83c24')) + spread(dice, 26, 74, (x, y) => oval(x, y, dice.between(6, 17), dice.between(5, 11), on(dice.pick(['#d2542f', '#9c2f1f', '#e27a3a', '#6d8f3f'])), 'opacity="0.8"')) + each(4, (at) => { const [x, y] = [Math.cos(at * 1.57 + 0.5) * 42, Math.sin(at * 1.57 + 0.5) * 42]; return shape(`M${n(x - 27)} ${n(y)}Q${n(x - 24)} ${n(y - 28)} ${n(x + 3)} ${n(y - 25)}T${n(x + 27)} ${n(y + 4)}Q${n(x + 16)} ${n(y + 27)} ${n(x - 5)} ${n(y + 23)}T${n(x - 27)} ${n(y)}Z`, on('#fdf9ee')) + disc(x, y, 11.5, on('#f2a51f')) + disc(x - 3, y - 4, 3, '#fff', 'opacity="0.75"'); }) + leaves(dice, on, 14, 74, 7),
  soup: (dice, on) => { const colour = dice.pick(['#e08a2c', '#7f9f45', '#c4452c', '#efd9a0']); return disc(0, 0, 84, on('#e8e2d6')) + disc(0, 0, 73, on(colour)) + disc(8, 10, 60, on(lighter(colour, 0.1)), 'opacity="0.6"') + line('M-34-8C-20-42 34-34 30-2 26 24-14 24-12 4-10-12 12-10 12 2', on('#fff8e8'), 6.5, 'opacity="0.92"') + leaves(dice, on, 7, 34, 8) + spread(dice, 11, 50, (x, y) => rect(x, y, 10, 9, on('#c48a48'), `rx="2" transform="rotate(${dice.whole(0, 80)} ${n(x)} ${n(y)})"`)); },
  sushi: (dice, on) => rect(-90, -42, 192, 104, '#1a120c', 'rx="7" opacity="0.28"') + rect(-96, -52, 192, 104, on('#2e2a29'), 'rx="7"') + each(2, (row) => each(5, (at) => { const [x, y] = [-78 + at * 39, row ? 24 : -24]; return row ? disc(x, y, 17, on('#1f2a26')) + disc(x, y, 13.4, on('#fbf9f2')) + disc(x, y, 6.4, on(dice.pick(['#f08a5a', '#8ab04a', '#e4574a', '#f3c74f']))) : rect(x - 13, y - 19, 26, 38, on('#fbf9f2'), 'rx="9"') + rect(x - 14, y - 17, 28, 32, on(dice.pick(['#f48a5e', '#e2574a', '#f7d2b8'])), 'rx="9"') + line(`M${x - 9} ${y - 9}l18 7M${x - 9} ${y}l18 7`, '#ffffff', 2, 'opacity="0.5"'); })) + disc(82, 40, 9, on('#8fb353')),
  waffle: (dice, on) => rect(-60, -60, 120, 120, on('#c98a3f'), 'rx="16" transform="rotate(8)"') + `<g transform="rotate(8)">${each(25, (at) => rect(-50 + (at % 5) * 21, -50 + Math.floor(at / 5) * 21, 15, 15, on('#a9692a'), 'rx="3"'))}</g>` + spread(dice, 7, 28, (x, y) => disc(x, y, 14, on('#fffaf0'))) + spread(dice, 10, 48, (x, y) => shape(`M${n(x)} ${n(y + 11)}C${n(x - 13)} ${n(y)} ${n(x - 9)} ${n(y - 10)} ${n(x)} ${n(y - 7)}C${n(x + 9)} ${n(y - 10)} ${n(x + 13)} ${n(y)} ${n(x)} ${n(y + 11)}Z`, on('#d0293a')) + shape(`M${n(x - 6)} ${n(y - 7)}l6 4 6-4-6-5Z`, on('#5f9f45'))),
  cheese: (dice, on) => rect(-92, -55, 196, 132, '#1a120c', 'rx="16" opacity="0.28"') + rect(-98, -66, 196, 132, on('#9c6b41'), 'rx="16"') + shape('M-82-44-20-52-14 2Z', on('#f3d06a')) + shape('M-82-44-14 2-18 12-86-34Z', on('#d9a93f')) + disc(44, -26, 31, on('#f7f1df')) + shape('M44-26 76-38A33 33 0 0 1 72-8Z', on('#9c6b41')) + spread(dice, 17, 20, (x, y) => disc(x - 46, y + 38, 9.4, on(dice.pick(['#5c2f55', '#7a3f6a', '#44244a']))) + disc(x - 49, y + 35, 2.4, '#fff', 'opacity="0.4"')) + each(5, (at) => oval(18 + at * 15, 40, 15, 19, on('#d8a765')) + oval(18 + at * 15, 40, 12, 16, on('#f1d5a2'))) + leaves(dice, on, 4, 14, 11),
};
const NAMES = Object.keys(DISHES);

/** A table seen from above, laid for one or for more. */
export const plate: Scene = (view) => {
  const { w, h, dice, light } = view;
  const on: On = (colour, more = 1) => inLamp(light.dark, colour, more);
  const top = dice.pick(['#b98654', '#7a5236', '#e9e4da', '#39424a', '#d8c5a4', '#5c7f86', '#f3efe8']);
  const wood = dice.chance(0.6);
  const table = rect(0, 0, w, h, on(top)) + (wood
    ? each(7, (at) => rect(0, (at / 7) * h, w, 3, on(deeper(top, 0.3))) + each(3, () => line(`M${n(dice.between(-0.1, 0.7) * w)} ${n(((at + dice.between(0.2, 0.85)) / 7) * h)}q${n(w * 0.12)} ${n(dice.between(-7, 7))} ${n(w * dice.between(0.2, 0.5))} 2`, on(deeper(top, 0.14)), 2.4, 'opacity="0.6"')))
    : each(26, () => oval(dice.next() * w, dice.next() * h, dice.between(10, 80), dice.between(4, 24), on(dice.chance(0.5) ? lighter(top, 0.12) : deeper(top, 0.05)), 'opacity="0.35"')));
  const size = Math.min(w, h);
  const cast = (x: number, y: number, r: number): string => oval(x + r * 0.09, y + r * 0.13, r * 1.02, r * 1.02, '#1a120c', 'opacity="0.28"');
  const dish = dice.pick(NAMES);
  const serve = (x: number, y: number, r: number): string => {
    const china = dice.pick(['#faf7f0', '#f4efe4', '#3f5560', '#dfe6e4', '#e8c9b0']);
    const flat = dish === 'eggs' || dish === 'sushi' || dish === 'cheese';
    return (dish === 'eggs' || !flat ? cast(x, y, r * (flat ? 0.92 : 1)) : '') + (flat ? '' : disc(x, y, r, on(china)) + disc(x, y, r * 0.97, on(lighter(china, 0.2))) + disc(x, y, r * 0.74, on(deeper(china, 0.06)))) + moved(x, y, (r / 100) * (dish === 'soup' || dish === 'salad' ? 1.02 : flat ? 1.05 : 0.92), DISHES[dish](dice, on), dice.whole(-40, 40));
  };
  const steel = on('#c9ccd0');
  const fork = (x: number, y: number, s: number, turn: number): string => moved(x, y, s, rect(-3, 0, 6, 96, steel, 'rx="3"') + rect(-11, -46, 22, 50, steel, 'rx="8"') + each(3, (at) => rect(-7.5 + at * 5.7, -48, 3, 32, on(top))), turn);
  const knife = (x: number, y: number, s: number, turn: number): string => moved(x, y, s, rect(-4, 4, 8, 92, steel, 'rx="4"') + shape('M-4 6V-40Q-4-54 5-58V6Z', steel), turn);
  const cup = (x: number, y: number, r: number): string => cast(x, y, r) + disc(x, y, r * 1.35, on('#f7f3ea')) + rect(x + r * 0.8, y - r * 0.16, r * 0.62, r * 0.32, on('#efe9dd'), `rx="${n(r * 0.14)}"`) + disc(x, y, r, on('#fdfbf5')) + disc(x, y, r * 0.86, on('#6f4326')) + disc(x, y, r * 0.72, on('#c79665')) + shape(`M${n(x)} ${n(y + r * 0.44)}C${n(x - r * 0.62)} ${n(y)} ${n(x - r * 0.4)} ${n(y - r * 0.5)} ${n(x)} ${n(y - r * 0.22)}C${n(x + r * 0.4)} ${n(y - r * 0.5)} ${n(x + r * 0.62)} ${n(y)} ${n(x)} ${n(y + r * 0.44)}Z`, on('#fbf1dd'));
  const glass = (x: number, y: number, r: number): string => cast(x, y, r) + disc(x, y, r, '#ffffff', 'opacity="0.36"') + disc(x, y, r * 0.86, on(dice.pick(['#f0a63a', '#7f1f33', '#dfeef2', '#e8d27a'])), 'opacity="0.85"') + each(3, () => rect(x + dice.between(-0.5, 0.2) * r, y + dice.between(-0.5, 0.2) * r, r * 0.34, r * 0.34, '#ffffff', 'opacity="0.35" rx="3"')) + disc(x, y, r, 'none', 'stroke="#ffffff" stroke-width="3" opacity="0.75"');
  const [x, y, r] = [w * dice.between(0.42, 0.58), h * dice.between(0.46, 0.6), size * dice.between(0.3, 0.42)];
  const cloth = dice.chance(0.55) ? moved(x - r * 1.25, y + r * 0.1, 1, rect(-r * 0.42, -r, r * 0.84, r * 1.9, on(dice.pick(['#c8653f', '#5a7f86', '#f0e6d2', '#8a9a70']))) + each(4, (at) => rect(-r * 0.42, -r * 0.86 + at * r * 0.12, r * 0.84, 4, '#ffffff', 'opacity="0.4"')), dice.whole(-7, 7)) : '';
  const sun = fade([[0, '#fff3d6', 0.34], [0.5, '#fff3d6', 0.04], [1, '#1a120c', 0.3]], { at: dice.chance(0.5) ? 'x1="0" y1="0" x2="1" y2="1"' : 'x1="1" y1="0" x2="0" y2="1"' });
  return table + cloth + serve(x, y, r) + (dice.chance(0.65) ? serve(w * (dice.chance(0.5) ? 1.02 : -0.02), h * dice.between(-0.02, 0.2), r * 0.96) : '') + fork(x - r * 1.22, y - r * 0.2, r / 110, -4) + knife(x + r * 1.18, y - r * 0.2, r / 110, 3) + (dice.chance(0.6) ? cup(w * dice.between(0.8, 0.95), h * dice.between(0.08, 0.26), size * 0.085) : '') + (dice.chance(0.7) ? glass(w * dice.between(0.06, 0.24), h * dice.between(0.1, 0.24), size * 0.09) : '') + spread(dice, dice.whole(0, 16), size * 0.5, (cx, cy) => disc(x + cx, y + cy, dice.between(1.4, 3.4), on('#d9b27a'))) + sun.def + rect(0, 0, w, h, sun.url);
};

/** Coffee by a window, close. */
export const coffee: Scene = (view) => {
  const { w, h, dice, light, time } = view;
  const on: On = (colour, more = 1) => inLamp(light.dark, colour, more);
  const back = fade([[0, light.dark > 0.3 ? '#3a2a22' : on('#d8dfd9')], [1, light.dark > 0.3 ? '#5a3d2b' : on('#b9a78e')]]);
  const dots = each(11, () => disc(dice.next() * w, dice.between(0, 0.5) * h, dice.between(0.04, 0.12) * h, light.dark > 0.3 ? dice.pick(['#ffcf7a', '#ff9d6a', '#ffe7b8']) : dice.pick(['#ffffff', '#e6ecd9', '#c9d6c0']), `opacity="${n(dice.between(0.2, 0.5))}"`));
  const [x, y, r] = [w * dice.between(0.42, 0.6), h * 0.56, Math.min(w, h) * 0.27];
  const mug = dice.pick(['#f7f3ea', '#c8653f', '#3f5f6a', '#e0a83a', '#8a9a70']);
  const steam = each(3, (at) => line(`M${n(x + (at - 1) * r * 0.42)} ${n(y - r * 0.42)}q${n(Math.sin(time * 1.4 + at) * 18 + 14)} ${n(-r * 0.32)} 0 ${n(-r * 0.6)}t0 ${n(-r * 0.6)}`, '#ffffff', r * 0.07, 'opacity="0.22"'));
  const book = dice.chance(0.6) ? moved(w * 0.18, h * 0.88, h / 560, shape('M-130 0-10-34 120-4 0 44Z', on('#fbf7ec')) + shape('M-130 0-130 8 0 54 120 6V-4L0 44Z', on('#c8653f')) + each(6, (at) => line(`M${-104 + at * 17} ${-3 - at * 4.6}l104 34`, on('#a9a196'), 1.7))) : '';
  return back.def + rect(0, 0, w, h, back.url) + dots + rect(0, h * 0.66, w, h * 0.34, on('#8d6242')) + rect(0, h * 0.655, w, 5, on('#c79a68')) + each(5, () => line(`M0 ${n(dice.between(0.7, 1) * h)}q${n(w * 0.5)} ${n(dice.between(-9, 9))} ${w} 0`, on('#6f4a30'), 2.4, 'opacity="0.5"')) + book + oval(x + 14, y + r * 1.02, r * 1.6, r * 0.33, '#1a0f08', 'opacity="0.3"') + oval(x, y + r * 0.95, r * 1.45, r * 0.33, on('#f3eee3')) + oval(x, y + r * 0.92, r * 1.1, r * 0.22, on('#ded6c8')) + `<path d="M${n(x + r * 0.9)} ${n(y - r * 0.1)}C${n(x + r * 1.6)} ${n(y - r * 0.2)} ${n(x + r * 1.5)} ${n(y + r * 0.7)} ${n(x + r * 0.72)} ${n(y + r * 0.56)}" fill="none" stroke="${on(mug, 0.92)}" stroke-width="${n(r * 0.17)}"/>` + shape(`M${n(x - r)} ${n(y - r * 0.36)}Q${n(x - r * 0.94)} ${n(y + r * 0.8)} ${n(x - r * 0.45)} ${n(y + r * 0.96)}H${n(x + r * 0.45)}Q${n(x + r * 0.94)} ${n(y + r * 0.8)} ${n(x + r)} ${n(y - r * 0.36)}Z`, on(mug)) + shape(`M${n(x + r * 0.2)} ${n(y - r * 0.2)}H${n(x + r)}Q${n(x + r * 0.94)} ${n(y + r * 0.8)} ${n(x + r * 0.45)} ${n(y + r * 0.96)}H${n(x + r * 0.2)}Z`, '#000', 'opacity="0.1"') + oval(x, y - r * 0.36, r, r * 0.3, on(mug, 1.1)) + oval(x, y - r * 0.35, r * 0.9, r * 0.25, on('#6f4326')) + oval(x, y - r * 0.34, r * 0.8, r * 0.21, on('#d2a472')) + shape(`M${n(x)} ${n(y - r * 0.2)}Q${n(x - r * 0.52)} ${n(y - r * 0.36)} ${n(x - r * 0.2)} ${n(y - r * 0.47)}Q${n(x)} ${n(y - r * 0.5)} ${n(x)} ${n(y - r * 0.42)}Q${n(x)} ${n(y - r * 0.5)} ${n(x + r * 0.2)} ${n(y - r * 0.47)}Q${n(x + r * 0.52)} ${n(y - r * 0.36)} ${n(x)} ${n(y - r * 0.2)}Z`, on('#fcf3e0')) + steam;
};

/** A market stall with boxes of fruit. */
export const market: Scene = (view) => {
  const { w, h, dice, light } = view;
  const kinds: readonly (readonly [string, string])[] = [['#e2492f', '#f58a5e'], ['#f0a52a', '#ffd06a'], ['#7fae3f', '#b5d56f'], ['#6a2f52', '#9c5a80'], ['#f3d23c', '#fff09a'], ['#c92f3f', '#f0707a'], ['#5b8f3a', '#8fbf5f']];
  const boxes = each(3, (row) => each(4, (column) => {
    const [bw, bh] = [w * 0.27, h * 0.25];
    const [x, y] = [column * bw * 0.98 - w * 0.03 + (row % 2) * -18, h * 0.24 + row * bh * 1.03];
    const [deep, pale] = dice.pick(kinds);
    const r = dice.between(0.075, 0.12) * bw;
    const fruit = each(3, (line2) => each(Math.floor((bw * 0.92) / (r * 1.75)), (at) => { const [fx, fy] = [x + r * 1.2 + at * r * 1.75 + (line2 % 2) * r * 0.8, y + r * 0.7 + line2 * r * 1.5]; return disc(fx, fy, r, light.on(deep, 0, dice.between(0.88, 1.1))) + disc(fx - r * 0.28, fy - r * 0.3, r * 0.5, light.on(pale), 'opacity="0.6"') + disc(fx - r * 0.36, fy - r * 0.42, r * 0.14, '#fff', 'opacity="0.7"'); }));
    const id = `M${n(x)} ${n(y - r)}h${n(bw)}v${n(bh)}h${n(-bw)}Z`;
    return rect(x, y, bw, bh * 0.94, light.on('#4a3323')) + inside(id, fruit) + rect(x - 3, y + bh * 0.62, bw + 6, bh * 0.36, light.on('#c49a68')) + line(`M${n(x)} ${n(y + bh * 0.8)}h${n(bw)}`, light.on('#94683c'), 2.6) + rect(x + bw * 0.32, y + bh * 0.52, bw * 0.34, bh * 0.24, light.on('#fdfaf0'), 'rx="3"') + `<text x="${n(x + bw * 0.49)}" y="${n(y + bh * 0.69)}" font-family="sans-serif" font-size="${n(bh * 0.15)}" font-weight="700" text-anchor="middle" fill="#2b2b2b">${dice.pick(['1,99', '2,50', '3,00', '0,89', '4,50'])}</text>`;
  }));
  const colour = dice.pick(['#c8453f', '#2f6f5f', '#2f5f8f', '#e0a83a']);
  const roof = each(12, (at) => shape(`M${n((at / 12) * w)} -4h${n(w / 12)}l${n((at - 5.5) * 3)} ${n(h * 0.15)}q${n(-w / 24)} 18 ${n(-w / 12 - 1)} 0Z`, light.on(at % 2 ? '#fbf7ee' : colour)));
  return rect(0, 0, w, h, light.on(hex(mix(rgb('#5a5048'), light.middle, 0.2)))) + boxes + rect(0, h * 0.16, w, h * 0.05, '#000', 'opacity="0.24"') + roof;
};
