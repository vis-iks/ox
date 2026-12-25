import type { Dice } from './draw';
import { figure, dressed, stranger, type Stance } from './draw-figure';
import type { Looks } from './draw-face';
import type { Light } from './light';

/** Somebody in a picture, as old as they were that day. */
export interface Someone {
  readonly id: string;
  readonly looks: Looks;
  readonly age: number;
}
/** Where a face is, as shares of the width and the height. */
export interface Face {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** What a scene is drawn from. */
export interface View {
  readonly w: number;
  readonly h: number;
  readonly dice: Dice;
  readonly light: Light;
  readonly month: number;
  readonly year: number;
  /** Seconds into a video; 0 for a photo. */
  readonly time: number;
  readonly who: readonly Someone[];
  /** Where a scene writes down whose face is where. */
  readonly faces: Face[];
}
export type Scene = (view: View) => string;

/** The people of a picture, small, next to each other on the ground at `y`. */
export function people(view: View, x: number, y: number, tall: number, how: { readonly stances?: readonly Stance[]; readonly behind?: boolean; readonly far?: number; readonly gap?: number; readonly warm?: boolean } = {}): string {
  const { dice, light, who, w, h } = view;
  const gap = tall * (how.gap ?? 0.34);
  return who.map(({ id, looks, age }, at) => {
    const [px, py] = [x + (at - (who.length - 1) / 2) * gap, y + dice.between(-0.02, 0.05) * tall];
    const stance = dice.pick<Stance>(age < 12 ? (how.stances ?? ['run', 'jump', 'stand', 'wave', 'cheer']) : (how.stances ?? ['stand', 'walk', 'wave']));
    const size = tall * (age >= 17 ? 1 : 0.4 + age * 0.0355);
    if (!how.behind && tall > h * 0.34) view.faces.push({ id, x: (px - size * 0.09) / w, y: (py - size * (stance === 'jump' ? 1.13 : stance === 'sit' ? 0.7 : 0.96)) / h, w: (size * 0.18) / w, h: (size * 0.2) / h });
    return figure(looks, age, { x: px, y: py, tall, stance, behind: how.behind, far: how.far, mirror: dice.chance(0.5), hat: how.warm ? dice.pick(['#c8453f', '#2f6f9f', '#e0a83a', '#3f7d5a']) : undefined, ...dressed(dice, looks) }, light);
  }).join('');
}
/** Others who happened to be there. */
export function passers({ dice, light }: View, many: number, where: () => { readonly x: number; readonly y: number; readonly tall: number; readonly far?: number }): string {
  return Array.from({ length: many }, () => figure(stranger(dice), 30, { ...where(), stance: dice.pick(['walk', 'stand', 'walk'] as const), behind: dice.chance(0.6), mirror: dice.chance(0.5), ...dressed(dice) }, light)).join('');
}
