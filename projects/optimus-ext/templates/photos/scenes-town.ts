import { type Point, disc, each, fade, hex, inside, line, moved, n, poly, rect, shape, twice } from './draw';
import { bike, lighter, sail, townHouse, tree, wall } from './draw-things';
import { falling, skyOf } from './light';
import { water } from './scenes-coast';
import { type Scene, passers, people } from './view';

/** Old houses along a canal, upside down in the water. */
export const canal: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const quay = h * dice.between(0.58, 0.7);
  let row = '';
  for (let x = -dice.between(0, 60); x < w;) {
    const wide = dice.between(0.09, 0.15) * Math.max(w, h);
    row += townHouse(dice, x, quay, wide, h * dice.between(0.34, 0.5), light, 0.06);
    x += wide + 1;
  }
  const stone = light.on('#7d756c');
  const street = rect(0, quay, w, h * 0.035, light.on('#a69a8b')) + rect(0, quay + h * 0.033, w, h * 0.05, stone) + each(26, () => rect(dice.next() * w, quay + h * dice.between(0.036, 0.074), dice.between(14, 34), 2, light.on('#5e574f'), 'opacity="0.6"'));
  const top = quay + h * 0.08;
  const lamps = light.dark > 0.3 ? each(5, (at) => { const x = w * (0.1 + at * 0.2); return line(`M${n(x)} ${n(quay + 4)}V${n(quay - h * 0.13)}`, light.on('#2a2c30'), 3) + disc(x, quay - h * 0.14, 6, '#ffe7ae') + disc(x, quay - h * 0.14, 24, '#ffdf98', 'opacity="0.22"'); }) : '';
  const bikes = each(dice.whole(2, 6), () => bike(dice.next() * w, quay + 7, h * 0.052, light, dice.pick(['#2f6f9f', '#c8453f', '#31353b', '#e0a83a', '#4d7c5a'])));
  const front = dice.chance(0.55);
  const trees = each(dice.whole(1, 3), () => tree(dice, dice.next() * w, quay + 8, h * dice.between(0.32, 0.46), light, month));
  const boat = (): string => { const [x, y, s] = [dice.between(0.1, 0.8) * w, top + h * dice.between(0.05, 0.12), h * dice.between(0.0012, 0.0019)]; const paint = dice.pick(['#27435c', '#7a2f2b', '#f0ead9', '#2f5c46']); return moved(x, y, s, shape('M-90-14H92L74 14H-76Z', light.on(paint)) + rect(-90, -17, 182, 5, light.on(lighter(paint, 0.5))) + (dice.chance(0.5) ? rect(-46, -44, 86, 28, light.on('#ece5d5'), 'rx="4"') + each(4, (at) => rect(-38 + at * 20, -37, 13, 12, light.dark > 0.3 ? '#ffd98a' : light.on('#4a5a68'))) : '')); };
  const houses = twice(row + trees);
  const ripples = each(44, () => { const y = dice.between(top + 4, h); return line(`M${n(dice.between(-0.1, 1) * w + Math.sin(time + y) * 6)} ${n(y)}q${n(w * 0.05)} ${n(dice.between(-4, 4))} ${n(w * dice.between(0.05, 0.16))} 0`, dice.chance(0.6) ? hex(light.middle) : light.on('#223a40'), dice.between(1.5, 4), 'opacity="0.5"'); });
  return skyOf(dice, light, w, quay, time) + street + houses.first + bikes + lamps + rect(0, top, w, h - top, light.on('#3d5a5e')) + inside(`M0 ${n(top)}H${w}V${h}H0Z`, houses.again(`transform="translate(0 ${n(top * 2)}) scale(1 -1)" opacity="0.42"`)) + ripples + boat() + (dice.chance(0.4) ? boat() : '')
    + (front ? tree(dice, dice.chance(0.5) ? w * 0.03 : w * 0.97, h * 1.12, h * 1.05, light, month) : '') + (who.length ? rect(0, h * 0.93, w, h * 0.07, light.on('#8d8275')) + people(view, w * 0.5, h * 0.985, h * 0.46, { warm: month < 4 || month > 10 }) : '') + falling(dice, light, w, h, time);
};

const FRONTS: Readonly<Record<string, readonly string[]>> = {
  south: ['#f2c9a0', '#e7a877', '#f3e4c8', '#9fc3cf', '#efd077', '#d98c7a', '#f7f1e6'],
  north: ['#8a4b3a', '#a8674a', '#c9b18f', '#59626b', '#7c5a48', '#e3d9c6', '#b98a63'],
};
/** A street that runs away from you. In the south it has colours and washing, in winter lights. */
const streetOf = (kind: 'south' | 'north'): Scene => (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const vanish: Point = [w * dice.between(0.36, 0.64), h * dice.between(0.46, 0.58)];
  const ground = h * dice.between(1.25, 1.5);
  const roof = -h * dice.between(0.5, 0.95);
  const xmas = month === 12;
  const stone = fade([[0, light.on('#b7a998', 0.4)], [1, light.on(kind === 'south' ? '#cfc4b2' : '#8f877d')]]);
  const spot = (x: number, deep: number): Point => [vanish[0] + (x - vanish[0]) * deep, vanish[1] + (ground - vanish[1]) * deep];
  const cuts = [0.08, 0.14, 0.21, 0.31, 0.46, 0.7, 1.15, 1.9];
  const sides = cuts.slice(0, -1).map((from, at) => [0, w].map((edge) => wall(dice, light, { edge, vanish, ground, roof: roof * dice.between(0.68, 1), from, to: cuts[at + 1], colour: dice.pick(FRONTS[kind]), rows: 3, columns: 2, shop: dice.chance(0.45) ? dice.pick(['#c8453f', '#2f6f5f', '#e0a83a', '#2f5f8f', '#f1e9da']) : undefined })).join('')).join('');
  const cobbles = each(11, (at) => { const deep = 0.12 + (at / 11) ** 2; return line(`M${n(spot(0, deep)[0])} ${n(spot(0, deep)[1])}H${n(spot(w, deep)[0])}`, light.on('#6e6559'), 1 + deep * 2, 'opacity="0.35"'); }) + each(5, (at) => { const x = w * (at / 4); return line(`M${n(vanish[0])} ${n(vanish[1])}L${n(spot(x, 1.4)[0])} ${n(spot(x, 1.4)[1])}`, light.on('#6e6559'), 1.4, 'opacity="0.25"'); });
  const over = (y: number, deep: number): { readonly d: string; readonly at: (share: number) => Point } => {
    const [a, b]: readonly Point[] = [0, w].map((x) => [vanish[0] + (x - vanish[0]) * deep, vanish[1] + (y - vanish[1]) * deep] as const);
    const sag = 60 * deep;
    return { d: `M${n(a[0])} ${n(a[1])}Q${n((a[0] + b[0]) / 2)} ${n(a[1] + sag * 2)} ${n(b[0])} ${n(b[1])}`, at: (share) => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share + sag * 4 * share * (1 - share)] };
  };
  const strings = kind === 'north' && (xmas || light.dark > 0.3) ? [1.1, 0.7, 0.45, 0.3].map((deep) => { const own = over(-h * 0.15, deep); return line(own.d, light.on('#2c2c30'), 1.4) + each(15, (at) => { const [x, y] = own.at(at / 14); return disc(x, y + 4, 2 + deep * 4, '#ffe3a0') + disc(x, y + 4, 7 + deep * 11, '#ffd27a', 'opacity="0.16"'); }); }).join('') : '';
  const washing = kind === 'south' ? [0.95, 0.6].map((deep) => { const own = over(-h * 0.1, deep); return line(own.d, light.on('#4a4642'), 1.4) + each(8, (at) => { if (dice.chance(0.25)) return ''; const [x, y] = own.at(0.1 + at * 0.1); return shape(`M${n(x)} ${n(y)}h${n(40 * deep)}l${n(Math.sin(time * 2 + at) * 4 - 3)} ${n(58 * deep)}h${n(-34 * deep)}Z`, light.on(dice.pick(['#ffffff', '#e2705e', '#7fb0c4', '#f0cf6a', '#f3ece0']))); }); }).join('') : '';
  const tram = kind === 'south' && dice.chance(0.4) ? (() => { const deep = dice.between(0.3, 0.5); const [x, y] = spot(w * dice.between(0.35, 0.6), deep); return moved(x, y, deep * h * 0.0062, rect(-34, -86, 68, 80, light.on('#f2bf32'), 'rx="7"') + rect(-34, -50, 68, 10, light.on('#f8f3e6')) + rect(-28, -78, 17, 25, light.on('#38454f'), 'rx="2"') + rect(-8.5, -78, 17, 25, light.on('#38454f'), 'rx="2"') + rect(11, -78, 17, 25, light.on('#38454f'), 'rx="2"') + disc(0, -28, 7, '#fff5cf') + rect(-30, -8, 60, 6, light.on('#2b2b2e')) + rect(-15, -96, 30, 9, light.on('#2b2b2e')) + line('M-10-96 10-122', light.on('#2b2b2e'), 2)); })() : '';
  const walkers = passers(view, dice.whole(3, 8), () => { const deep = dice.between(0.12, 0.42); const [x, y] = spot(dice.between(0.22, 0.78) * w, deep); return { x, y, tall: (ground - vanish[1]) * deep * 0.86, far: Math.max(0, 0.5 - deep) }; });
  return skyOf(dice, light, w, vanish[1] + 20, time) + stone.def + shape(poly([vanish, spot(w * 1.6, 2), spot(-w * 0.6, 2)]), stone.url) + cobbles + sides + tram + walkers + washing + strings + (who.length ? people(view, w * dice.between(0.4, 0.6), h * 0.97, h * dice.between(0.44, 0.58), { behind: dice.chance(0.3), warm: xmas }) : '') + falling(dice, light, w, h, time);
};
export const southStreet = streetOf('south');
export const northStreet = streetOf('north');

/** Red roofs down to the river, from a hill. */
export const roofs: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const horizon = h * dice.between(0.3, 0.42);
  const parts = [skyOf(dice, light, w, horizon, time), water(view, horizon, horizon + h * 0.14, '#3f7f98'), shape(`M0 ${n(horizon + 2)}Q${n(w * 0.4)} ${n(horizon - h * 0.05)} ${w} ${n(horizon + 1)}Z`, light.on('#6d8a76', 0.7))];
  for (let at = 0; at < 8; at++) {
    const deep = at / 7;
    const y = horizon + h * (0.1 + deep ** 1.25 * 0.86);
    const size = h * (0.035 + deep * 0.13);
    for (let x = -size + dice.between(-size, 0); x < w + size;) {
      const [wide, tall] = [size * dice.between(0.9, 1.7), size * dice.between(0.9, 1.6)];
      const front = dice.pick(['#f7f0e2', '#f3dfc0', '#efc9a4', '#fbf8f0', '#e9b9a0', '#dfe6e4']);
      const far = 0.5 - deep * 0.5;
      const roof = light.on(dice.pick(['#c4623d', '#b4552f', '#d07a4c', '#a8492f']), far);
      parts.push(rect(x, y - tall, wide, tall * 1.6, light.on(front, far)), shape(poly([[x - wide * 0.05, y - tall], [x + wide * 0.18, y - tall - size * 0.4], [x + wide * 0.86, y - tall - size * 0.4], [x + wide * 1.05, y - tall]]), roof), rect(x + wide * 0.72, y - tall, wide * 0.28, tall * 1.6, light.on('#5f6a7c', far), 'opacity="0.16"'));
      parts.push(each(Math.round(wide / size) + 1, (step) => rect(x + wide * (0.16 + step * 0.3), y - tall * 0.72, size * 0.15, size * 0.25, light.dark > 0.3 && dice.chance(0.55) ? '#ffd283' : light.on('#5b6670', far))));
      x += wide * dice.between(0.96, 1.2);
    }
    if (at === 3) parts.push(each(dice.whole(1, 2), () => { const [x, s] = [dice.between(0.15, 0.85) * w, h * 0.0016]; return moved(x, y, s, rect(-20, -128, 40, 130, light.on('#f3e9d6', 0.25)) + shape('M-24-128 0-172 24-128Z', light.on('#b4552f', 0.25)) + rect(-7, -112, 14, 24, light.on('#4a5560', 0.25), 'rx="7"') + line('M0-172V-186M-5-180H5', light.on('#3a3a3e', 0.25), 2.4)); }));
  }
  if (who.length) parts.push(rect(0, h * 0.9, w, h * 0.1, light.on('#e6dccb')), people(view, w * 0.5, h * 0.99, h * 0.48));
  return parts.join('');
};

/** A big city in the dark, with its lights in the river. */
export const skyline: Scene = (view) => {
  const { w, h, dice, light, time } = view;
  const foot = h * dice.between(0.6, 0.74);
  const layer = (far: number, low: number, high: number): string => { let out = ''; for (let x = -10; x < w;) { const [wide, tall] = [w * dice.between(0.04, 0.1), h * dice.between(low, high)]; out += rect(x, foot - tall, wide, tall + 2, light.on('#56657a', far)) + (dice.chance(0.25) ? line(`M${n(x + wide / 2)} ${n(foot - tall)}v${n(-h * 0.05)}`, light.on('#56657a', far), 2.4) : '') + each(Math.round((tall / h) * 46), () => rect(x + 4 + Math.floor((dice.next() * (wide - 12)) / 9) * 9, foot - tall + 7 + Math.floor((dice.next() * (tall - 14)) / 13) * 13, 4.6, 6, light.dark > 0.2 ? dice.pick(['#ffd98a', '#ffe9bd', '#ffc36a', '#d8ecff']) : light.on('#c9d8e6', far), 'opacity="0.85"')); x += wide * dice.between(0.9, 1.15); } return out; };
  const glints = each(70, () => { const at = dice.next(); const x = dice.next() * w; return rect(x + Math.sin(time * 1.6 + at * 30) * 5, foot + at * (h - foot), dice.between(8, 38) * (0.4 + at), 2.4, light.dark > 0.2 ? dice.pick(['#ffcf7c', '#ff9d6a', '#9fd0ff']) : hex(light.low), 'rx="1" opacity="0.5"'); });
  return skyOf(dice, light, w, foot, time) + layer(0.6, 0.12, 0.34) + layer(0.25, 0.07, 0.24) + water(view, foot, h, '#1d3b55') + glints + (dice.chance(0.4) ? sail(w * dice.between(0.2, 0.8), foot + h * 0.1, h * 0.13, light, 0.1) : '');
};

/** The big wheel of a fair, best when it gets dark. */
export const fair: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const [x, y, r] = [w * dice.between(0.35, 0.68), h * dice.between(0.38, 0.46), Math.min(w, h) * dice.between(0.3, 0.38)];
  const lit = light.dark > 0.1;
  const colours = ['#ff5a5f', '#ffd45c', '#5ad1c8', '#a48bff', '#ff9d4d'];
  const wheel = each(12, (at) => { const turn = (at / 12) * Math.PI * 2 + time * 0.25; const [px, py] = [x + Math.cos(turn) * r, y + Math.sin(turn) * r]; const colour = colours[at % 5]; return line(`M${n(x)} ${n(y)}L${n(px)} ${n(py)}`, lit ? colour : light.on('#e8ecf0'), 2.6, 'opacity="0.8"') + (lit ? each(4, (dot) => disc(x + Math.cos(turn) * r * (0.25 + dot * 0.2), y + Math.sin(turn) * r * (0.25 + dot * 0.2), 3.4, '#fff3cf')) + disc(px, py, 24, colour, 'opacity="0.2"') : '') + shape(`M${n(px - 13)} ${n(py)}h26l-4 20h-18Z`, light.on(colour, 0, 1.1)) + shape(`M${n(px - 15)} ${n(py)}q15-17 30 0Z`, light.on('#f8f3e8', 0, 1.1)); });
  const rim = disc(x, y, r, 'none', `stroke="${lit ? '#ffe6ad' : light.on('#dfe5ea')}" stroke-width="5"`) + disc(x, y, r * 0.82, 'none', `stroke="${light.on('#b9c3cc')}" stroke-width="2.4"`);
  const legs = line(`M${n(x - r * 0.55)} ${n(h * 0.88)}L${n(x)} ${n(y)}L${n(x + r * 0.55)} ${n(h * 0.88)}`, light.on('#c9d2da'), 10);
  const stalls = each(7, (at) => { const [sx, wide, tall] = [(at / 6.4) * w - 30, w * 0.13, h * dice.between(0.1, 0.16)]; const colour = colours[(at + 1) % 5]; return rect(sx, h * 0.88 - tall, wide, tall, lit ? '#ffcf7a' : light.on('#efe5d3')) + shape(`M${n(sx - 8)} ${n(h * 0.88 - tall)}L${n(sx + wide / 2)} ${n(h * 0.88 - tall * 1.7)}L${n(sx + wide + 8)} ${n(h * 0.88 - tall)}Z`, light.on(colour, 0, 1.15)) + each(5, (dot) => disc(sx + (dot / 4) * wide, h * 0.88 - tall, 4, '#fff6d8')); });
  return skyOf(dice, light, w, h * 0.88, time) + legs + rim + wheel + disc(x, y, 14, light.on('#f3f0e8')) + stalls + rect(0, h * 0.88, w, h * 0.12, light.on('#4c4a50')) + passers(view, 12, () => ({ x: dice.next() * w, y: h * dice.between(0.92, 1), tall: h * 0.16 })) + (who.length ? people(view, w * 0.5, h * 1.0, h * 0.46, { stances: ['wave', 'cheer', 'stand'] }) : '');
};
