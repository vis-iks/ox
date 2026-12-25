import { type Dice, type Point, disc, each, hex, line, mix, moved, n, oval, poly, rect, rgb, shape, times } from './draw';
import type { Light } from './light';

/** The colour of leaves in a month: fresh, deep, turning, gone. */
export function leafOf(dice: Dice, month: number): string {
  if (month >= 4 && month <= 5) return dice.pick(['#8fb84a', '#7cab46', '#a4c65a']);
  if (month >= 6 && month <= 9) return dice.pick(['#4f8a41', '#5b9348', '#437a3d', '#6a9c4a']);
  if (month >= 10 && month <= 11) return dice.pick(['#d98a2b', '#c8642a', '#e0a93a', '#a94f2a', '#8f8f3c']);
  return dice.pick(['#6d7752', '#5d6a4a', '#7a7a58']);
}
export const grassOf = (month: number): string => (month >= 4 && month <= 6 ? '#7fae4c' : month <= 9 && month >= 7 ? '#8fa553' : month >= 10 && month <= 11 ? '#8d9650' : '#838d5e');

export function pine(x: number, y: number, tall: number, light: Light, colour: string, far = 0, snow = false): string {
  const wide = tall * 0.24;
  const tier = (at: number): string => {
    const top = y - tall + at * tall * 0.24;
    const reach = wide * (0.5 + at * 0.26);
    const foot = top + tall * 0.36;
    return shape(`M${n(x)} ${n(top)}L${n(x + reach)} ${n(foot)}L${n(x + reach * 0.4)} ${n(foot - tall * 0.03)}L${n(x)} ${n(foot + tall * 0.015)}L${n(x - reach * 0.4)} ${n(foot - tall * 0.03)}L${n(x - reach)} ${n(foot)}Z`, light.on(colour, far, 0.8 + at * 0.09))
      + (snow ? shape(`M${n(x)} ${n(top)}L${n(x + reach * 0.7)} ${n(foot - tall * 0.1)}L${n(x + reach * 0.15)} ${n(foot - tall * 0.14)}L${n(x - reach * 0.6)} ${n(foot - tall * 0.09)}Z`, light.on('#f4f8fc', far * 0.6)) : '');
  };
  return rect(x - tall * 0.02, y - tall * 0.12, tall * 0.04, tall * 0.13, light.on('#4c3a2c', far)) + tier(2) + tier(1) + tier(0);
}

/** A tree with leaves, or with bare branches in winter. */
export function tree(dice: Dice, x: number, y: number, tall: number, light: Light, month: number, far = 0): string {
  const bark = light.on('#57443a', far);
  if (month <= 3 || month === 12) {
    const branch = (px: number, py: number, turn: number, long: number, thick: number, deep: number): string => {
      const [ex, ey] = [px + Math.sin(turn) * long, py - Math.cos(turn) * long];
      return line(`M${n(px)} ${n(py)}L${n(ex)} ${n(ey)}`, bark, thick) + (deep ? each(deep > 2 ? 3 : 2, (at) => branch(ex, ey, turn + (at - (deep > 2 ? 1 : 0.5)) * dice.between(0.5, 0.95), long * dice.between(0.6, 0.78), thick * 0.58, deep - 1)) : '');
    };
    return branch(x, y, dice.between(-0.06, 0.06), tall * 0.34, tall * 0.045, 3);
  }
  const leaf = leafOf(dice, month);
  return line(`M${n(x)} ${n(y)}Q${n(x + tall * 0.02)} ${n(y - tall * 0.3)} ${n(x)} ${n(y - tall * 0.55)}M${n(x)} ${n(y - tall * 0.36)}L${n(x + tall * 0.13)} ${n(y - tall * 0.56)}`, bark, tall * 0.05)
    + each(9, (at) => {
      const turn = at * 2.4;
      const off = at === 0 ? 0 : tall * 0.2;
      return disc(x + Math.cos(turn) * off * dice.between(0.7, 1.15), y - tall * 0.68 + Math.sin(turn) * off * 0.8, tall * dice.between(0.12, 0.2), light.on(leaf, far, 0.82 + (at % 4) * 0.1));
    }) + each(4, () => disc(x + dice.between(-0.2, 0.12) * tall, y - tall * dice.between(0.7, 0.92), tall * dice.between(0.04, 0.08), light.on(hex(mix(rgb(leaf), [255, 244, 190], 0.32)), far), 'opacity="0.7"'));
}

/** Blades of grass along the lower edge, close to the camera. */
export function grass(dice: Dice, w: number, y: number, light: Light, colour: string, tall = 46, many = 40): string {
  const blades = (more: number): string => shape(each(many / 2, () => {
    const [x, up, lean] = [dice.next() * w, tall * dice.between(0.5, 1.3), dice.between(-0.4, 0.4)];
    return `M${n(x - 3)} ${n(y)}Q${n(x)} ${n(y - up * 0.6)} ${n(x + lean * up)} ${n(y - up)}Q${n(x + 3)} ${n(y - up * 0.5)} ${n(x + 4)} ${n(y)}Z`;
  }), light.on(colour, 0, more));
  return blades(0.78) + blades(1.06);
}

export function sail(x: number, y: number, size: number, light: Light, far: number, hull = '#7a3b34'): string {
  return moved(x, y, size / 100, shape('M-34 0H36L26 14H-26Z', light.on(hull, far)) + line('M0 0V-96', light.on('#5b4a3e', far), 2.4) + shape('M4-94 34-10H4Z', light.on('#fbf7ee', far * 0.7)) + shape('M-4-84V-10H-28Z', light.on('#ece4d4', far * 0.7)));
}
export function gulls(dice: Dice, w: number, bottom: number, many: number, light: Light): string {
  return line(each(many, () => {
    const [x, y, size] = [dice.next() * w, bottom * dice.between(0.15, 0.75), dice.between(6, 17)];
    return `M${n(x - size)} ${n(y - size * 0.3)}Q${n(x - size * 0.4)} ${n(y - size * 0.6)} ${n(x)} ${n(y)}Q${n(x + size * 0.4)} ${n(y - size * 0.6)} ${n(x + size)} ${n(y - size * 0.3)}`;
  }), light.on('#4a525c', 0.25), 2.4);
}

export function windmill(x: number, y: number, tall: number, light: Light, far: number, turn: number): string {
  return moved(x, y, tall / 100, shape('M-13 0-8-52H8L13 0Z', light.on('#6d4c3b', far)) + shape('M-9-52Q0-66 9-52Z', light.on('#3f3a38', far)) + rect(-3, -12, 6, 12, light.on('#e9e2d2', far)) + rect(-17, -24, 34, 2.4, light.on('#e9e2d2', far))
    + `<g transform="translate(0 -54) rotate(${n(turn)})">${each(4, (at) => `<g transform="rotate(${at * 90})">${line('M0 0V-44', light.on('#3b302b', far), 1.8)}${rect(0, -43, 7, 32, light.on('#d8cbb4', far), 'opacity="0.85"')}</g>`)}</g>`);
}

/** The gables of old houses: in steps, as a neck, as a bell, or a straight edge. */
const GABLES: readonly ((w: number) => string)[] = [
  (w) => `M0 0V${n(-w * 0.18)}H${n(w * 0.16)}V${n(-w * 0.34)}H${n(w * 0.32)}V${n(-w * 0.5)}H${n(w * 0.68)}V${n(-w * 0.34)}H${n(w * 0.84)}V${n(-w * 0.18)}H${n(w)}V0Z`,
  (w) => `M0 0Q${n(w * 0.26)} ${n(-w * 0.06)} ${n(w * 0.26)} ${n(-w * 0.44)}H${n(w * 0.22)}L${n(w * 0.5)} ${n(-w * 0.62)}L${n(w * 0.78)} ${n(-w * 0.44)}H${n(w * 0.74)}Q${n(w * 0.74)} ${n(-w * 0.06)} ${n(w)} 0Z`,
  (w) => `M0 0C${n(w * 0.2)} ${n(-w * 0.1)} ${n(w * 0.16)} ${n(-w * 0.5)} ${n(w * 0.5)} ${n(-w * 0.52)}C${n(w * 0.84)} ${n(-w * 0.5)} ${n(w * 0.8)} ${n(-w * 0.1)} ${n(w)} 0Z`,
  (w) => `M${n(-w * 0.03)} 0V${n(-w * 0.1)}H${n(w * 1.03)}V0Z`,
];
export function townHouse(dice: Dice, x: number, y: number, w: number, tall: number, light: Light, far = 0): string {
  const brick = dice.pick(['#8a4b3a', '#6f3b33', '#a8674a', '#4f4a4c', '#c9b18f', '#7c5a48', '#e3d9c6', '#59626b', '#93604a']);
  const trim = light.on('#f1eadc', far);
  const columns = w > 84 ? 3 : 2;
  const rows = Math.max(2, Math.round(tall / 92));
  const wide = (w / columns) * 0.54;
  const lights = 0.3 + light.dark * 0.35;
  const windows = each(rows, (row) => each(columns, (column) => {
    const [px, py] = [x + (w / columns) * (column + 0.5) - wide / 2, y - tall + 16 + row * ((tall - 60) / rows)];
    const high = Math.min(((tall - 60) / rows) * 0.68, wide * 1.7);
    const on = light.dark > 0.35 && dice.chance(lights);
    return rect(px - 2.4, py - 2.4, wide + 4.8, high + 4.8, trim) + rect(px, py, wide, high, on ? dice.pick(['#ffd98a', '#ffc76a', '#ffe7b0']) : light.on(dice.pick(['#3e4c5a', '#55677a', '#2f3b47']), far)) + line(`M${n(px + wide / 2)} ${n(py)}v${n(high)}M${n(px)} ${n(py + high * 0.4)}h${n(wide)}`, trim, 1.7);
  }));
  const gable = dice.pick(GABLES)(w);
  const door = dice.next() < 0.5 ? 0 : columns - 1;
  return `<g transform="translate(${n(x)} ${n(y - tall)})">${shape(gable, light.on(brick, far, 0.96))}<path d="${gable}" fill="none" stroke="${trim}" stroke-width="2.6"/></g>${rect(x, y - tall - 1, w, tall + 1, light.on(brick, far))}${disc(x + w / 2, y - tall - w * 0.22, w * 0.07, light.on('#2f3b47', far))}${windows}${rect(x + (w / columns) * (door + 0.5) - wide * 0.5, y - 44, wide, 44, light.on(dice.pick(['#274b3f', '#3a2f3d', '#7a2f2b', '#1f3550']), far))}`;
}

export function bike(x: number, y: number, size: number, light: Light, frame: string, far = 0): string {
  const dark = light.on('#26272c', far);
  return moved(x, y, size / 100, each(2, (at) => disc(at ? 34 : -34, -22, 21, 'none', `stroke="${dark}" stroke-width="3.6"`) + each(4, (spoke) => line(`M${at ? 34 : -34} -22l${n(Math.cos(spoke * 0.785) * 19)} ${n(Math.sin(spoke * 0.785) * 19)}m${n(-Math.cos(spoke * 0.785) * 38)} ${n(-Math.sin(spoke * 0.785) * 38)}`, dark, 0.8))) + line('M-34-22-4-22 24-60-16-58-34-22M-4-22-18-66M34-22 22-68M22-68 34-74M16-70H22', light.on(frame, far), 4.2) + line('M-27-67H-9', dark, 6));
}

export function car(x: number, y: number, size: number, light: Light, paint: string, far = 0): string {
  return moved(x, y, size / 100, oval(0, 0, 58, 5, '#000', 'opacity="0.25"') + shape('M-54-8V-24Q-52-30-36-32L-22-48Q-18-52-10-52H14Q22-52 28-46L40-32Q54-30 54-22V-8Z', light.on(paint, far)) + shape('M-29-33-18-46Q-16-48-12-48H-2V-33ZM3-33V-48H13Q19-48 23-44L32-33Z', light.on('#39444f', far)) + each(2, (at) => disc(at ? 32 : -32, -8, 10, light.on('#1e2024', far)) + disc(at ? 32 : -32, -8, 4.6, light.on('#a9adb2', far))) + (light.dark > 0.3 ? disc(53, -20, 4, '#fff3c4') : ''));
}

/** A box in depth: the side of a street, with windows that get smaller towards the end. */
export function wall(dice: Dice, light: Light, at: { readonly edge: number; readonly vanish: Point; readonly ground: number; readonly roof: number; readonly from: number; readonly to: number; readonly colour: string; readonly rows: number; readonly columns: number; readonly shop?: string }): string {
  const [vx, vy] = at.vanish;
  const spot = (deep: number, y: number): Point => [vx + (at.edge - vx) * deep, vy + (y - vy) * deep];
  const far = (deep: number): number => Math.max(0, 0.62 - deep * 0.7);
  const { from, to, roof, ground } = at;
  const quad = (a: number, b: number, up: number, down: number): string => poly([spot(a, up), spot(b, up), spot(b, down), spot(a, down)]);
  const across = (share: number): number => 1 / (1 / from + (1 / to - 1 / from) * share);
  const body = shape(quad(from, to, roof, ground), light.on(at.colour, far(from), at.edge > vx ? 1 : 0.86));
  const cornice = shape(quad(from, to, roof - (ground - roof) * 0.02, roof + (ground - roof) * 0.02), light.on('#efe8da', far(from)));
  const tall = (ground - roof) * (at.shop ? 0.74 : 0.94);
  const windows = each(at.rows, (row) => each(at.columns, (column) => {
    const [a, b] = [across((column + 0.24) / at.columns), across((column + 0.76) / at.columns)];
    const [up, down] = [roof + tall * ((row + 0.24) / at.rows), roof + tall * ((row + 0.82) / at.rows)];
    const on = light.dark > 0.3 && dice.chance(0.5);
    return shape(quad(a, b, up, down), on ? dice.pick(['#ffd98a', '#ffc76a']) : light.on('#46535f', far(from)), `stroke="${light.on('#f0e9dc', far(from))}" stroke-width="${n(from * 3)}"`);
  }));
  const shop = at.shop ? shape(quad(across(0.06), across(0.94), roof + tall * 1.02, ground - tall * 0.02), light.dark > 0.3 ? '#ffd587' : light.on('#5a6672', far(from))) + shape(poly([spot(across(0.03), roof + tall * 0.98), spot(across(0.97), roof + tall * 0.98), spot(across(0.97) * 0.93, roof + tall * 1.12), spot(across(0.03) * 0.93, roof + tall * 1.12)]), light.on(at.shop, far(from))) : '';
  return body + windows + shop + cornice;
}
export const lighter = (colour: string, by: number): string => hex(mix(rgb(colour), [255, 255, 255], by));
export const deeper = (colour: string, by: number): string => hex(times(rgb(colour), 1 - by));
