import { type Dice, disc, each, fade, hex, line, mix, moved, n, oval, rect, rgb, shape } from './draw';
import { deeper, grassOf, leafOf, lighter } from './draw-things';
import type { Light } from './light';
import type { Scene } from './view';

/** What is behind something close by: only light and colour, out of focus. */
export function blurred(dice: Dice, light: Light, w: number, h: number, colours: readonly string[], many = 20): string {
  const back = fade([[0, light.on(colours[0], 0.25)], [1, light.on(colours[1])]]);
  const spots = colours.map((colour) => fade([[0, light.on(colour, 0.1, 1.1), 0.85], [0.62, light.on(colour, 0.1), 0.55], [1, light.on(colour), 0]], { round: true }));
  const lamps = light.dark > 0.4 ? each(13, () => disc(dice.next() * w, dice.between(0, 0.7) * h, dice.between(0.02, 0.06) * h, dice.pick(['#ffd07a', '#ff9f68', '#ffe9c0', '#8fd0ff', '#ff7f8f']), `opacity="${n(dice.between(0.3, 0.7))}"`)) : '';
  return back.def + spots.map(({ def }) => def).join('') + rect(0, 0, w, h, back.url) + each(many, () => disc(dice.next() * w, dice.next() * h, dice.between(0.09, 0.32) * h, dice.pick(spots).url)) + each(light.dark > 0.4 ? 0 : 9, () => disc(dice.next() * w, dice.between(0, 0.6) * h, dice.between(0.02, 0.07) * h, '#ffffff', `opacity="${n(dice.between(0.1, 0.26))}"`)) + lamps;
}

const bloom = (dice: Dice, light: Light, kind: number, size: number, colour: string): string => {
  const on = (own: string, more = 1): string => light.on(own, 0, more);
  if (kind === 0) return shape('M0 60C-52 58-66 6-50-58-34-52-20-34-14-20-12-44-4-62 0-72 4-62 12-44 14-20 20-34 34-52 50-58 66 6 52 58 0 60Z', on(colour, 0.86), `transform="scale(${n(size / 100)})"`) + shape('M0 60C-34 52-34-22 0-66 34-22 34 52 0 60Z', on(colour, 1.08), `transform="scale(${n(size / 100)})"`) + line('M-6 48C-18 14-14-22-2-48', on(lighter(colour, 0.5)), size * 0.02, 'opacity="0.6"');
  if (kind === 1) return each(22, (at) => `<g transform="rotate(${n((at / 22) * 360 + dice.between(-5, 5))})">${shape(`M0 ${n(-size * 0.3)}C${n(size * 0.13)} ${n(-size * 0.5)} ${n(size * 0.1)} ${n(-size * 0.8)} 0 ${n(-size * 0.94)}C${n(-size * 0.1)} ${n(-size * 0.8)} ${n(-size * 0.13)} ${n(-size * 0.5)} 0 ${n(-size * 0.3)}Z`, on('#f2b622', at % 2 ? 0.88 : 1.06))}</g>`) + disc(0, 0, size * 0.4, on('#4a2c1a')) + each(60, (at) => { const turn = at * 2.4; const off = Math.sqrt(at / 60) * size * 0.36; return disc(Math.cos(turn) * off, Math.sin(turn) * off, size * 0.022, on(at > 34 ? '#b07a2a' : '#7a4a24')); });
  return each(12, (at) => `<g transform="rotate(${at * 30 + (at % 2) * 6})">${oval(0, -size * 0.52, size * 0.17, size * 0.4, on(colour, at % 2 ? 0.88 : 1.08))}${line(`M0 ${n(-size * 0.2)}V${n(-size * 0.78)}`, on(deeper(colour, 0.2)), size * 0.012, 'opacity="0.5"')}</g>`) + disc(0, 0, size * 0.2, on('#f0b832')) + each(18, (at) => disc(Math.cos(at * 2.4) * size * 0.14, Math.sin(at * 2.4) * size * 0.14, size * 0.02, on('#b8741f')));
};

/** One or a few flowers, close by. */
export const flower: Scene = ({ w, h, dice, light, month, time }) => {
  const kind = month === 4 || month === 5 ? 0 : month === 8 || month === 9 ? 1 : 2;
  const colour = kind === 0 ? dice.pick(['#d8353a', '#f2b632', '#e8729a', '#f6efe2', '#7b4a9c']) : dice.pick(['#e8729a', '#f6f1e6', '#b77ad0', '#ef8a5a', '#d8435a']);
  const green = grassOf(month);
  const sway = Math.sin(time * 1.5) * 3;
  const many = dice.whole(1, 4);
  const size = Math.min(w, h) * (many > 2 ? 0.2 : many > 1 ? 0.27 : 0.36);
  const heads = each(many, (at) => { const [x, y] = [w * ((at + 0.5) / many + dice.between(-0.08, 0.08)), h * dice.between(0.3, 0.52)]; return line(`M${n(x + sway)} ${n(y)}Q${n(x + 18)} ${n(h * 0.8)} ${n(x + dice.between(-30, 30))} ${n(h * 1.05)}`, light.on('#5c8a3c'), size * 0.07) + shape(`M${n(x + 4)} ${h}Q${n(x - size * 0.8)} ${n(h * 0.78)} ${n(x - size * 0.72)} ${n(h * 0.56)}Q${n(x - size * 0.1)} ${n(h * 0.72)} ${n(x + 16)} ${h}Z`, light.on('#6d9c48')) + moved(x + sway, y, 1, bloom(dice, light, kind, size, dice.chance(0.7) ? colour : lighter(colour, 0.3)), dice.whole(-14, 14)); });
  const bee = dice.chance(0.4) ? moved(w * dice.between(0.6, 0.85) + Math.sin(time * 3) * 20, h * dice.between(0.14, 0.3), h / 640, oval(-7, -13, 9, 14, '#fff', 'opacity="0.6" transform="rotate(-24)"') + oval(7, -13, 9, 14, '#fff', 'opacity="0.6" transform="rotate(24)"') + oval(0, 0, 17, 10, light.on('#e8a92c')) + line('M-5-9V9M3-10V10', '#2b211a', 4)) : '';
  return blurred(dice, light, w, h, [lighter(green, 0.35), deeper(green, 0.25), leafOf(dice, month), colour, lighter(colour, 0.4)]) + heads + bee;
};

/** Rain on a window, and the lights behind it. */
export const drops: Scene = ({ w, h, dice, light, time }) => {
  const back = fade([[0, hex(mix(light.top, rgb('#2a3850'), 0.55))], [1, hex(mix(light.low, rgb('#4b4a5c'), 0.6))]]);
  const lamps = each(24, () => { const [x, y, r, colour] = [dice.next() * w, dice.between(0.25, 0.95) * h, dice.between(0.03, 0.1) * h, dice.pick(['#ffb545', '#ff6b5a', '#ffe0a0', '#6ac0ff', '#ff8f3f', '#7fe0b0'])]; return disc(x, y, r, colour, `opacity="${n(dice.between(0.25, 0.65))}"`) + disc(x, y, r, 'none', `stroke="${colour}" stroke-width="2" opacity="0.5"`); });
  const wet = each(80, () => { const [x, r] = [dice.next() * w, dice.between(2, 10)]; const y = (dice.next() * h + time * r * 6) % h; return oval(x, y, r, r * 1.2, '#dfeaf5', 'opacity="0.26"') + oval(x + r * 0.2, y + r * 0.34, r * 0.62, r * 0.6, '#0b1220', 'opacity="0.2"') + disc(x - r * 0.32, y - r * 0.42, r * 0.26, '#ffffff', 'opacity="0.9"'); });
  const runs = each(7, () => { const x = dice.next() * w; const y = dice.between(0.3, 0.9) * h; return line(`M${n(x)} 0Q${n(x + dice.between(-9, 9))} ${n(y / 2)} ${n(x)} ${n(y)}`, '#e8f0fa', 3.4, 'opacity="0.2"') + oval(x, y, 7, 9.5, '#eef4fb', 'opacity="0.5"'); });
  return back.def + rect(0, 0, w, h, back.url) + lamps + runs + wet;
};

/** One leaf, a hand of chestnuts, a shell: what children bring home. */
export const found: Scene = ({ w, h, dice, light, month }) => {
  const floor = month >= 9 && month <= 11 ? '#6d4f38' : dice.pick(['#d9c39a', '#8f8a80', '#7d8a5c']);
  const base = rect(0, 0, w, h, light.on(floor)) + each(150, () => oval(dice.next() * w, dice.next() * h, dice.between(4, 24), dice.between(3, 10), light.on(month >= 9 && month <= 11 ? leafOf(dice, month) : dice.chance(0.5) ? lighter(floor, 0.16) : deeper(floor, 0.12), 0, dice.between(0.6, 1)), `transform="rotate(${dice.whole(-60, 60)} ${n(w / 2)} ${n(h / 2)})" opacity="0.75"`));
  const size = Math.min(w, h) / 230;
  if (month >= 9 && month <= 11) {
    const colour = dice.pick(['#c8442a', '#e08a2b', '#e6b83a']);
    return base + moved(w / 2 + 10, h / 2 + 14, size, shape('M0 84 6 34C30 48 52 44 78 52 70 34 74 24 88 12 66 8 58 0 62-24 44-14 36-20 26-32 24-58 12-70 0-92-12-70-24-58-26-32-36-20-44-14-62-24-58 0-66 8-88 12-74 24-70 34-78 52-52 44-30 48-6 34Z', '#1a100a', 'opacity="0.35"'), dice.whole(-40, 40)) + moved(w / 2, h / 2, size, shape('M0 84 6 34C30 48 52 44 78 52 70 34 74 24 88 12 66 8 58 0 62-24 44-14 36-20 26-32 24-58 12-70 0-92-12-70-24-58-26-32-36-20-44-14-62-24-58 0-66 8-88 12-74 24-70 34-78 52-52 44-30 48-6 34Z', light.on(colour)) + line('M0 84V-74M0 30 58 40M0 30-58 40M0 14 62 6M0 14-62 6M0-10 40-22M0-10-40-22', light.on(lighter(colour, 0.4)), 2.4), dice.whole(-40, 40)) + each(5, () => { const [x, y] = [dice.between(0.1, 0.9) * w, dice.between(0.1, 0.9) * h]; return disc(x + 5, y + 7, 21 * size * 0.6, '#1a100a', 'opacity="0.35"') + disc(x, y, 21 * size * 0.6, light.on('#7a3b1f')) + oval(x - 3, y + 9, 12, 7, light.on('#d8b892')) + disc(x - 7, y - 8, 4, '#fff', 'opacity="0.55"'); });
  }
  return base + each(6, () => { const [x, y, s, colour] = [dice.between(0.12, 0.88) * w, dice.between(0.14, 0.86) * h, size * dice.between(0.4, 0.85), dice.pick(['#f3d9c4', '#e8a98c', '#fbf4ea', '#c9a4b0', '#d8c49a'])]; return moved(x + 6, y + 8, s, shape('M0 50C-60 34-66-30 0-52 66-30 60 34 0 50Z', '#1a100a', 'opacity="0.3"'), 20) + moved(x, y, s, shape('M0 50C-60 34-66-30 0-52 66-30 60 34 0 50Z', light.on(colour)) + line(each(7, (at) => `M0 48Q${n((at - 3) * 15)} 0 ${n((at - 3) * 14)} ${n(-44 + Math.abs(at - 3) * 8)}`), light.on(deeper(colour, 0.22)), 3), dice.whole(-160, 160)); });
};
