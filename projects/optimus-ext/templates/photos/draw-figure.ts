import type { Dice } from './draw';
import { type Point, disc, hex, line, mix, moved, n, oval, rect, rgb, shape } from './draw';
import type { Looks } from './draw-face';
import type { Light } from './light';

export type Stance = 'stand' | 'walk' | 'run' | 'jump' | 'sit' | 'cheer' | 'wave';

/** Knees, feet, elbows and hands on a body of 100 tall that stands on 0, 0. */
const STANCES: Readonly<Record<Stance, { readonly lift: number; readonly legs: readonly [Point, Point][]; readonly arms: readonly [Point, Point][] }>> = {
  stand: { lift: 0, legs: [[[-5, -24], [-6, 0]], [[5, -24], [6, 0]]], arms: [[[-13, -58], [-13, -44]], [[13, -58], [13, -44]]] },
  walk: { lift: 0, legs: [[[-7, -25], [-15, -1]], [[8, -26], [11, 0]]], arms: [[[-12, -58], [-7, -46]], [[12, -59], [15, -46]]] },
  run: { lift: 5, legs: [[[-9, -30], [-24, -22]], [[13, -33], [13, -9]]], arms: [[[-15, -62], [-21, -52]], [[13, -64], [20, -72]]] },
  jump: { lift: 17, legs: [[[-13, -34], [-19, -16]], [[13, -36], [20, -20]]], arms: [[[-17, -80], [-23, -96]], [[17, -80], [23, -97]]] },
  sit: { lift: -22, legs: [[[-15, -44], [-13, -22]], [[14, -43], [15, -22]]], arms: [[[-13, -58], [-8, -48]], [[13, -58], [9, -48]]] },
  cheer: { lift: 0, legs: [[[-5, -24], [-6, 0]], [[5, -24], [6, 0]]], arms: [[[-17, -82], [-15, -100]], [[17, -82], [16, -101]]] },
  wave: { lift: 0, legs: [[[-5, -24], [-6, 0]], [[5, -24], [6, 0]]], arms: [[[-13, -58], [-13, -44]], [[19, -76], [22, -95]]] },
};

/** How tall somebody is next to a grown-up. */
export const tallAt = (age: number): number => (age >= 17 ? 1 : 0.4 + Math.min(17, age) * 0.0355);

/** Somebody from head to feet, small in a bigger scene. `tall` is how tall a grown-up would be there. */
export function figure(looks: Looks, age: number, how: { readonly x: number; readonly y: number; readonly tall: number; readonly stance: Stance; readonly behind?: boolean; readonly top: string; readonly legs: string; readonly far?: number; readonly hat?: string; readonly mirror?: boolean }, light: Light, shadow = true): string {
  const size = (how.tall * tallAt(age)) / 100;
  const { lift, legs, arms } = STANCES[how.stance];
  const on = (colour: string, more = 1): string => light.on(colour, how.far ?? 0, more);
  const hairColour = age > 55 ? hex(mix(rgb(looks.hair), rgb('#dcdad6'), 0.8)) : looks.hair;
  // A child has a big head on a small body.
  const head = age < 13 ? 11.5 - age * 0.22 : 8;
  const neck = -lift - 76;
  const y = neck - head * 0.92;
  const limb = (start: Point, [middle, end]: readonly [Point, Point], colour: string, width: number): string => line(`M${start[0]} ${n(start[1] - lift)}L${middle[0]} ${middle[1] - lift}L${end[0]} ${end[1] - lift}`, colour, width);
  const long = ['long', 'bob', 'tail', 'pigtails'].includes(looks.cut);
  const hair = shape(how.behind
    ? `M${n(-head)} ${n(y + head * 0.2)}C${n(-head * 1.3)} ${n(y - head * 1.4)} ${n(head * 1.3)} ${n(y - head * 1.4)} ${n(head)} ${n(y + head * 0.2)}L${n(head * 0.8)} ${n(y + head * (long ? 1.9 : 0.8))}H${n(-head * 0.8)}Z`
    : `M${n(-head * 1.02)} ${n(y + head * 0.15)}C${n(-head * 1.3)} ${n(y - head * 1.45)} ${n(head * 1.3)} ${n(y - head * 1.45)} ${n(head * 1.02)} ${n(y + head * 0.15)}Q${n(head * 0.7)} ${n(y - head * 0.5)} 0 ${n(y - head * 0.42)}Q${n(-head * 0.7)} ${n(y - head * 0.5)} ${n(-head * 1.02)} ${n(y + head * 0.15)}Z`, on(hairColour));
  const drawing = [
    long && !how.behind ? shape(`M${n(-head * 1.1)} ${n(y)}Q0 ${n(y - head * 2)} ${n(head * 1.1)} ${n(y)}L${n(head * 1.05)} ${n(y + head * 1.7)}H${n(-head * 1.05)}Z`, on(hairColour, 0.8)) : '',
    limb([-4.5, -46], legs[0], on(how.legs, 0.82), 9), limb([4.5, -46], legs[1], on(how.legs), 9),
    ...legs.map(([, foot], at) => oval(foot[0] + (at ? 2 : 1), foot[1] - lift, 5.4, 3, on('#3b3230'))),
    limb([-9, -72], arms[0], on(how.top, 0.8), 6.4),
    shape(`M-10 ${n(-lift - 75)}Q0 ${n(-lift - 80)} 10 ${n(-lift - 75)}L12 ${n(-lift - 44)}Q0 ${n(-lift - 40)}-12 ${n(-lift - 44)}Z`, on(how.top)),
    limb([9, -72], arms[1], on(how.top, 0.92), 6.4),
    ...arms.map(([, hand]) => disc(hand[0], hand[1] - lift, 3, on(looks.skin))),
    rect(-3, neck - 4, 6, 7, on(looks.skin, 0.85)),
    disc(0, y, head, on(looks.skin)),
    how.behind ? '' : `<g fill="${on('#33241f')}">${disc(-head * 0.36, y + head * 0.12, 1.05, 'inherit')}${disc(head * 0.36, y + head * 0.12, 1.05, 'inherit')}</g>${line(`M${n(-head * 0.32)} ${n(y + head * 0.46)}q${n(head * 0.32)} ${n(head * 0.3)} ${n(head * 0.64)} 0`, on('#8c3f3a'), 1.1)}`,
    how.hat ? shape(`M${n(-head * 1.08)} ${n(y - head * 0.22)}C${n(-head)} ${n(y - head * 1.7)} ${n(head)} ${n(y - head * 1.7)} ${n(head * 1.08)} ${n(y - head * 0.22)}Q0 ${n(y - head * 0.7)} ${n(-head * 1.08)} ${n(y - head * 0.22)}Z`, on(how.hat)) + disc(0, y - head * 1.45, head * 0.28, on('#f5efe4')) : hair,
  ].join('');
  const cast = shadow ? oval(how.x + (light.sun.x > 0.5 ? -1 : 1) * size * 14, how.y + size, size * (how.stance === 'jump' ? 16 : 24), size * 4, '#000', `opacity="${n(0.24 - light.dark * 0.1)}"`) : '';
  return cast + moved(how.x, how.y, size, how.mirror ? `<g transform="scale(-1 1)">${drawing}</g>` : drawing);
}

const TOPS = ['#c8453f', '#2f6f9f', '#e0a83a', '#3f7d5a', '#7a5a9c', '#e6e1d6', '#24405e', '#d9805a', '#5aa0a6'];
const LEGS = ['#34465e', '#2b2d38', '#6b5a48', '#4d5b4a', '#8a8f98'];
/** Clothes of the day. */
export const dressed = (dice: Dice, looks?: Looks): { readonly top: string; readonly legs: string } => ({ top: dice.pick(looks?.wears?.length ? looks.wears : TOPS), legs: dice.pick(LEGS) });
/** Somebody who happens to walk by. */
export function stranger(dice: Dice): Looks {
  return { skin: dice.pick(['#f0c8a8', '#e2ac84', '#b97f58', '#7d5238', '#f4d6c0']), hair: dice.pick(['#2c211c', '#6b4429', '#c79a58', '#1d1a1c', '#9c5a35', '#a8a29a']), cut: dice.pick(['short', 'long', 'bob', 'side', 'curls', 'tail'] as const) };
}
