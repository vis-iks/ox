import { type Clothes, type Hat, type Mood, type Pose, bust } from './draw-face';
import { type Dice, disc, each, fade, line, moved, n, rect, shape } from './draw';
import { deeper, grassOf, leafOf, lighter } from './draw-things';
import { falling, lampLight } from './light';
import { blurred } from './scenes-near';
import type { Scene, Someone, View } from './view';

const COLOURS = ['#c8453f', '#2f6f9f', '#e0a83a', '#3f7d5a', '#7a5a9c', '#e6dccb', '#24405e', '#d9805a', '#5aa0a6', '#8f3f52', '#6a7f4a', '#f0c2b0'];

/** How somebody looks into the camera, dressed for the month. */
export function poseOf(dice: Dice, own: Someone, { month, light }: Pick<View, 'month' | 'light'>): Pose {
  const cold = month <= 2 || month >= 12;
  const summer = month >= 6 && month <= 8;
  const clothes: Clothes = cold ? dice.pick(['coat', 'knit', 'hood']) : summer ? dice.pick(['tee', 'dress', 'stripes', 'shirt']) : dice.pick(['shirt', 'stripes', 'hood', 'knit', 'tee']);
  const hats: readonly (Hat | undefined)[] = cold ? ['beanie', 'beanie', undefined] : summer ? ['straw', 'cap', undefined, undefined, undefined] : [undefined];
  const wears = own.looks.wears?.length ? own.looks.wears : COLOURS;
  const mood: Mood = dice.pick(['smile', 'smile', 'laugh', 'laugh', 'calm']);
  return {
    age: own.age, turn: dice.between(-0.75, 0.75), tilt: dice.between(-9, 9), mood,
    clothes: clothes === 'dress' && (own.looks.beard || ['short', 'side', 'bald', 'crop'].includes(own.looks.cut)) ? 'tee' : clothes,
    colour: dice.pick(dice.chance(0.65) ? wears : COLOURS), hat: dice.pick(hats), scarf: cold && dice.chance(0.5) ? dice.pick(COLOURS) : undefined,
    shades: summer && light.dark < 0.1 && own.age > 9 && dice.chance(0.22),
  };
}

/** What is out of focus behind somebody: a garden, the sea, a street, a room, snow. */
function behind({ w, h, dice, light, month }: View): string {
  const winter = month <= 2 || month === 12;
  const kinds: readonly (readonly string[])[] = [
    [lighter(grassOf(month), 0.3), deeper(grassOf(month), 0.3), leafOf(dice, month), leafOf(dice, month), '#f6f0d0'],
    ['#a9cfe0', '#e3cd9f', '#5f9fb0', '#f4ead2', '#d9e8ee'],
    ['#c9b9a4', '#6f6259', '#a8674a', '#e7c9a0', '#59626b', '#f0dcb8'],
    ['#e4d3bd', '#8a6a50', '#c98a5a', '#f7e8cf', '#6f8a86'],
    winter ? ['#dfe8f1', '#f4f8fc', '#9db0c6', '#5d7462', '#ffffff'] : ['#8fb7d6', '#587a4a', '#cfe2ee', '#7fa35a', '#e8e2c4'],
    ['#2f4a52', '#22333b', '#4d7f78', '#c98a4a', '#8a5a48'],
  ];
  const colours = dice.pick(kinds);
  const lead = dice.next();
  const more = lead < 0.2 ? each(6, (at) => rect((at / 6) * w + dice.between(-20, 20), 0, w * 0.05, h, light.on(colours[1], 0.2), 'opacity="0.3"')) : lead < 0.36 ? rect(0, h * dice.between(0.4, 0.6), w, h, light.on(colours[1], 0.15), 'opacity="0.5"') : '';
  return blurred(dice, light, w, h, colours) + more;
}

/** Writes down where the face is, and draws who it belongs to. */
function put(view: View, own: Someone, x: number, y: number, size: number, pose: Pose): string {
  const { w, h } = view;
  // The drawing ends at the chest: never above the edge of the picture.
  y = Math.max(y, h - 262 * size);
  view.faces.push({ id: own.id, x: (x - 58 * size) / w, y: (y - 74 * size) / h, w: (116 * size) / w, h: (146 * size) / h });
  return moved(x, y, size, bust(own.looks, pose, lampLight(view.light), view.dice));
}
const sizeOf = (age: number): number => (age < 3 ? 0.8 : age < 13 ? 0.86 : 1);

/** A sheen over the whole picture, from where the light comes. */
export function sheen({ w, h, light, dice }: View): string {
  const left = light.sun.x < 0.5;
  const own = fade([[0, '#fff0cc', 0.24 * (1 - light.dark) + light.gold * 0.2], [0.5, '#fff0cc', 0], [1, '#0d1020', 0.22]], { at: left ? 'x1="0" y1="0" x2="1" y2="1"' : 'x1="1" y1="0" x2="0" y2="1"' });
  const flare = light.gold > 0.5 && dice.chance(0.4) ? each(4, (at) => disc(w * (left ? 0.2 + at * 0.17 : 0.8 - at * 0.17), h * (0.2 + at * 0.16), h * (0.03 + (at % 2) * 0.04), '#ffd9a0', 'opacity="0.16"')) : '';
  return own.def + rect(0, 0, w, h, own.url) + flare;
}

/** One face, close or from the waist up. */
export const portrait: Scene = (view) => {
  const { w, h, dice, light, who, time } = view;
  const own = who[0];
  if (!own) return behind(view);
  const close = dice.pick([1, 1, 1.35, 0.72]);
  const size = (Math.min(w * 1.25, h) / 330) * close * sizeOf(own.age);
  const x = w * (w > h * 1.15 ? dice.pick([0.34, 0.5, 0.64]) : dice.between(0.44, 0.56));
  const pose = poseOf(dice, own, view);
  const nod = Math.sin(time * 2) * 3;
  return behind(view) + put(view, own, x, h * (close > 1.2 ? 0.52 : close < 1 ? 0.42 : 0.44) + nod, size, { ...pose, tilt: pose.tilt + Math.sin(time * 1.6) * 4, mood: time % 3.4 > 3.2 ? 'blink' : pose.mood }) + falling(dice, light, w, h, time) + sheen(view);
};

/** Two or more together; from five on in two rows, the small ones in front. */
export const together: Scene = (view) => {
  const { w, h, dice, light, who, time } = view;
  if (who.length < 2) return portrait(view);
  const tallest = [...who].sort((a, b) => b.age - a.age);
  const rows = who.length > 4 ? [tallest.slice(0, Math.ceil(who.length / 2)), tallest.slice(Math.ceil(who.length / 2))] : [dice.chance(0.5) ? tallest : [...tallest].reverse()];
  const most = Math.max(...rows.map((row) => row.length));
  const size = Math.min(w / (most * 176 + 70), h / (rows.length > 1 ? 440 : 320));
  const drawn = rows.map((row, at) => row.map((own, place) => {
    const x = w / 2 + (place - (row.length - 1) / 2) * size * 176 + (at ? size * 24 : 0) + dice.between(-8, 8);
    const y = h * (rows.length > 1 ? (at ? 0.66 : 0.3) : 0.42) + (own.age < 13 && rows.length < 2 ? size * (58 - own.age * 3) : 0) + dice.between(-8, 8) * size + Math.sin(time * 3 + place) * 4;
    const pose = poseOf(dice, own, view);
    return put(view, own, x, y, size * sizeOf(own.age), { ...pose, tilt: pose.tilt + (place < (row.length - 1) / 2 ? 5 : place > (row.length - 1) / 2 ? -5 : 0) });
  }).join('')).join('');
  return behind(view) + drawn + falling(dice, light, w, h, time) + sheen(view);
};

/** A small child in a blanket. */
export const baby: Scene = (view) => {
  const { w, h, dice, who } = view;
  const light = lampLight(view.light);
  const own = who[0];
  if (!own) return behind(view);
  const cloth = dice.pick(['#f1d9c4', '#cfe0e6', '#f3e6b8', '#dfe6d2']);
  const size = Math.min(w, h) / 250;
  const [x, y] = [w * 0.5, h * 0.42];
  const folds = each(14, () => line(`M${n(dice.next() * w)} ${n(dice.next() * h)}q${n(dice.between(-60, 60))} ${n(dice.between(20, 70))} ${n(dice.between(40, 160))} ${n(dice.between(40, 90))}`, light.on(deeper(cloth, 0.12)), dice.between(3, 9), 'opacity="0.55"'));
  view.faces.push({ id: own.id, x: (x - 60 * size) / w, y: (y - 70 * size) / h, w: (120 * size) / w, h: (134 * size) / h });
  const wrap = shape('M-92 40C-96-60-50-104 0-104 50-104 96-60 92 40 120 120 96 260 0 280-96 260-120 120-92 40Z', light.on(lighter(cloth, 0.45)));
  const front = shape('M-88 34C-60 62-30 66 0 66 30 66 60 62 88 34 118 130 96 262 0 282-96 262-118 130-88 34Z', light.on(lighter(cloth, 0.3))) + line('M-80 60C-30 120 30 170 60 250M80 60C40 110 0 146-40 158', light.on(deeper(cloth, 0.1)), 4) + each(9, (at) => shape(`M${n(-60 + (at % 3) * 56)} ${n(130 + Math.floor(at / 3) * 46)}l5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1Z`, light.on(dice.pick(['#e2a04a', '#7fa8b8', '#d98a8a'])), 'opacity="0.8"'));
  const face = bust({ ...own.looks, beard: false, glasses: false }, { age: 0.5, turn: dice.between(-0.3, 0.3), tilt: 0, mood: dice.pick(['blink', 'blink', 'calm', 'laugh']), clothes: 'tee', colour: cloth }, light, dice);
  return rect(0, 0, w, h, light.on(cloth)) + folds + moved(x, y, size, wrap + face + front, dice.between(-16, 16)) + sheen(view);
};
