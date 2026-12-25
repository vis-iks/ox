import { type Point, disc, each, fade, hex, hills, inside, line, mix, moved, n, oval, poly, rect, rgb, shape } from './draw';
import { grass, grassOf, leafOf, pine, tree, windmill } from './draw-things';
import { falling, skyOf } from './light';
import { water } from './scenes-coast';
import { type Scene, passers, people } from './view';

/** Snow on the tops of a ridge. */
function caps(points: readonly Point[], colour: string, deep: number): string {
  return points.map(([x, y], at) => {
    const [before, after] = [points[at - 1], points[at + 1]];
    if (!before || !after || y > before[1] || y > after[1]) return '';
    const toward = ([px, py]: Point, share: number): Point => [x + (px - x) * share, y + (py - y) * share];
    const [a, b] = [toward(before, Math.min(1, deep / Math.max(1, before[1] - y))), toward(after, Math.min(1, deep / Math.max(1, after[1] - y)))];
    return shape(poly([[x, y], b, [x + (b[0] - x) * 0.45, y + (b[1] - y) * 0.62], [x + (b[0] - x) * 0.1, y + (b[1] - y) * 0.95], [x + (a[0] - x) * 0.4, y + (a[1] - y) * 0.6], a]), colour);
  }).join('');
}

/** High mountains, with a lake, a meadow or pines in front. */
export const mountains: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const winter = month <= 3 || month === 12;
  const foot = h * dice.between(0.56, 0.68);
  const far = hills(dice, w, foot, foot - h * 0.1, h * 0.2, 0.32, 7);
  const main = hills(dice, w, foot + 2, foot - h * 0.06, h * dice.between(0.32, 0.44), 0.26, 5);
  const near = hills(dice, w, foot + 4, foot + h * 0.01, h * 0.13, 0, 5);
  const lake = dice.chance(0.45);
  const side = light.sun.x > 0.5 ? -1 : 1;
  const faces = main.points.map(([x, y], at) => { const next = main.points[at + 1]; return next && y < next[1] ? shape(poly([[x, y], next, [next[0] - 8 * side, foot], [x + 10 * side, foot]]), light.on('#3b4656', 0.3), 'opacity="0.34"') : ''; }).join('');
  const parts = [
    skyOf(dice, light, w, foot, time), shape(far.d, light.on('#6f7f95', 0.72)), caps(far.points, light.on('#f4f7fb', 0.45), h * 0.05),
    shape(main.d, light.on(winter ? '#77849a' : '#5f6b78', 0.3)), faces, caps(main.points, light.on('#fbfdff', 0.1), h * (winter ? 0.17 : dice.between(0.04, 0.09))),
    shape(near.d, light.on(winter ? '#dfe8f2' : '#4b6b48', 0.22)), each(26, () => { const x = dice.next() * w; return pine(x, foot + dice.between(-4, h * 0.02), h * dice.between(0.05, 0.1), light, '#33523f', 0.3, winter); }),
  ];
  if (lake) parts.push(water(view, foot, h, winter ? '#5d7f96' : '#2f7a86'), `<g transform="translate(0 ${n(foot * 2)}) scale(1 -1)" opacity="0.26">${shape(main.d, light.on('#4d5a68'))}${caps(main.points, light.on('#ffffff'), h * 0.09)}</g>`, shape(`M0 ${h}V${n(h * 0.93)}Q${n(w * 0.3)} ${n(h * 0.86)} ${n(w * 0.52)} ${n(h * 0.95)}T${w} ${n(h * 0.92)}V${h}Z`, light.on(winter ? '#eef3f8' : '#6f7a5a')), each(12, () => oval(dice.next() * w, h * dice.between(0.93, 1), dice.between(8, 32), dice.between(5, 15), light.on(dice.pick(['#8a8b8c', '#6f7274', '#a5a39c'])))));
  else {
    const meadow = fade([[0, light.on(winter ? '#dbe5f0' : grassOf(month), 0.15)], [1, light.on(winter ? '#f6f9fc' : grassOf(month), 0, 0.86)]]);
    parts.push(meadow.def, shape(`M0 ${n(foot)}Q${n(w * 0.4)} ${n(foot + h * 0.05)} ${w} ${n(foot - 2)}V${h}H0Z`, meadow.url));
    if (dice.chance(0.6)) parts.push(shape(`M${n(w * 0.44)} ${n(foot + h * 0.04)}Q${n(w * 0.62)} ${n(h * 0.8)} ${n(w * 0.3)} ${h}H${n(w * 0.52)}Q${n(w * 0.7)} ${n(h * 0.8)} ${n(w * 0.452)} ${n(foot + h * 0.04)}Z`, light.on(winter ? '#c9d6e4' : '#cbb48c')));
    if (!winter) parts.push(each(70, () => { const y = dice.between(foot + h * 0.06, h); return disc(dice.next() * w, y, 1 + ((y - foot) / (h - foot)) * 4.6, light.on(dice.pick(['#f6f1d8', '#f0cf4e', '#d9698a', '#b99ae0']))); }), grass(dice, w, h + 6, light, grassOf(month), h * 0.07, 60));
    if (dice.chance(0.5)) { const [x, y, size] = [w * dice.between(0.15, 0.85), foot + h * 0.07, h * 0.0011]; parts.push(moved(x, y, size, shape('M-60 0V-46H60V0Z', light.on('#7b5a41', 0.1)) + shape('M-76-40 0-92 76-40Z', light.on(winter ? '#f5f8fb' : '#57443a', 0.1)) + rect(-40, -32, 20, 18, light.dark > 0.2 ? '#ffd98a' : light.on('#3b4650')) + rect(20, -32, 20, 18, light.dark > 0.2 ? '#ffd98a' : light.on('#3b4650')) + rect(-8, -30, 16, 30, light.on('#4c372a')))); }
  }
  if (dice.chance(0.55)) { const left = dice.chance(0.5); parts.push(each(dice.whole(2, 4), (at) => pine(w * (left ? 0.02 + at * 0.09 : 0.98 - at * 0.09), h * dice.between(0.98, 1.06), h * dice.between(0.45, 0.78), light, '#2b4636', 0, winter))); }
  if (who.length) parts.push(people(view, w * dice.between(0.36, 0.64), h * 0.94, h * dice.between(0.26, 0.4), { stances: ['walk', 'stand', 'cheer'], behind: dice.chance(0.6), warm: winter }));
  return parts.join('') + falling(dice, light, w, h, time);
};

/** Trees all around, with a path, in the colours of the month. */
export const forest: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const bare = month <= 2 || month === 12;
  const white = light.sky === 'snow' || (bare && dice.chance(0.3));
  const glow = hex(mix(light.low, rgb(bare ? '#e8edf0' : month >= 10 ? '#f3d59a' : '#dcedb0'), 0.6));
  const ground = h * dice.between(0.6, 0.7);
  const back = fade([[0, light.on(mix(rgb(leafOf(dice, month)), rgb(glow), 0.25), 0.2)], [0.75, glow], [1, glow]]);
  const floor = fade([[0, light.on(white ? '#dfe7ee' : month >= 10 ? '#b8793f' : '#7d8b4a', 0.3)], [1, light.on(white ? '#f7fafc' : month >= 10 ? '#8a4f2a' : '#5b6b38')]]);
  const layer = (many: number, far: number, wide: number, foot: number): string => each(many, () => {
    const [x, thick, lean] = [dice.between(-0.02, 1.02) * w, wide * dice.between(0.6, 1.4), dice.between(-12, 12)];
    const bark = light.on(dice.pick(['#4b3b33', '#5e4b3f', '#3d352f', '#6a5b4e']), far);
    return shape(`M${n(x - thick * 0.7)} ${n(foot + thick * 0.3)}Q${n(x - thick * 0.42)} ${n(foot - 30)} ${n(x - thick * 0.38 + lean)} -10H${n(x + thick * 0.38 + lean)}Q${n(x + thick * 0.42)} ${n(foot - 30)} ${n(x + thick * 0.7)} ${n(foot + thick * 0.3)}Z`, bark) + (far < 0.3 ? line(`M${n(x + thick * 0.22)} ${n(foot - 12)}L${n(x + thick * 0.18 + lean)} 0`, light.on('#d9c7a6'), thick * 0.12, 'opacity="0.22"') : '') + (white ? line(`M${n(x - thick * 0.36)} ${n(foot - 10)}L${n(x - thick * 0.32 + lean)} 0`, light.on('#ffffff'), thick * 0.16, 'opacity="0.8"') : '');
  });
  const leaves = (many: number, far: number, low: number, size: number): string => (bare ? '' : each(many, () => oval(dice.next() * w, dice.between(-0.05, low) * h, size * dice.between(0.6, 1.7), size * dice.between(0.4, 1), light.on(leafOf(dice, month), far, dice.between(0.8, 1.2)), 'opacity="0.86"')));
  const beams = light.sky === 'clear' && !bare ? each(5, (at) => shape(`M${n(light.sun.x * w + at * 34 - 70)} -10h${n(24 + at * 5)}L${n(light.sun.x * w + (at - 2) * w * 0.17 + 80)} ${h}h${n(-90)}Z`, '#fff3c9', 'opacity="0.13"')) : '';
  const end = w * dice.between(0.38, 0.62);
  const path = dice.chance(0.75) ? shape(`M${n(end - 9)} ${n(ground)}Q${n(end + dice.between(-90, 90))} ${n(h * 0.8)} ${n(w * 0.2)} ${h}H${n(w * 0.78)}Q${n(end + 60)} ${n(h * 0.8)} ${n(end + 9)} ${n(ground)}Z`, light.on(white ? '#e9eff5' : '#c2a37c', 0.08)) : '';
  const fallen = white ? '' : each(month >= 10 && month <= 11 ? 130 : 34, () => { const y = dice.between(ground, h); const size = 2 + ((y - ground) / (h - ground)) * 7; return oval(dice.next() * w, y, size, size * 0.5, light.on(leafOf(dice, month), 0, dice.between(0.8, 1.25)), `transform="rotate(${dice.whole(-24, 24)} ${n(w / 2)} ${n(y)})"`); });
  const drift = month >= 10 && month <= 11 && !white ? each(14, () => { const [x, y] = [dice.next() * w, dice.next() * h]; return oval((x + Math.sin(time + y) * 26 + w) % w, (y + time * 60) % h, 7, 4, light.on(leafOf(dice, month))); }) : '';
  return back.def + rect(0, 0, w, h, back.url) + layer(20, 0.62, 13, ground + 4) + leaves(26, 0.5, 0.5, h * 0.07) + floor.def + rect(0, ground, w, h - ground, floor.url) + path + layer(10, 0.32, 24, ground + h * 0.05) + leaves(18, 0.2, 0.36, h * 0.09) + beams + fallen
    + (who.length ? people(view, end + dice.between(-30, 30), h * dice.between(0.84, 0.93), h * dice.between(0.3, 0.44), { stances: ['walk', 'run', 'stand'], behind: dice.chance(0.5), warm: bare }) : '')
    + layer(dice.whole(2, 4), 0, 54, h * 0.94) + leaves(12, 0, 0.16, h * 0.12) + drift + falling(dice, light, w, h, time);
};

/** Flat land under a big sky: water, a mill, cows or sheep. */
export const polder: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const horizon = h * dice.between(0.5, 0.68);
  const green = light.sky === 'snow' ? '#e9eff6' : grassOf(month);
  const field = fade([[0, light.on(green, 0.4)], [0.5, light.on(green, 0.05)], [1, light.on(green, 0, 0.82)]]);
  const parts = [skyOf(dice, light, w, horizon, time), field.def, rect(0, horizon, w, h - horizon, field.url)];
  parts.push(each(18, () => { const x = dice.next() * w; return disc(x, horizon + 1, dice.between(5, 15), light.on(month >= 4 && month <= 11 ? leafOf(dice, month) : '#6b665e', 0.6)); }));
  if (month === 4 || month === 5) {
    const point: Point = [w * dice.between(0.3, 0.7), horizon];
    const colours = ['#d8353a', '#f2b632', '#e8729a', '#f6efe2', '#7b4a9c', '#ef7a35'];
    parts.push(each(13, (at) => { const a = (at / 13) * w * 2.6 - w * 0.8; const b = a + (w * 2.6) / 13 * 0.72; const colour = colours[(at + dice.whole(0, 1)) % colours.length]; const body = poly([[point[0] - 2 + at, point[1] + 2], [point[0] + 2 + at, point[1] + 2], [b, h], [a, h]]); const lit = fade([[0, light.on(colour, 0.45)], [0.4, light.on(colour, 0.05)], [1, light.on(colour)]]); return lit.def + shape(body, lit.url) + inside(body, each(18, () => { const deep = dice.next() ** 0.6; const y = point[1] + (h - point[1]) * deep; return oval(point[0] + ((a + b) / 2 - point[0]) * deep + dice.between(-0.4, 0.4) * (b - a) * deep, y, 9 * deep, 12 * deep, light.on(colour, 0, 1.18)); })); }));
  } else if (dice.chance(0.6)) {
    const x = w * dice.between(0.25, 0.75);
    const ditch = `M${n(x - 3)} ${n(horizon + 2)}L${n(x + 3)} ${n(horizon + 2)}L${n(x + w * 0.22)} ${h}H${n(x - w * 0.16)}Z`;
    parts.push(shape(ditch, hex(light.middle)), inside(ditch, each(8, () => line(`M${n(x - 120)} ${n(dice.between(horizon, h))}h260`, '#ffffff', 2, 'opacity="0.25"'))), line(`M${n(x - 3)} ${n(horizon + 2)}L${n(x - w * 0.16)} ${h}M${n(x + 3)} ${n(horizon + 2)}L${n(x + w * 0.22)} ${h}`, light.on('#5f7a38'), 7));
  }
  if (dice.chance(0.6)) parts.push(windmill(w * dice.between(0.1, 0.9), horizon + 6, h * dice.between(0.16, 0.34), light, 0.25, dice.between(0, 90) + time * 40));
  const kind = dice.whole(0, 2);
  if (kind < 2 && month !== 4) parts.push(each(dice.whole(3, 7), () => { const deep = dice.between(0.08, 0.8); const size = h * (0.03 + deep * 0.24) / 100; const x = dice.between(0.04, 0.96) * w; const y = horizon + (h - horizon) * deep; return kind ? sheep(x, y, size, light.on('#f3efe4', 0.2 - deep * 0.2), light.on('#3b3532')) : cow(x, y, size, light.on('#f7f3ea', 0.2 - deep * 0.2), light.on(dice.pick(['#2a2727', '#7a4630']), 0.2 - deep * 0.2), dice.chance(0.5)); }));
  parts.push(grass(dice, w, h + 5, light, green, h * 0.06, 70));
  if (who.length) parts.push(people(view, w * 0.5, h * 0.95, h * 0.4));
  return parts.join('') + falling(dice, light, w, h, time);
};
const cow = (x: number, y: number, size: number, white: string, dark: string, flip: boolean): string => moved(x, y, size, `<g${flip ? ' transform="scale(-1 1)"' : ''}>${oval(0, 1, 62, 5, '#000', 'opacity="0.2"')}${rect(-42, -34, 9, 34, white)}${rect(-26, -34, 9, 34, dark)}${rect(22, -34, 9, 34, white)}${rect(36, -34, 9, 34, white)}${shape('M-52-72Q-54-78-44-80L34-84Q50-84 50-66L48-38Q20-26-34-30-52-32-52-56Z', white)}${shape('M-34-80Q-6-86 0-72-2-50-26-50-44-58-34-80ZM18-82Q44-86 48-68 40-46 24-54 12-66 18-82Z', dark)}${shape('M42-88Q54-96 66-90L78-68Q78-56 66-56 52-58 48-70Z', dark)}${shape('M64-72 78-68Q78-56 66-56Z', white)}${line('M-52-72Q-60-50-57-30', dark, 3)}</g>`);
const sheep = (x: number, y: number, size: number, wool: string, dark: string): string => moved(x, y, size, `${oval(0, 1, 44, 5, '#000', 'opacity="0.2"')}${each(4, (at) => rect(-24 + at * 14, -20, 5, 20, dark))}${each(9, (at) => disc(-28 + (at % 5) * 13, -34 - (at > 4 ? 15 : 0), 14, wool))}${oval(36, -40, 10, 14, dark)}${disc(34, -53, 9, wool)}`);

/** A white hill with pines, and people who slide down it. */
export const snow: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const horizon = h * dice.between(0.34, 0.48);
  const back = hills(dice, w, horizon + 40, horizon, h * 0.24, 0.24, 6);
  const slope = dice.between(-0.2, 0.2);
  const top = (x: number): number => horizon + h * 0.06 + slope * h * (x / w - 0.5) + Math.sin((x / w) * 4) * 10;
  const hill = fade([[0, light.on('#e3ecf6', 0.12)], [1, light.on('#fbfdff')]]);
  const cold = light.on('#a9c0da');
  const parts = [skyOf(dice, light, w, horizon + 30, time), shape(back.d, light.on('#8b9cb3', 0.5)), caps(back.points, light.on('#ffffff', 0.2), h * 0.12), each(20, (at) => { const x = (at / 19) * w; return pine(x + dice.between(-12, 12), top(x) + 10, h * dice.between(0.1, 0.2), light, '#3a5648', 0.22, true); }), hill.def, shape(`M0 ${n(top(0))}Q${n(w * 0.3)} ${n(top(w * 0.3) - 8)} ${n(w * 0.55)} ${n(top(w * 0.55) + 6)}T${w} ${n(top(w))}V${h}H0Z`, hill.url)];
  parts.push(each(6, () => { const y = dice.between(horizon + h * 0.16, h); return line(`M${n(dice.between(-0.2, 0.5) * w)} ${n(y)}q${n(w * 0.25)} ${n(dice.between(-26, 26))} ${n(w * 0.55)} ${n(slope * 70)}`, cold, dice.between(2, 7), 'opacity="0.35"'); }));
  if (dice.chance(0.45)) {
    const [x, y, size] = [w * dice.between(0.22, 0.78), h * 0.9, h * dice.between(0.0021, 0.0034)];
    const [white, shade] = [light.on('#ffffff'), light.on('#c3d2e4')];
    const ball = (cy: number, r: number): string => disc(0, cy, r, shade) + disc(light.sun.x > 0.5 ? r * 0.08 : -r * 0.08, cy - r * 0.05, r * 0.93, white);
    parts.push(oval(x + 26 * size, y, 74 * size, 12 * size, cold, 'opacity="0.6"'), moved(x, y, size, line('M-26-92-66-112M-54-106-60-120M26-92 66-116', light.on('#5b4637'), 4.5) + ball(-38, 44) + ball(-98, 32) + ball(-145, 23) + shape('M-21-128Q0-116 21-128L23-120Q0-106-23-120ZM10-120 24-116 21-82 9-84Z', light.on('#c8453f')) + disc(-8, -149, 2.8, '#222') + disc(8, -149, 2.8, '#222') + shape('M0-144 20-139 0-137Z', light.on('#ea8a35')) + line('M-8-134Q0-129 8-134', '#333', 2) + each(3, (at) => disc(0, -110 + at * 17, 2.8, '#2a2a2a')) + (dice.chance(0.6) ? rect(-22, -168, 44, 5, '#24242b') + rect(-14, -196, 28, 30, '#24242b') : '')));
  } else parts.push(passers(view, dice.whole(2, 7), () => { const deep = dice.between(0.1, 0.6); return { x: dice.next() * w, y: horizon + h * 0.12 + deep * h * 0.4, tall: h * (0.05 + deep * 0.12), far: 0.2 }; }));
  if (who.length) parts.push(people(view, w * dice.between(0.34, 0.66), h * 0.94, h * dice.between(0.38, 0.52), { warm: true }));
  if (dice.chance(0.4)) { const left = dice.chance(0.5); parts.push(pine(left ? w * 0.04 : w * 0.96, h * 1.06, h * 0.86, light, '#2c4638', 0, true)); }
  return parts.join('') + falling(dice, light, w, h, time);
};

/** A garden or a park: a lawn, trees with blossom or fruit, a table. */
export const garden: Scene = (view) => {
  const { w, h, dice, light, month, time, who } = view;
  const horizon = h * dice.between(0.42, 0.52);
  const white = light.sky === 'snow';
  const green = white ? '#e9eff6' : grassOf(month);
  const lawn = fade([[0, light.on(green, 0.2)], [1, light.on(green, 0, 0.9)]]);
  const parts = [skyOf(dice, light, w, horizon + 20, time), each(16, (at) => disc((at / 15) * w, horizon + 4, h * dice.between(0.05, 0.12), light.on(leafOf(dice, month), 0.35, 0.85))), lawn.def, shape(`M0 ${n(horizon + 14)}Q${n(w * 0.5)} ${n(horizon - 6)} ${w} ${n(horizon + 18)}V${h}H0Z`, lawn.url)];
  if (dice.chance(0.5)) parts.push(each(14, (at) => rect((at / 14) * w + 2, horizon - h * 0.05, w / 14 - 5, h * 0.12, light.on('#c9b79a', 0.12), 'rx="3"')));
  parts.push(tree(dice, w * dice.between(0.08, 0.3), h * 0.72, h * dice.between(0.55, 0.74), light, month), tree(dice, w * dice.between(0.72, 0.95), h * 0.66, h * dice.between(0.4, 0.6), light, month, 0.1));
  if (month === 4) parts.push(each(60, () => disc(dice.next() * w, dice.between(0.05, 0.42) * h, dice.between(3, 8), light.on(dice.pick(['#f9d5df', '#fff1f3', '#f3b6c8'])), 'opacity="0.9"')));
  if (month >= 5 && month <= 9 && dice.chance(0.55)) { const [x, y, s] = [w * dice.between(0.4, 0.62), h * 0.76, h * 0.0021]; parts.push(moved(x, y, s, oval(0, 2, 90, 9, '#000', 'opacity="0.2"') + line('M-58 0-50-56M58 0 50-56', light.on('#8a6a4a'), 6) + shape('M-80-60H80L88-40H-88Z', light.on('#f4efe4')) + each(5, (at) => rect(-70 + at * 34, -60, 9, 20, light.on('#d9605a'), 'opacity="0.55"')) + disc(-30, -66, 9, light.on('#e8a23c')) + rect(8, -86, 11, 26, light.on('#6fae9f'), 'rx="3"') + oval(44, -63, 17, 6, light.on('#fbfaf6')) + disc(44, -70, 7, light.on('#cc3b45')))); }
  else if (dice.chance(0.4)) { const x = w * dice.between(0.4, 0.6); parts.push(line(`M${n(x - 70)} ${n(h * 0.78)}L${n(x)} ${n(h * 0.42)}L${n(x + 60)} ${n(h * 0.8)}M${n(x)} ${n(h * 0.42)}L${n(x + 150)} ${n(h * 0.4)}L${n(x + 95)} ${n(h * 0.76)}M${n(x + 150)} ${n(h * 0.4)}L${n(x + 215)} ${n(h * 0.74)}`, light.on('#c8453f'), 8), line(`M${n(x + 48)} ${n(h * 0.415)}L${n(x + 50 + Math.sin(time * 2.4) * 34)} ${n(h * 0.66)}M${n(x + 96)} ${n(h * 0.41)}L${n(x + 98 + Math.sin(time * 2.4) * 34)} ${n(h * 0.66)}`, light.on('#6a6d70'), 2.4), rect(x + 44 + Math.sin(time * 2.4) * 34, h * 0.655, 62, 8, light.on('#2f6f9f'), 'rx="3"')); }
  if (!white) parts.push(each(40, () => { const y = dice.between(h * 0.7, h); return disc(dice.next() * w, y, dice.between(2, 5), light.on(dice.pick(['#ffffff', '#f3cf4a', '#e07a9a'])), 'opacity="0.9"'); }), grass(dice, w, h + 6, light, green, h * 0.06, 46));
  if (who.length) parts.push(people(view, w * 0.5, h * 0.95, h * dice.between(0.42, 0.56)));
  return parts.join('') + falling(dice, light, w, h, time);
};
