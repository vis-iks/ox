import { disc, each, fade, group, hex, hills, inside, line, mix, moved, n, oval, poly, rect, rgb, shape, type Point } from './draw';
import { gulls, sail } from './draw-things';
import { skyOf } from './light';
import { type Scene, type View, people, passers } from './view';

/** Water from the horizon to `bottom`: the sky in it, the sun on it, and lines that get longer towards you. */
export function water(view: View, horizon: number, bottom: number, colour = '#2f7387'): string {
  const { w, dice, light, time } = view;
  const tone = (share: number, far: number): string => light.on(mix(rgb(colour), light.middle, share), far);
  const deep = fade([[0, tone(0.55, 0.55)], [0.35, tone(0.3, 0.15)], [1, tone(0.12, 0)]]);
  const open = light.sky === 'clear' || light.sky === 'fair';
  const pale = hex(mix(light.low, [255, 255, 255], 0.35));
  const waves = each(34, () => {
    const at = dice.next() ** 1.8;
    const y = horizon + (bottom - horizon) * at;
    const long = w * (0.02 + at * 0.13) * dice.between(0.6, 1.4);
    const x = dice.between(-0.1, 1.05) * w + Math.sin(time * 0.9 + y) * 7;
    return line(`M${n(x)} ${n(y)}q${n(long / 2)} ${n(-1 - at * 4)} ${n(long)} 0`, dice.chance(0.5) ? pale : tone(0, 0), 1 + at * 2.4, `opacity="${n(0.2 + at * 0.3)}"`);
  });
  const path = open ? each(26, () => {
    const at = dice.next();
    const wide = w * (0.01 + at * 0.055) * (1 + light.gold);
    return rect(light.sun.x * w + dice.between(-1, 1) * wide * 1.4 + Math.sin(time * 2 + at * 40) * 6 - wide / 2, horizon + at * (bottom - horizon), wide, 1.4 + at * 3, hex(light.sun.colour), `rx="2" opacity="${n(0.35 + light.gold * 0.4)}"`);
  }) : '';
  return deep.def + rect(0, horizon, w, bottom - horizon + 1, deep.url) + waves + path;
}

/** Tufts of the long grass that grows on dunes. */
function marram(view: View, x: number, y: number, size: number): string {
  const { dice, light } = view;
  return line(each(13, () => { const lean = dice.between(-0.7, 0.8); return `M${n(x + lean * size * 0.25)} ${n(y)}q${n(lean * size * 0.3)} ${n(-size * 0.7)} ${n(lean * size)} ${n(-size * dice.between(0.7, 1.05))}`; }), light.on(dice.pick(['#8f9a5c', '#a5a868', '#7b8b55'])), size * 0.045);
}

/** A wide beach: sea, foam, wet sand, and one or two things that were there that day. */
export const beach: Scene = (view) => {
  const { w, h, dice, light, time, month, who } = view;
  const horizon = h * dice.between(0.28, 0.5);
  const shore = horizon + (h - horizon) * dice.between(0.22, 0.42);
  const slope = dice.between(-0.16, 0.16) * (h - shore);
  const edge = (at: number, lift: number): string => {
    const y = (x: number): number => shore + slope * (x - 0.5) + lift + Math.sin(x * 7 + at) * 5 + Math.sin(time * 1.1 + at) * 7;
    return `M0 ${n(y(0))}${each(8, (step) => `Q${n(((step + 0.5) / 8) * w)} ${n(y((step + 0.5) / 8) + (step % 2 ? 9 : -5))} ${n(((step + 1) / 8) * w)} ${n(y((step + 1) / 8))}`)}`;
  };
  const sand = fade([[0, light.on('#c9b087', 0.12)], [0.3, light.on('#e3cd9f')], [1, light.on('#d4b581')]]);
  const wet = fade([[0, hex(light.middle), 0.5], [1, hex(light.low), 0]]);
  const foam = light.on('#ffffff', 0.05, 1.05);
  const parts = [
    skyOf(dice, light, w, horizon, time), water(view, horizon, shore + Math.abs(slope) + 14),
    sand.def, shape(`${edge(0, 6)}L${w} ${h}L0 ${h}Z`, sand.url), wet.def, shape(`${edge(0, 6)}L${w} ${n(shore + (h - shore) * 0.34)}L0 ${n(shore + (h - shore) * 0.34)}Z`, wet.url),
    line(edge(0, 4), foam, 6, 'opacity="0.9"'), line(edge(2, -12), foam, 3.4, 'opacity="0.75"'), line(edge(4, -26), foam, 2.4, 'opacity="0.55"'),
    each(46, () => { const y = dice.between(shore + (h - shore) * 0.3, h); return oval(dice.next() * w, y, dice.between(2, 15) * (y / h), 2, light.on(dice.pick(['#b99a69', '#f0ddb6'])), 'opacity="0.4"'); }),
  ];
  const kind = dice.whole(0, 5);
  if (kind === 0) {
    const from = dice.chance(0.5) ? 0.08 : 0.92;
    parts.push(each(13, (at) => { const deep = 1 - at / 13; const x = w * (from + (0.5 - from) * (1 - deep) * 0.8); const y = horizon + (h * 0.8 - horizon) * deep ** 1.4 + 8; const size = 8 + deep * 26; return oval(x, y + 2, size * 0.7, 3, '#000', 'opacity="0.18"') + rect(x - size * 0.22, y - size * 3, size * 0.44, size * 3, light.on('#4f4038', (1 - deep) * 0.6), `rx="${n(size * 0.1)}"`) + rect(x - size * 0.22, y - size * 0.7, size * 0.44, size * 0.7, light.on('#3e4b36', (1 - deep) * 0.6)); }));
  } else if (kind === 1 && month >= 5 && month <= 9) {
    parts.push(each(dice.whole(2, 4), (at) => {
      const [x, y, size] = [w * (0.12 + at * 0.28) + dice.between(-20, 40), h * dice.between(0.76, 0.9), h * dice.between(0.15, 0.22)];
      const colour = dice.pick(['#d6453d', '#e7a73a', '#2f7f9f', '#e6e0d2', '#4e9a74']);
      return oval(x + size * 0.12, y, size * 0.75, size * 0.09, '#000', 'opacity="0.16"') + line(`M${n(x)} ${n(y)}L${n(x + size * 0.12)} ${n(y - size * 1.05)}`, light.on('#f2ece0'), size * 0.035)
        + moved(x + size * 0.12, y - size * 1.02, size, `${shape('M-.62.2Q-.5-.32 0-.34 .5-.32 .62.2 .4.1 .21.2 0 .1-.21.2-.42.1-.62.2Z', light.on(colour))}${shape('M-.21.2Q-.2-.28 0-.34 .2-.28 .21.2 0 .1-.21.2Z', light.on('#f8f2e6'))}`, 7) + rect(x - size * 0.6, y - 5, size * 0.9, 9, light.on(dice.pick(['#dd6f5a', '#5a9fb8', '#f1e4c4'])), 'rx="3"');
    }));
  } else if (kind === 2) {
    const side = dice.chance(0.5);
    parts.push(`<g${side ? '' : ` transform="translate(${w} 0) scale(-1 1)"`}>${shape(`M0 ${n(h * 0.42)}Q${n(w * 0.22)} ${n(h * 0.44)} ${n(w * 0.36)} ${n(h * 0.72)}T${n(w * 0.72)} ${h}L0 ${h}Z`, light.on('#dcc493'))}${shape(`M0 ${n(h * 0.55)}Q${n(w * 0.16)} ${n(h * 0.6)} ${n(w * 0.26)} ${n(h * 0.8)}T${n(w * 0.5)} ${h}L0 ${h}Z`, light.on('#c9ad79'))}${each(16, () => marram(view, dice.between(0, 0.34) * w, h * dice.between(0.6, 1.02), h * dice.between(0.07, 0.15)))}</g>`);
  } else if (kind === 3) {
    parts.push(each(dice.whole(1, 3), () => sail(dice.between(0.1, 0.9) * w, horizon + dice.between(4, 22), h * dice.between(0.07, 0.17), light, 0.3)));
  } else if (kind === 4) {
    const [x, y] = [w * dice.between(0.2, 0.8), h * dice.between(0.1, 0.22)];
    parts.push(line(`M${n(x)} ${n(y)}Q${n(x + 60)} ${n(h * 0.5)} ${n(w * 0.5)} ${n(h * 0.68)}`, light.on('#ffffff'), 1.2, 'opacity="0.6"'), moved(x, y, h * 0.0016, shape('M0-46 34 0 0 62-34 0Z', light.on('#e2553f')) + shape('M0-46V62L-34 0Z', light.on('#f0b13c')) + line('M0 62q-16 24 2 44t-6 44', light.on('#e2553f'), 4), 24));
  } else parts.push(each(9, () => oval(dice.between(0.05, 0.95) * w, dice.between(0.8, 0.98) * h, dice.between(5, 12), dice.between(3, 6), light.on(dice.pick(['#f6e9dc', '#cf9f86', '#8d7a6e'])))));
  if (open(view)) parts.push(gulls(dice, w, horizon, dice.whole(0, 4), light));
  parts.push(passers(view, dice.whole(0, 5), () => { const deep = dice.between(0.02, 0.3); return { x: dice.next() * w, y: shore + (h - shore) * deep + 14, tall: h * (0.06 + deep * 0.18), far: 0.25 }; }));
  if (who.length) parts.push(people(view, w * dice.between(0.36, 0.64), h * dice.between(0.86, 0.95), h * dice.between(0.38, 0.5), { behind: dice.chance(0.35) }));
  return parts.join('');
};
const open = ({ light }: View): boolean => light.sky === 'clear' || light.sky === 'fair';

/** Rocks and arches in a green sea, as in the south of Portugal. */
export const cliffs: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const horizon = h * dice.between(0.34, 0.46);
  const rock = (x: number, top: number, wide: number, foot: number, far: number, arch: boolean): string => {
    const many = 7;
    const up: Point[] = Array.from({ length: many + 1 }, (_, at) => [x + (at / many) * wide, top + dice.between(0, 0.09) * h + Math.abs(at / many - 0.5) * h * 0.05]);
    const body = `M${n(x - wide * 0.03)} ${n(foot)}${up.map(([px, py]) => `L${n(px)} ${n(py)}`).join('')}L${n(x + wide * 1.04)} ${n(foot)}${arch ? `H${n(x + wide * 0.72)}Q${n(x + wide * 0.7)} ${n(foot - (foot - top) * 0.62)} ${n(x + wide * 0.5)} ${n(foot - (foot - top) * 0.6)}T${n(x + wide * 0.32)} ${n(foot)}` : ''}Z`;
    return shape(body, light.on('#c98d55', far)) + inside(body, each(6, (at) => line(`M${n(x - 20)} ${n(top + (foot - top) * (0.24 + at * 0.13))}q${n(wide * 0.3)} ${n(dice.between(-12, 12))} ${n(wide * 0.6)} 3t${n(wide * 0.6)} 4`, light.on(at % 2 ? '#a96c40' : '#e2b27c', far), dice.between(3, 9), 'opacity="0.6"')) + rect(light.sun.x > 0.5 ? x - 10 : x + wide * 0.66, top - 20, wide * 0.4, h, light.on('#8a5636', far), 'opacity="0.35"')) + shape(`M${up.map(([px, py]) => `${n(px)} ${n(py)}`).join('L')}L${n(x + wide)} ${n(top + h * 0.075)}Q${n(x + wide / 2)} ${n(top + h * 0.03)} ${n(x)} ${n(top + h * 0.085)}Z`, light.on('#8d9a55', far), 'opacity="0.85"');
  };
  const side = dice.chance(0.5);
  const scene = skyOf(dice, light, w, horizon, time) + water(view, horizon, h, '#2f9aa0')
    + rock(w * dice.between(0.5, 0.62), horizon - h * 0.12, w * 0.2, horizon + h * 0.05, 0.42, true) + rock(w * dice.between(0.3, 0.4), horizon - h * 0.2, w * 0.13, horizon + h * 0.13, 0.22, dice.chance(0.4))
    + rock(-w * 0.06, h * dice.between(0.08, 0.2), w * dice.between(0.28, 0.38), h * 0.78, 0, false)
    + shape(`M0 ${n(h * 0.76)}Q${n(w * 0.3)} ${n(h * 0.74)} ${n(w * 0.46)} ${n(h * 0.88)}T${n(w * 0.8)} ${h}H0Z`, light.on('#ecd3a0')) + line(`M${n(w * 0.02)} ${n(h * 0.755)}Q${n(w * 0.31)} ${n(h * 0.735)} ${n(w * 0.475)} ${n(h * 0.88)}T${n(w * 0.82)} ${h}`, light.on('#ffffff'), 5, 'opacity="0.8"');
  return (side ? scene : `<g transform="translate(${w} 0) scale(-1 1)">${scene}</g>`) + (who.length ? people(view, w * (side ? 0.24 : 0.76), h * 0.95, h * 0.26) : passers(view, dice.whole(0, 3), () => ({ x: w * (side ? dice.between(0.05, 0.3) : dice.between(0.7, 0.95)), y: h * dice.between(0.86, 0.96), tall: h * 0.13 })));
};

/** A boat on open water, or the view from its deck. */
export const sailing: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const deck = who.length > 0 || dice.chance(0.35);
  const horizon = h * dice.between(0.4, 0.55);
  const far = hills(dice, w, horizon + 2, horizon, h * 0.05, 0, 5);
  const lean = Math.sin(time * 1.3) * 2;
  const base = skyOf(dice, light, w, horizon, time) + shape(far.d, light.on('#4c6a58', 0.75)) + water(view, horizon, h, '#2d6c84');
  if (!deck) return base + group(sail(w * dice.between(0.35, 0.65), h * 0.72, h * dice.between(0.42, 0.6), light, 0, dice.pick(['#7a3b34', '#f0ead9', '#27435c'])), `transform="rotate(${n(lean + dice.between(-6, 6))} ${n(w / 2)} ${n(h * 0.7)})"`) + each(dice.whole(1, 3), () => sail(dice.next() * w, horizon + dice.between(4, 24), h * dice.between(0.05, 0.1), light, 0.45));
  const bow: Point = [w * dice.between(0.44, 0.56), horizon + h * 0.12];
  return base + group(shape(`M0 ${h}L0 ${n(h * 0.9)}Q${n(w * 0.2)} ${n(h * 0.68)} ${n(bow[0])} ${n(bow[1])}Q${n(w * 0.8)} ${n(h * 0.68)} ${w} ${n(h * 0.9)}V${h}Z`, light.on('#c79a63')) + each(9, (at) => line(`M${n(bow[0])} ${n(bow[1] + 6)}L${n((at / 8) * w * 1.6 - w * 0.3)} ${h}`, light.on('#8d673e'), 1.6, 'opacity="0.6"')) + line(`M0 ${n(h * 0.9)}Q${n(w * 0.2)} ${n(h * 0.68)} ${n(bow[0])} ${n(bow[1])}Q${n(w * 0.8)} ${n(h * 0.68)} ${w} ${n(h * 0.9)}`, light.on('#f6f1e6'), 9) + shape(poly([[bow[0], bow[1] + 20], [bow[0] + 6, -20], [w * 1.05, h * 0.5]]), light.on('#fbf7ee'), 'opacity="0.96"') + line(`M${n(bow[0])} ${n(bow[1] + 14)}L${n(bow[0] + 6)} -10`, light.on('#6d6e72'), 3), `transform="rotate(${n(lean)} ${n(w / 2)} ${h})"`) + (who.length ? people(view, w * 0.32, h * 0.98, h * 0.5, { stances: ['sit', 'stand', 'wave'] }) : '');
};

/** Blue water from above, a rubber ring, and somebody in it on a good day. */
export const pool: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const edge = h * dice.between(0.1, 0.28);
  const net = (more: number): string => line(each(16, (row) => { const y = edge + (row / 15) * (h - edge) * 1.05; return `M-10 ${n(y)}${each(9, (at) => `q${n(w / 18)} ${n(Math.sin(row * 2 + at * 1.7 + time * 1.6 + more) * 24)} ${n(w / 9)} 0`)}`; }), light.on('#d8fbff'), 2.6, 'opacity="0.42"');
  const [x, y, r] = [w * dice.between(0.3, 0.7), h * dice.between(0.45, 0.72), Math.min(w, h) * dice.between(0.16, 0.24)];
  const ring = dice.pick([['#f4a7b9', '#fff4ec'], ['#f3c33c', '#fff7dd'], ['#ef6d4e', '#ffffff']]);
  const blue = fade([[0, light.on('#3aa7bd')], [1, light.on('#5fd0d9')]]);
  const float = disc(x + 12, y + 16, r, '#0b5668', 'opacity="0.28"') + disc(x, y, r * 0.76, 'none', `stroke="${light.on(ring[0])}" stroke-width="${n(r * 0.48)}"`) + each(4, (at) => `<path d="M${n(x + Math.cos(at * 1.57 + 0.4) * r * 0.76)} ${n(y + Math.sin(at * 1.57 + 0.4) * r * 0.76)}A${n(r * 0.76)} ${n(r * 0.76)} 0 0 1 ${n(x + Math.cos(at * 1.57 + 1) * r * 0.76)} ${n(y + Math.sin(at * 1.57 + 1) * r * 0.76)}" fill="none" stroke="${light.on(ring[1])}" stroke-width="${n(r * 0.48)}"/>`) + `<path d="M${n(x - r * 0.72)} ${n(y - r * 0.3)}A${n(r * 0.8)} ${n(r * 0.8)} 0 0 1 ${n(x - r * 0.1)} ${n(y - r * 0.8)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`;
  const tiles = rect(0, 0, w, edge, light.on('#e7dccb')) + each(12, (at) => rect((at / 12) * w, 0, 2, edge, light.on('#c9bba5'))) + rect(0, edge - 9, w, 12, light.on('#f8f3ea')) + rect(0, edge + 3, w, 10, '#0b5668', 'opacity="0.25"');
  return blue.def + rect(0, 0, w, h, blue.url) + net(0) + net(2) + tiles + float + (who.length ? people(view, w * 0.5, h * 1.22, h * 0.72, { stances: ['cheer', 'wave'], gap: 0.4 }) + each(who.length * 2, (at) => oval(w * 0.5 + (Math.floor(at / 2) - (who.length - 1) / 2) * h * 0.29, h * 0.985, h * (0.1 + (at % 2) * 0.05), h * 0.018, 'none', 'stroke="#ffffff" stroke-width="3" opacity="0.5"')) : '');
};
