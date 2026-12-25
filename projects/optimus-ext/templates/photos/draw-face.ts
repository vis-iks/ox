import { type Dice, disc, each, hex, inside, line, mix, n, oval, rgb, shape, times } from './draw';
import type { Light } from './light';

export type Cut = 'short' | 'side' | 'crop' | 'curls' | 'long' | 'bob' | 'bun' | 'tail' | 'pigtails' | 'bald';
export type Clothes = 'shirt' | 'tee' | 'stripes' | 'hood' | 'coat' | 'knit' | 'dress';
export type Hat = 'beanie' | 'straw' | 'cap' | 'party' | 'santa' | 'helmet';
export type Mood = 'smile' | 'laugh' | 'calm' | 'blink';

/** What somebody always looks like; how old they are in a picture does the rest. */
export interface Looks {
  readonly skin: string;
  readonly hair: string;
  readonly cut: Cut;
  readonly eyes?: string;
  readonly beard?: boolean;
  readonly glasses?: boolean;
  readonly freckles?: boolean;
  /** Clothes they like. */
  readonly wears?: readonly string[];
}
/** How they are in this one picture. */
export interface Pose {
  readonly age: number;
  /** From -1, to the left, to 1. */
  readonly turn: number;
  readonly tilt: number;
  readonly mood: Mood;
  readonly clothes: Clothes;
  readonly colour: string;
  readonly hat?: Hat;
  readonly shades?: boolean;
  readonly scarf?: string;
}

/** The hair behind the head and in front of it; the middle of the face is 0, 0 and it is 100 wide. */
const HAIR: Readonly<Record<Exclude<Cut, 'curls'>, { readonly back?: string; readonly front: string }>> = {
  short: { front: 'M-50-4C-57-58-30-80 2-79 37-79 58-54 50-4 47-24 43-36 34-43 14-32-18-34-34-45-42-35-47-22-50-4Z' },
  side: { front: 'M-50-2C-61-60-30-87 8-83 45-81 59-50 50-4 47-26 41-38 28-47 6-34-20-36-27-51-39-41-46-26-50-2Z' },
  crop: { front: 'M-49-12C-53-52-28-72 0-72 28-72 53-52 49-12 45-34 34-51 0-51-34-51-45-34-49-12Z' },
  long: { back: 'M0-78C46-78 62-44 60 0 59 40 66 74 74 112H-74C-66 74-59 40-60 0-62-44-46-78 0-78Z', front: 'M-51 6C-57-50-34-79 0-79 34-79 57-50 51 6 49-22 37-46 5-59-31-46-48-22-51 6Z' },
  bob: { back: 'M0-81C50-81 66-44 64 0 64 26 63 44 54 58H-54C-63 44-64 26-64 0-66-44-50-81 0-81Z', front: 'M-53 6C-59-52-34-81 0-81 34-81 59-52 53 6 50-8 47-19 44-27 20-18-20-18-44-27-47-19-50-8-53 6Z' },
  bun: { back: 'M0-112a22 21 0 1 1 0 42 22 21 0 0 1 0-42Z', front: 'M-50-2C-55-52-30-77 0-77 30-77 55-52 50-2 44-34 28-56 0-56-28-56-44-34-50-2Z' },
  tail: { back: 'M36-58C88-66 92 6 68 62 58 30 56-6 32-26Z', front: 'M-50-2C-55-52-30-77 0-77 30-77 55-52 50-2 44-32 26-55-4-57-30-54-45-34-50-2Z' },
  pigtails: { back: 'M-44-26C-92-40-96 18-74 50-62 26-54 6-42-4ZM44-26C92-40 96 18 74 50 62 26 54 6 42-4Z', front: 'M-53 4C-59-52-34-80 0-80 34-80 59-52 53 4 50-8 47-18 43-27 18-19-20-19-43-27-47-18-50-8-53 4Z' },
  bald: { front: 'M-50 4C-57-8-56-24-49-34-46-24-45-10-46 6ZM50 4C57-8 56-24 49-34 46-24 45-10 46 6Z' },
};
const FACE = 'M-48-8C-50-50-28-67 0-67 28-67 50-50 48-8 47 24 29 61 0 62-29 61-47 24-48-8Z';
const ROUND = 'M-52-3C-55-48-31-63 0-63 31-63 55-48 52-3 53 28 33 54 0 55-33 54-53 28-52-3Z';
const BODY = 'M-128 270C-130 146-88 112-36 98L36 98C88 112 130 146 128 270Z';

/** Hair goes grey after fifty. */
function hairOf(looks: Looks, age: number): string {
  return age < 48 ? looks.hair : hex(mix(rgb(looks.hair), rgb('#dcdad6'), Math.min(1, (age - 48) / 20)));
}

function clothes(pose: Pose, light: Light, dice: Dice): string {
  const main = light.on(pose.colour);
  const deep = light.on(times(rgb(pose.colour), 0.78));
  const pale = light.on(mix(rgb(pose.colour), rgb('#ffffff'), 0.72));
  const folds = line('M-86 190C-82 170-80 156-84 146M88 200C84 176 82 160 86 148', deep, 3.5, 'opacity="0.7"');
  const body = shape(BODY, main) + folds;
  switch (pose.clothes) {
    case 'stripes': return shape(BODY, light.on('#f3efe6')) + inside(BODY, each(9, (at) => line(`M-140 ${120 + at * 19}Q0 ${136 + at * 19} 140 ${120 + at * 19}`, main, 7))) + shape('M-37 97Q0 128 37 97L31 95H-31Z', light.on('#e6dfd2'));
    case 'shirt': return body + shape('M-36 96-46 118-12 132 0 112 12 132 46 118 36 96Z', pale) + line('M0 118V270', deep, 2.5) + each(4, (at) => disc(5, 146 + at * 32, 3, pale));
    case 'hood': return shape('M-66 104C-78 60-60 34 0 34 60 34 78 60 66 104Z', deep) + body + shape('M-50 100Q0 150 50 100L38 92Q0 122-38 92Z', deep) + line('M-15 124V160M15 124V154', pale, 3.5);
    case 'coat': return body + shape('M-40 98-62 140 0 214 0 128ZM40 98 62 140 0 214 0 128Z', deep) + line('M0 212V270', deep, 4) + shape('M-34 96 0 140 34 96Z', pale);
    case 'knit': return body + line('M-40 101Q0 136 40 101', deep, 15) + line('M-40 101Q0 136 40 101', main, 9) + each(7, (at) => line(`M${-90 + at * 30} 176v80`, deep, 3, 'opacity="0.45"'));
    case 'dress': return body + shape('M-42 96Q0 158 42 96Z', light.on(dice.chance(0.5) ? '#f4ece0' : times(rgb(pose.colour), 0.7))) + each(16, () => disc(dice.between(-108, 108), dice.between(158, 262), dice.between(3, 6), pale, 'opacity="0.8"'));
    default: return body + shape('M-37 97Q0 136 37 97L30 95H-30Z', deep);
  }
}

function hatOf(hat: Hat, light: Light, colour: string): string {
  const main = light.on(colour);
  const deep = light.on(times(rgb(colour), 0.78));
  switch (hat) {
    case 'beanie': return shape('M-56-22C-62-78-34-98 0-98 34-98 62-78 56-22 30-38-30-38-56-22Z', main) + shape('M-58-14C-60-26-59-34-56-40-28-54 28-54 56-40 59-34 60-26 58-14 30-30-30-30-58-14Z', deep) + disc(0, -102, 13, light.on('#f4efe6'));
    case 'straw': return oval(0, -42, 96, 20, light.on('#d9b878')) + shape('M-52-44C-52-86-30-98 0-98 30-98 52-86 52-44 26-34-26-34-52-44Z', light.on('#e8cd93')) + line('M-51-50Q0-34 51-50', main, 9);
    case 'cap': return shape('M-52-28C-56-76-30-90 0-90 30-90 56-76 52-28 24-40-24-40-52-28Z', main) + shape('M-46-34C-20-50 40-50 86-26 60-20 0-26-46-34Z', deep);
    case 'party': return shape('M-30-66 4-136 34-62Q2-50-30-66Z', main) + line('M-20-84Q6-74 26-82M-10-104Q6-98 18-104', light.on('#fff6d8'), 5) + disc(4, -138, 9, light.on('#ffd95e'));
    case 'santa': return shape('M-54-32C-50-86-20-112 30-104 62-98 80-70 84-44 60-66 52-60 50-32 20-44-20-44-54-32Z', light.on('#c8313a')) + line('M-52-30Q0-50 52-30', light.on('#fbf8f2'), 17) + disc(86, -38, 12, light.on('#fbf8f2'));
    default: return shape('M-60-14C-66-78-36-98 0-98 36-98 66-78 60-14 40-34-40-34-60-14Z', main) + shape('M-54-20Q0-46 54-20L50 4Q0-16-50 4Z', light.on('#2a3140')) + line('M-40-14Q-10-26 10-26', '#ffffff', 5, 'opacity="0.35"');
  }
}

/** Somebody from the shoulders up, looking at you. The middle of the face is at 0, 0 and it is about 100 wide. */
export function bust(looks: Looks, pose: Pose, light: Light, dice: Dice): string {
  const { age, turn } = pose;
  const young = age < 13;
  const old = age > 60;
  const skin = light.on(looks.skin);
  const shade = light.on(times(rgb(looks.skin), [0.8, 0.7, 0.68]));
  const ink = light.on(times(rgb(looks.skin), [0.42, 0.3, 0.3]));
  const colour = hairOf(looks, age);
  const hair = light.on(colour);
  const shine = light.on(mix(rgb(colour), rgb('#fff1d6'), 0.32));
  const cut: Cut = age < 1.5 ? 'crop' : looks.cut;
  const face = young ? ROUND : FACE;
  const eyeY = young ? 5 : -3;
  const shift = turn * 13;
  const size = age < 4 ? 1.35 : young ? 1.2 : 1;
  const side = light.sun.x > 0.5 ? -1 : 1;

  const back = cut === 'curls'
    ? each(16, (at) => disc(Math.cos((at / 15) * Math.PI * 1.35 - Math.PI * 1.18) * 54, Math.sin((at / 15) * Math.PI * 1.35 - Math.PI * 1.18) * 58 - 14, dice.between(17, 23), hair))
    : HAIR[cut].back ? shape(HAIR[cut].back, hair) : '';
  const front = cut === 'curls'
    ? each(9, (at) => disc(-44 + at * 11, -46 - Math.sin((at / 8) * Math.PI) * 14, dice.between(12, 16), hair)) + each(5, () => line(`M${n(dice.between(-44, 34))} ${n(dice.between(-70, -48))}q6-8 12 0`, shine, 2.4, 'opacity="0.5"'))
    : shape(HAIR[cut].front, hair, age < 1.5 ? 'opacity="0.45"' : '') + (cut === 'bald' || cut === 'crop' ? '' : line('M-30-62C-14-71 12-72 28-62', shine, 4, 'opacity="0.45"'));

  const eye = (at: -1 | 1): string => {
    const x = at * (young ? 22 : 20) + shift;
    const wide = 9 * size * (1 - Math.max(0, at * turn) * 0.28);
    if (pose.mood === 'blink') return line(`M${n(x - wide)} ${eyeY}Q${n(x)} ${eyeY + 6} ${n(x + wide)} ${eyeY}`, ink, 2.8);
    const tall = (pose.mood === 'laugh' ? 4.6 : 6.6) * size;
    return shape(`M${n(x - wide)} ${eyeY}Q${n(x)} ${n(eyeY - tall * 1.25)} ${n(x + wide)} ${eyeY}Q${n(x)} ${n(eyeY + tall * 0.95)} ${n(x - wide)} ${eyeY}Z`, light.on('#fffdf8'))
      + disc(x + turn * 2.4, eyeY - 0.6, 4.3 * size, light.on(looks.eyes ?? '#5a3d28')) + disc(x + turn * 2.4, eyeY - 0.6, 2.2 * size, '#17110f') + disc(x + turn * 2.4 + 1.5, eyeY - 2.4, 1.2 * size, '#fff', 'opacity="0.9"')
      + line(`M${n(x - wide - 0.5)} ${eyeY}Q${n(x)} ${n(eyeY - tall * 1.3)} ${n(x + wide + 0.5)} ${eyeY - 0.5}`, ink, 2.4);
  };
  const brow = (at: -1 | 1): string => line(`M${n(at * 31 + shift)} ${eyeY - 14}Q${n(at * 21 + shift)} ${eyeY - 22 - (pose.mood === 'laugh' ? 3 : 0)} ${n(at * 10 + shift)} ${eyeY - 16}`, light.on(times(rgb(colour), 0.82)), young ? 2.6 : 3.8, 'opacity="0.85"');
  const mouthY = young ? 29 : 31;
  const mouth = pose.mood === 'laugh'
    ? shape(`M${n(shift - 17)} ${mouthY - 2}Q${n(shift)} ${mouthY + 3} ${n(shift + 17)} ${mouthY - 2}Q${n(shift + 13)} ${mouthY + 18} ${n(shift)} ${mouthY + 18}Q${n(shift - 13)} ${mouthY + 18} ${n(shift - 17)} ${mouthY - 2}Z`, light.on('#7b2c31')) + shape(`M${n(shift - 14)} ${mouthY}Q${n(shift)} ${mouthY + 4} ${n(shift + 14)} ${mouthY}Q${n(shift + 11)} ${mouthY + 7} ${n(shift)} ${mouthY + 7.5}Q${n(shift - 11)} ${mouthY + 7} ${n(shift - 14)} ${mouthY}Z`, light.on('#fffaf2'))
    : line(`M${n(shift - (pose.mood === 'calm' ? 10 : 15))} ${mouthY + 2}Q${n(shift)} ${mouthY + (pose.mood === 'calm' ? 5 : 13)} ${n(shift + (pose.mood === 'calm' ? 10 : 15))} ${mouthY + 2}`, light.on(times(rgb(looks.skin), [0.72, 0.42, 0.42])), 3.6);
  const beard = looks.beard && age > 24 ? shape('M-48-2C-47 34-29 68 0 70 29 68 47 34 48-2 43 16 34 22 23 21 10 15-10 15-23 21-34 22-43 16-48-2Z', hair, 'opacity="0.94"') : '';
  const glasses = pose.shades
    ? each(2, (at) => `<rect x="${n((at ? 6 : -36) + shift)}" y="${eyeY - 11}" width="30" height="22" rx="9" fill="#1c1d24"/>`) + line(`M${n(shift - 7)} ${eyeY - 4}h14`, '#1c1d24', 3.5) + line(`M${n(shift - 30)} ${eyeY + 3}l9-9`, '#fff', 2.5, 'opacity="0.35"')
    : looks.glasses ? each(2, (at) => disc((at ? 21 : -21) + shift, eyeY, 14, 'none', `stroke="${light.on('#3a2f2c')}" stroke-width="2.8"`)) + line(`M${n(shift - 7)} ${eyeY - 2}q7-5 14 0`, light.on('#3a2f2c'), 2.8) : '';
  const lines = old ? line(`M${n(shift - 24)} 14q-6 8-4 17M${n(shift + 24)} 14q6 8 4 17M${n(shift - 20)}-40q20-6 40 0M${n(shift - 37)} ${eyeY + 6}l-6 4M${n(shift + 37)} ${eyeY + 6}l6 4`, shade, 2, 'opacity="0.75"') : '';
  const freckles = looks.freckles ? each(12, (at) => disc((at % 2 ? 1 : -1) * dice.between(12, 32) + shift, dice.between(eyeY + 11, eyeY + 22), 1.3, shade)) : '';

  return `${pose.clothes === 'hood' ? '' : back}${clothes(pose, light, dice)}${pose.clothes === 'hood' ? back : ''}<g transform="rotate(${n(pose.tilt)} 0 60)">
${shape(young ? 'M-18 34H18V84Q18 106 0 108-18 106-18 84Z' : 'M-22 34H22V88Q22 112 0 114-22 112-22 88Z', skin)}${shape('M-22 50Q0 78 22 50V70Q0 96-22 70Z', shade, 'opacity="0.65"')}
${turn < 0.6 ? oval(-51 + shift * 0.3, eyeY + 6, 8, 12, shade) : ''}${turn > -0.6 ? oval(51 + shift * 0.3, eyeY + 6, 8, 12, shade) : ''}
${shape(face, skin)}${inside(face, oval(side * 46, 8, 34, 84, shade, 'opacity="0.34"') + oval(-side * 22, -22, 26, 30, '#fff', 'opacity="0.09"'))}
${oval(-27 + shift, mouthY - 13, 11, 8, '#e4564e', 'opacity="0.2"')}${oval(27 + shift, mouthY - 13, 11, 8, '#e4564e', 'opacity="0.2"')}
${freckles}${lines}${beard}${eye(-1)}${eye(1)}${brow(-1)}${brow(1)}
${line(young ? `M${n(shift * 1.4 - 4)} ${mouthY - 12}q4 4 8 0` : `M${n(shift * 1.3 + side * 2)} 0Q${n(shift * 1.5 + side * 9)} 15 ${n(shift * 1.5 + side * 5)} 18 ${n(shift * 1.5)} 21 ${n(shift * 1.5 - side * 6)} 17`, shade, 2.8)}
${mouth}${front}${glasses}${pose.hat ? hatOf(pose.hat, light, pose.scarf ?? pose.colour) : ''}</g>${pose.scarf ? shape('M-50 84Q0 122 50 84L56 112Q0 152-56 112Z', light.on(pose.scarf)) + shape('M14 118 44 112 54 210 22 214Z', light.on(times(rgb(pose.scarf), 0.86))) : ''}`;
}
