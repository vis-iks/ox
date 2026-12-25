import { type Colour, Dice, WHITE, disc, each, fade, hex, mix, n, oval, rect, rgb, times } from './draw';

export type Sky = 'clear' | 'fair' | 'grey' | 'fog' | 'rain' | 'snow';

/** What a scene is drawn with: how big, in which light, and who is in it. */
export interface Light {
  /** 0 by day, 1 at night. */
  readonly dark: number;
  /** 1 when the sun is low and everything is golden. */
  readonly gold: number;
  readonly sky: Sky;
  readonly top: Colour;
  readonly middle: Colour;
  /** The sky at the horizon: what far things fade into. */
  readonly low: Colour;
  /** Where the sun or the moon is, as a share of the width and of the sky. */
  readonly sun: { readonly x: number; readonly y: number; readonly colour: Colour };
  /** A colour as it looks in this light; `far` from 0 here to 1 at the horizon. */
  on(colour: string | Colour, far?: number, lit?: number): string;
}

/** The sky from deep night to noon: how high the sun is, and three colours from top to horizon. */
const SKIES: readonly (readonly [number, string, string, string])[] = [
  [-0.35, '#060a1a', '#0c1430', '#1b2648'],
  [-0.16, '#141c44', '#2f3468', '#7a5a78'],
  [-0.04, '#2c3f78', '#93688f', '#f0936a'],
  [0.06, '#4f78b4', '#dba78f', '#ffcf86'],
  [0.22, '#4b8cd0', '#92bfe4', '#f3e4cd'],
  [0.6, '#2f78c6', '#6cb0e8', '#cfe7f6'],
];
/** What the light does to a colour, at the same heights. */
const LIGHTS: readonly Colour[] = [[0.2, 0.25, 0.42], [0.38, 0.4, 0.6], [0.72, 0.58, 0.66], [1.08, 0.88, 0.7], [1.05, 0.98, 0.88], [1, 1, 0.98]];

/** How high the sun is, from -1 to 1, on a day of this month. */
export function sunAt(hour: number, month: number): number {
  const summer = Math.cos(((month - 6.2) / 12) * 2 * Math.PI);
  const noon = 13.2;
  const half = 6.2 + summer * 2.1;
  return Math.cos(((hour - noon) / half) * (Math.PI / 2)) * (0.62 + summer * 0.3);
}

/** The light at an hour of a month under some sky. */
export function lightOf(dice: Dice, hour: number, month: number, sky: Sky): Light {
  const off = Math.abs(hour - 13.2) > 11.5 - Math.abs(month - 6.2) * 0.4;
  const height = off ? -0.5 : Math.max(-0.5, sunAt(hour, month));
  let at = 0;
  while (at < SKIES.length - 2 && height > SKIES[at + 1][0]) at++;
  const share = (height - SKIES[at][0]) / (SKIES[at + 1][0] - SKIES[at][0]);
  const between = (part: 1 | 2 | 3): Colour => mix(rgb(SKIES[at][part]), rgb(SKIES[at + 1][part]), share);
  const dark = Math.min(1, Math.max(0, (0.02 - height) / 0.3));
  const gold = sky === 'clear' || sky === 'fair' ? Math.max(0, 1 - Math.abs(height - 0.04) / 0.16) : 0;
  const dull = { clear: 0, fair: 0.12, grey: 0.78, fog: 0.9, rain: 0.86, snow: 0.8 }[sky];
  const grey = mix(sky === 'rain' ? rgb('#7f8b98') : rgb('#c3ccd4'), rgb('#141a28'), dark * 0.92);
  const warm: Colour = [1 + dice.between(-0.05, 0.05), 1, 1 + dice.between(-0.07, 0.07)];
  const cover = (colour: Colour, more = 0): Colour => times(mix(colour, times(grey, 1 + more), dull), warm);
  const top = cover(between(1), -0.12);
  const middle = cover(between(2));
  const low = cover(between(3), 0.1);
  const lit = mix(mix(LIGHTS[at], LIGHTS[at + 1], share), mix([0.86, 0.9, 0.95], [0.2, 0.24, 0.36], dark), dull * 0.85);
  return {
    dark, gold, sky, top, middle, low,
    sun: { x: dice.between(0.12, 0.88), y: height < -0.08 ? dice.between(0.15, 0.45) : 1 - Math.min(0.86, Math.max(0.04, height * 1.25)), colour: height < -0.08 ? rgb('#f4f1e2') : mix(rgb('#ffb35c'), rgb('#fffbe8'), height / 0.35) },
    on: (colour, far = 0, more = 1) => hex(mix(times(times(typeof colour === 'string' ? rgb(colour) : colour, lit), more), low, far * (sky === 'fog' ? 1.25 : 0.82))),
  };
}

/** The same evening, but with a lamp on whoever is close by. */
export function lampLight(light: Light): Light {
  if (light.dark < 0.12) return light;
  const share = Math.min(1, light.dark * 1.3);
  const lamp = mix([1, 0.94, 0.86], [0.98, 0.79, 0.6], light.dark);
  return { ...light, on: (colour, far = 0, more = 1) => hex(mix(rgb(light.on(colour, far, more)), times(times(typeof colour === 'string' ? rgb(colour) : colour, lamp), more), share * (1 - far * 0.7))) };
}

/** One cloud: a row of rounds with a flat foot. */
function cloud(dice: Dice, x: number, y: number, size: number, fill: string, clear: number): string {
  const many = dice.whole(4, 6);
  return `<g opacity="${n(clear)}">${each(many, (at) => {
    const side = (at / (many - 1)) * 2 - 1;
    return oval(x + side * size, y - (1 - side * side) * size * 0.22, size * dice.between(0.32, 0.5), size * dice.between(0.18, 0.3), fill);
  })}${rect(x - size, y - size * 0.06, size * 2, size * 0.17, fill, `rx="${n(size * 0.085)}"`)}</g>`;
}

/** The sky down to `bottom`, with its sun or moon, stars and clouds. */
export function skyOf(dice: Dice, light: Light, w: number, bottom: number, time = 0, sun = true): string {
  const back = fade([[0, hex(light.top)], [0.55, hex(light.middle)], [1, hex(light.low)]]);
  const open = light.sky === 'clear' || light.sky === 'fair';
  const [x, y] = [light.sun.x * w, light.sun.y * bottom];
  const glow = fade([[0, hex(light.sun.colour), 0.9], [0.12, hex(light.sun.colour), 0.5], [0.45, hex(light.sun.colour), 0.14], [1, hex(light.sun.colour), 0]], { round: true });
  const night = light.dark > 0.75;
  const stars = open && light.dark > 0.6 ? each(46, () => disc(dice.next() * w, dice.next() * bottom * 0.85, dice.between(0.6, 1.9), '#fff', `opacity="${n(dice.between(0.3, 0.9) * light.dark)}"`)) : '';
  const many = { clear: dice.whole(0, 2), fair: dice.whole(3, 6), grey: 7, fog: 0, rain: 7, snow: 5 }[light.sky];
  const white = hex(mix(mix(WHITE, light.low, 0.25 + light.gold * 0.4), light.top, light.dark * 0.8 + (open ? 0 : 0.18)));
  const clouds = each(many, () => cloud(dice, (dice.between(-0.1, 1.1) * w + time * dice.between(2, 6)) % (w * 1.2), bottom * dice.between(0.08, 0.8), w * dice.between(0.07, 0.2), white, open ? dice.between(0.35, 0.85) : 0.35));
  const wisps = light.sky === 'clear' && dice.chance(0.6) ? each(5, () => oval(dice.next() * w, bottom * dice.between(0.1, 0.6), w * dice.between(0.1, 0.3), bottom * dice.between(0.004, 0.012), white, `opacity="0.4"`)) : '';
  return `${back.def}${rect(0, 0, w, bottom + 1, back.url)}${stars}${sun && open ? `${glow.def}${night ? '' : disc(x, y, w * (0.22 + light.gold * 0.25), glow.url)}${disc(x, y, w * (night ? 0.022 : 0.028), hex(mix(light.sun.colour, WHITE, 0.5)))}` : ''}${wisps}${clouds}`;
}

/** Rain or snow in front of everything; `time` lets it fall. */
export function falling(dice: Dice, light: Light, w: number, h: number, time = 0): string {
  if (light.sky === 'snow') return each(90, () => {
    const [x, y, r] = [dice.next() * w, dice.next() * h, dice.between(1.2, 5.5)];
    return disc((x + Math.sin(time * 1.4 + x) * 9 + w) % w, (y + time * 34 * r * 0.5) % h, r, '#fff', `opacity="${n(dice.between(0.45, 0.95))}"`);
  });
  if (light.sky === 'rain') return `<g stroke="#e4ecf4" stroke-width="1.4" opacity="0.32">${each(70, () => {
    const [x, y, long] = [dice.next() * w, (dice.next() * h + time * 900) % h, dice.between(14, 38)];
    return `<path d="M${n(x)} ${n(y)}l${n(-long * 0.16)} ${n(long)}"/>`;
  })}</g>`;
  return '';
}
