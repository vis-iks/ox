import { disc, each, hex, line, mix, moved, n, oval, poly, rect, rgb, shape } from './draw';
import { bike, car, deeper, tree } from './draw-things';
import { skyOf } from './light';
import type { Scene } from './view';

/** Clouds from above, through the window of a plane. */
export const wing: Scene = ({ w, h, dice, light, time }) => {
  const horizon = h * dice.between(0.4, 0.54);
  const puffs = each(46, (at) => { const deep = (at / 46) ** 1.4; const y = horizon + 6 + deep * (h - horizon); const size = w * (0.03 + deep * 0.13); const x = ((dice.next() * 1.3 - 0.15) * w + time * (4 + deep * 30)) % (w * 1.2); return oval(x, y + size * 0.16, size * 1.2, size * 0.34, light.on('#8fa6c4', 0.5 - deep * 0.4)) + oval(x, y, size, size * 0.34, light.on('#ffffff', 0.35 - deep * 0.35)) + oval(x - size * 0.4, y - size * 0.12, size * 0.5, size * 0.24, light.on('#ffffff', 0.2 - deep * 0.2)); });
  const right = dice.chance(0.5);
  const paint = dice.pick(['#c8453f', '#2f5f8f', '#2f6f5f', '#e0a83a']);
  const metal = shape(`M${n(w * 1.02)} ${n(h * 0.98)}L${n(w * 0.98)} ${n(h * 0.74)}L${n(w * 0.27)} ${n(horizon + h * 0.05)}L${n(w * 0.2)} ${n(horizon + h * 0.055)}Z`, light.on('#d5dbe2')) + shape(`M${n(w * 1.02)} ${n(h * 0.98)}L${n(w * 0.99)} ${n(h * 0.86)}L${n(w * 0.24)} ${n(horizon + h * 0.056)}L${n(w * 0.2)} ${n(horizon + h * 0.055)}Z`, light.on('#a9b4c0')) + shape(`M${n(w * 0.27)} ${n(horizon + h * 0.05)}L${n(w * 0.2)} ${n(horizon + h * 0.055)}L${n(w * 0.175)} ${n(horizon - h * 0.07)}L${n(w * 0.2)} ${n(horizon - h * 0.07)}Z`, light.on(paint)) + line(`M${n(w * 0.4)} ${n(horizon + h * 0.115)}L${n(w)} ${n(h * 0.82)}`, light.on('#8a96a4'), 2.4);
  const frame = `<path d="M-20-20H${w + 20}V${h + 20}H-20ZM${n(w * 0.1)} ${n(h * 0.24)}V${n(h * 0.76)}Q${n(w * 0.1)} ${n(h * 0.95)} ${n(w * 0.32)} ${n(h * 0.95)}H${n(w * 0.68)}Q${n(w * 0.9)} ${n(h * 0.95)} ${n(w * 0.9)} ${n(h * 0.76)}V${n(h * 0.24)}Q${n(w * 0.9)} ${n(h * 0.05)} ${n(w * 0.68)} ${n(h * 0.05)}H${n(w * 0.32)}Q${n(w * 0.1)} ${n(h * 0.05)} ${n(w * 0.1)} ${n(h * 0.24)}Z" fill="${hex(mix(rgb('#dcdedf'), rgb('#3a3f4c'), 0.25 + light.dark * 0.6))}" fill-rule="evenodd"/><path d="M${n(w * 0.1)} ${n(h * 0.24)}V${n(h * 0.76)}Q${n(w * 0.1)} ${n(h * 0.95)} ${n(w * 0.32)} ${n(h * 0.95)}H${n(w * 0.68)}Q${n(w * 0.9)} ${n(h * 0.95)} ${n(w * 0.9)} ${n(h * 0.76)}V${n(h * 0.24)}Q${n(w * 0.9)} ${n(h * 0.05)} ${n(w * 0.68)} ${n(h * 0.05)}H${n(w * 0.32)}Q${n(w * 0.1)} ${n(h * 0.05)} ${n(w * 0.1)} ${n(h * 0.24)}Z" fill="none" stroke="#5c6470" stroke-width="13" opacity="0.5"/>`;
  const drawing = skyOf(dice, light, w, horizon + 8, 0) + rect(0, horizon + 6, w, h, light.on('#b9cbe0', 0.3)) + puffs + metal;
  return (right ? drawing : `<g transform="translate(${w} 0) scale(-1 1)">${drawing}</g>`) + (dice.chance(0.65) ? frame : '');
};

/** A road through the windscreen. */
export const road: Scene = (view) => {
  const { w, h, dice, light, month, time } = view;
  const [x, y] = [w * dice.between(0.42, 0.58), h * dice.between(0.4, 0.48)];
  const land = light.sky === 'snow' ? '#e6edf4' : dice.pick(['#8d9d5a', '#c2ab74', '#6f8f56']);
  const far = `M0 ${n(y)}Q${n(w * 0.3)} ${n(y - h * dice.between(0.05, 0.2))} ${n(w * 0.55)} ${n(y - 6)}T${w} ${n(y - h * 0.06)}V${n(y + 10)}H0Z`;
  const dash = each(8, (at) => { const from = ((at / 8 + time * 0.5) % 1) ** 2.4; const to = Math.min(1, from + 0.02 + from * 0.16); const [a, b] = [y + (h - y) * from, y + (h - y) * to]; return shape(poly([[x - 1 - from * 7, a], [x + 1 + from * 7, a], [x + 1 + to * 7, b], [x - 1 - to * 7, b]]), light.on('#f6f2e6')); });
  const trees = [0.1, 0.17, 0.28, 0.46, 0.8].map((deep, at) => tree(dice, x + (at % 2 ? 1 : -1) * deep * w * 1.05, y + (h * 0.98 - y) * deep, h * deep * 1.15, light, month, 0.5 - deep * 0.5)).join('');
  const seat = shape(`M0 ${h}V${n(h * 0.86)}Q${n(w * 0.5)} ${n(h * 0.76)} ${w} ${n(h * 0.86)}V${h}Z`, '#191b20') + shape(`M0 0H${w}V${n(h * 0.05)}Q${n(w * 0.5)} ${n(h * 0.03)} 0 ${n(h * 0.06)}Z`, '#15171b') + shape(`M0 0H${n(w * 0.05)}L${n(w * 0.012)} ${n(h * 0.9)}H0ZM${w} 0H${n(w * 0.95)}L${n(w * 0.988)} ${n(h * 0.9)}H${w}Z`, '#15171b') + rect(w * 0.42, h * 0.035, w * 0.18, h * 0.075, '#0f1013', 'rx="12"') + rect(w * 0.428, h * 0.045, w * 0.164, h * 0.055, hex(mix(light.middle, rgb('#5b6b78'), 0.5)), 'rx="9"');
  const drops = light.sky === 'rain' ? each(60, () => { const [px, py, r] = [dice.next() * w, dice.between(0.08, 0.8) * h, dice.between(2, 6)]; return oval(px, py, r, r * 1.25, '#ffffff', 'opacity="0.34"'); }) : '';
  return skyOf(dice, light, w, y + 6, time) + shape(far, light.on('#6b7f86', 0.6)) + rect(0, y + 4, w, h - y, light.on(land, 0.08)) + shape(poly([[x - 5, y + 4], [x + 5, y + 4], [w * 1.1, h], [-w * 0.1, h]]), light.on('#6a6c70')) + line(`M${n(x - 4)} ${n(y + 4)}L${n(-w * 0.03)} ${h}M${n(x + 4)} ${n(y + 4)}L${n(w * 1.03)} ${h}`, light.on('#f2eee2'), 6) + dash + trees + car(x - w * 0.055, y + h * 0.075, h * 0.08, light, dice.pick(['#c8453f', '#e8e6e0', '#35597a']), 0.3) + drops + seat;
};

/** A bicycle against a wall. */
export const bicycle: Scene = ({ w, h, dice, light, month }) => {
  const paint = dice.pick(['#3f7f86', '#c4623d', '#e3b04f', '#f0e6d6', '#7d8f6a', '#b9586a']);
  const floor = h * 0.8;
  const size = Math.min(w * 0.72, h * 0.95);
  const [x, y] = [w * dice.between(0.44, 0.56), floor + h * 0.05];
  const bricks = each(13, (row) => line(`M0 ${n((row / 13) * floor)}H${w}`, light.on(deeper(paint, 0.18)), 1.6, 'opacity="0.6"') + each(8, (at) => line(`M${n(((at + (row % 2) / 2) / 8) * w)} ${n((row / 13) * floor)}v${n(floor / 13)}`, light.on(deeper(paint, 0.18)), 1.6, 'opacity="0.6"')));
  const pots = each(dice.whole(1, 3), (at) => { const px = w * (0.08 + at * 0.86) - (at > 1 ? w * 0.9 : 0); return shape(`M${n(px - 26)} ${n(floor - 30)}h52l-8 58h-36Z`, light.on('#b8653f')) + each(9, () => oval(px + dice.between(-34, 34), floor - dice.between(38, 110), 9, 20, light.on(dice.pick(['#5b8f4a', '#77a856', '#d9566b']), 0, dice.between(0.85, 1.15)), `transform="rotate(${dice.whole(-50, 50)} ${n(px)} ${n(floor - 40)})"`)); });
  return rect(0, 0, w, floor, light.on(paint)) + bricks + rect(0, floor, w, h - floor, light.on(month > 11 || month < 3 ? '#8d8a88' : '#b8aa98')) + shape(poly([[w * 0.55, 0], [w, 0], [w, floor], [w * 0.2, floor]]), '#fff6da', 'opacity="0.14"') + pots + oval(x, y, size * 0.6, 12, '#000', 'opacity="0.25"') + moved(x + size * 0.05, y - 6, 1, bike(0, 0, size, { ...light, on: () => '#000' }, '#000'), 0).replace('<g', '<g opacity="0.16"') + bike(x, y, size, light, dice.pick(['#22333b', '#c8453f', '#f2ead8', '#2f5f8f'])) + rect(x + size * 0.29, y - size * 0.76, size * 0.28, size * 0.2, light.on('#a9743f'), 'rx="6"') + each(5, (at) => line(`M${n(x + size * (0.32 + at * 0.055))} ${n(y - size * 0.75)}v${n(size * 0.18)}`, light.on('#7d5228'), 2.4)) + (dice.chance(0.6) ? each(7, () => disc(x + size * dice.between(0.31, 0.54), y - size * dice.between(0.77, 0.88), size * 0.045, light.on(dice.pick(['#f3cf4a', '#e8729a', '#ffffff', '#d8353a'])))) : '');
};
