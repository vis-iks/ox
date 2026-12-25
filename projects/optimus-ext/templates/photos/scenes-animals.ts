import { disc, each, line, mix, moved, n, oval, rect, rgb, shape, hex, fade } from './draw';
import { deeper, grass, grassOf, leafOf, lighter } from './draw-things';
import { type Light, lampLight, skyOf } from './light';
import { water } from './scenes-coast';
import { inLamp } from './scenes-home';
import { blurred } from './scenes-near';
import type { Scene } from './view';

/** Pip: white with brown ears, one eye in a brown patch. The middle of the head is 0, 0, about 100 wide. */
function dogHead(light: Light, how: { readonly pant: boolean; readonly asleep?: boolean; readonly tongue: number }): string {
  const [white, brown, dark] = [light.on('#fbf6ec'), light.on('#a9683a'), light.on('#7c4726')];
  return shape('M-40-34C-70-46-88-18-82 24-80 44-62 50-54 34-48 12-44-4-34-16Z', dark) + shape('M40-34C70-46 88-18 82 24 80 44 62 50 54 34 48 12 44-4 34-16Z', dark)
    + shape('M0-60C36-60 54-38 52-6 51 16 38 26 32 44 26 62 12 70 0 70-12 70-26 62-32 44-38 26-51 16-52-6-54-38-36-60 0-60Z', brown)
    + shape('M-9-60C-6-30-12-14-26 4-38 22-34 58 0 70 34 58 38 22 26 4 12-14 6-30 9-60Z', white)
    + (how.asleep ? line('M-34-10q9 8 18 0M16-10q9 8 18 0', '#2a1a14', 4) : disc(-25, -11, 8.4, '#2a1a14') + disc(25, -11, 8.4, '#2a1a14') + disc(-22, -14, 2.8, '#fff') + disc(28, -14, 2.8, '#fff'))
    + (how.pant ? shape('M-19 42Q0 54 19 42 17 64 0 66-17 64-19 42Z', '#5a1f24') + shape(`M-10 50Q0 47 10 50L11 ${n(74 + how.tongue)}Q0 ${n(88 + how.tongue)}-11 ${n(74 + how.tongue)}Z`, light.on('#e8788a')) + line(`M0 52V${n(72 + how.tongue)}`, light.on('#c8566a'), 1.8) : line('M0 36V44M-19 43Q-8 53 0 44 8 53 19 43', '#3a241c', 3.4))
    + shape('M-15 17Q0 9 15 17 14 32 0 36-14 32-15 17Z', '#241815') + oval(-5, 19, 4, 2.2, '#fff', 'opacity="0.4"');
}

/** The dog, up close, on the grass, on the beach, or on the sofa. */
export const dog: Scene = (view) => {
  const { w, h, dice, light, month, time } = view;
  const kind = dice.whole(0, 3);
  const inside = kind === 3;
  const own: Light = inside ? { ...light, on: (colour, _far, lit = 1) => inLamp(light.dark, typeof colour === 'string' ? colour : hex(colour), lit) } : lampLight(light);
  const [white, brown] = [own.on('#fbf6ec'), own.on('#a9683a')];
  const size = Math.min(w, h) / dice.pick([260, 330, 400]);
  const [x, y] = [w * dice.between(0.4, 0.6), h * dice.between(0.42, 0.52)];
  const back = kind === 0 ? blurred(dice, light, w, h, [lighter(grassOf(month), 0.4), deeper(grassOf(month), 0.15), leafOf(dice, month), '#f6f0d0']) : kind === 1 ? blurred(dice, light, w, h, ['#a9cfe0', '#e3cd9f', '#7fb0bd', '#f4ead2']) : kind === 2 ? blurred(dice, light, w, h, ['#c9d6c0', deeper(grassOf(month), 0.3), '#8f9f6a', '#e8e2c4'])
    : rect(0, 0, w, h, own.on('#e4d8c6')) + rect(0, h * 0.2, w, h, own.on(dice.pick(['#3f6470', '#c08457', '#7d8f6a']))) + each(5, (at) => line(`M${n(w * at * 0.25)} ${n(h * 0.2)}q20 ${n(h * 0.4)} -8 ${n(h * 0.8)}`, '#000', 5, 'opacity="0.13"'));
  const tilt = dice.between(-13, 13) + Math.sin(time * 2.2) * 5;
  const tail = `<g transform="rotate(${n(Math.sin(time * 14) * 20)} 88 178)">${shape('M80 190C110 170 132 130 128 84 148 116 146 176 100 214Z', brown)}</g>`;
  const body = tail + shape('M-72 300C-92 190-62 92-34 58H34C62 92 96 190 78 300Z', white) + shape('M34 70C74 104 94 200 78 300H40C60 220 54 130 22 92Z', brown) + shape('M-30 58C-20 96 20 96 30 58L36 82C20 112-20 112-36 82Z', own.on('#c8453f')) + disc(0, 108, 9, own.on('#f0b632')) + line('M-24 300C-30 240-26 190-18 160M22 300C28 240 26 190 16 160', own.on('#d9cfbf'), 4);
  return back + moved(x, y, size, body + `<g transform="rotate(${n(tilt)} 0 60)">${dogHead(own, { pant: dice.chance(0.6), asleep: inside && dice.chance(0.4), tongue: Math.sin(time * 16) * 5 })}</g>`) + (inside ? '' : grass(dice, w, h + 8, light, kind === 1 ? '#b9b06a' : grassOf(month), h * 0.12, kind === 1 ? 16 : 54));
};

/** The dog at full speed, seen from the side. */
export const dogRun: Scene = (view) => {
  const { w, h, dice, light, month, time } = view;
  const sea = dice.chance(0.5);
  const horizon = h * dice.between(0.36, 0.5);
  const ground = sea ? '#e0c998' : grassOf(month);
  const [x, y, s] = [w * dice.between(0.4, 0.6), h * 0.74 - Math.abs(Math.sin(time * 8)) * 16, h * dice.between(0.0028, 0.0042)];
  const swing = time ? Math.sin(time * 16) * 26 : 0;
  const [white, brown] = [light.on('#fbf6ec'), light.on('#a9683a')];
  const leg = (px: number, turn: number, colour: string): string => `<g transform="translate(${px} -44) rotate(${n(turn)})">${line('M0 0 4 24 0 44', colour, 9)}</g>`;
  const splash = each(18, () => disc(x + dice.between(-90, 60) * s, h * 0.78 - dice.between(0, 46) * s, dice.between(2, 6), light.on(sea ? '#ffffff' : '#7a5f3f'), 'opacity="0.8"'));
  return skyOf(dice, light, w, horizon, time) + (sea ? water(view, horizon, h * 0.62) : each(16, (at) => disc((at / 15) * w, horizon + 6, h * dice.between(0.05, 0.11), light.on(leafOf(dice, month), 0.4)))) + rect(0, sea ? h * 0.61 : horizon + 10, w, h, light.on(ground)) + each(60, () => oval(dice.next() * w, dice.between(0.66, 1) * h, dice.between(6, 26), 2, light.on(dice.chance(0.5) ? lighter(ground, 0.2) : deeper(ground, 0.12)), 'opacity="0.5"')) + oval(x, h * 0.785, 78 * s, 8 * s, '#000', 'opacity="0.22"')
    + moved(x, y, s, leg(-44, 48 + swing, brown) + leg(40, -52 - swing, light.on('#ddd3c3')) + `<g transform="rotate(${n(Math.sin(time * 14) * 14)} -58 -70)">${shape('M-56-76C-78-84-96-104-92-124-78-112-62-96-48-82Z', brown)}</g>` + shape('M-60-78C-40-92 30-88 56-92 74-84 70-58 54-48 20-40-20-34-48-42-66-46-70-66-60-78Z', white) + shape('M-60-78C-40-92-10-88 0-84-6-62-26-44-50-44-66-48-70-66-60-78Z', brown) + leg(-34, 64 + swing, white) + leg(48, -66 - swing, white) + moved(82, -100, 0.42, `<g transform="rotate(14)">${shape('M-30-30C-86-52-104-24-96 10-70 6-44-2-30-10Z', light.on('#7c4726'))}${shape('M-44-30C-20-62 40-52 66-22 88-14 104 2 98 16 80 30 40 34 10 36-26 34-52 6-44-30Z', brown)}${shape('M10-46C40-44 84-18 98 4 98 26 60 34 26 34 34 10 30-16 10-46Z', white)}${disc(28, -14, 8, '#2a1a14')}${oval(96, 4, 11, 9, '#241815')}${shape('M40 32Q62 54 84 38L74 24Z', light.on('#e8788a'))}</g>`) + shape('M50-96 70-76 62-66 42-84Z', light.on('#c8453f'))) + splash + (sea ? '' : grass(dice, w, h + 6, light, ground, h * 0.09, 50));
};

/** The cat of the neighbours, who thinks it lives here. */
export const cat: Scene = (view) => {
  const { w, h, dice, light, time } = view;
  const on = (colour: string, more = 1): string => inLamp(light.dark, colour, more);
  const [fur, stripe, belly] = [on('#8f8478'), on('#5a5149'), on('#efe8dc')];
  const size = Math.min(w, h) / dice.pick([230, 300]);
  const [x, y] = [w * dice.between(0.4, 0.6), h * 0.42];
  const cloth = dice.pick(['#d9c2a4', '#7f949c', '#c8776a', '#a9b89a']);
  const ear = Math.sin(time * 5) > 0.9 ? 8 : 0;
  const eyes = dice.chance(0.3) ? line('M-32-2q10 7 20 0M12-2q10 7 20 0', '#2a221c', 3.6) : each(2, (at) => oval(at ? 22 : -22, -3, 11, 10, light.on('#c9b84a', 0, 1.1)) + oval(at ? 22 : -22, -3, light.dark > 0.3 ? 6.4 : 2.6, 9, '#15110f') + disc(at ? 25 : -19, -7, 2.4, '#fff'));
  return rect(0, 0, w, h, on('#e6dccd')) + rect(0, h * 0.52, w, h, on(cloth)) + each(16, () => line(`M${n(dice.next() * w)} ${n(dice.between(0.56, 1) * h)}q${n(dice.between(-50, 50))} 30 ${n(dice.between(40, 140))} ${n(dice.between(10, 50))}`, on(deeper(cloth, 0.16)), 6, 'opacity="0.5"'))
    + moved(x, y, size, oval(10, 190, 150, 20, '#000', 'opacity="0.18"') + shape('M-60 200C-86 120-58 62-34 44H40C96 60 150 130 142 200Z', fur) + each(5, (at) => line(`M${n(40 + at * 20)} ${n(70 + at * 19)}q18 26 4 54`, stripe, 8, 'opacity="0.7"')) + shape('M-34 50C-44 110-34 160-20 200H24C34 150 36 100 34 50Z', belly) + line('M138 190C190 180 190 130 160 122', fur, 20) + line('M162 122q6 2 10 8', stripe, 20)
      + shape(`M-50-22-58-74 ${-ear}-20-20-48ZM50-22 58-74 20-48Z`.replace(` ${-ear}-20`, ''), fur) + shape('M-46-34-51-62-30-46ZM46-34 51-62 30-46Z', on('#d99a92')) + shape('M0-56C40-56 60-30 58 0 56 32 32 48 0 48-32 48-56 32-58 0-60-30-40-56 0-56Z', fur) + line('M-14-54-10-34M0-56V-32M14-54 10-34M-56-4-40 0M-54 12-38 12M56-4 40 0M54 12 38 12', stripe, 5) + shape('M0 6C20 4 32 20 26 36 12 50-12 50-26 36-32 20-20 4 0 6Z', belly) + eyes + shape('M-7 13H7L0 21Z', on('#d98a86')) + line('M0 21V27M-11 31Q-4 34 0 27 4 34 11 31', '#4a3a34', 2.4) + line('M-24 22-70 14M-24 28-70 32M24 22 70 14M24 28 70 32', '#ffffff', 1.4, 'opacity="0.8"'));
};

/** Ducks on a pond. */
export const ducks: Scene = (view) => {
  const { w, h, dice, light, time } = view;
  const duck = (x: number, y: number, s: number, green: boolean, flip: boolean): string => moved(x, y, s, `<g${flip ? ' transform="scale(-1 1)"' : ''}>${oval(0, 13, 66, 7, light.on('#1d3b3f'), 'opacity="0.45"')}${shape('M-62-16C-50-4-52 14-30 16H28C52 14 58-8 44-22 20-32-20-26-62-16Z', light.on(green ? '#a79c8c' : '#9a7a52'))}${shape('M-30-18C0-30 28-20 26-4 6 8-20 2-30-18Z', light.on(green ? '#7d7264' : '#7a5c38'))}${shape('M26-20C22-44 26-62 44-64 62-64 66-46 58-34 54-26 54-14 46-8Z', light.on(green ? '#2f6b4a' : '#8a6a44'))}${shape('M62-54 84-48 62-42Z', light.on('#e0a83a'))}${disc(50, -52, 3, '#14100e')}${green ? line('M30-22Q42-16 53-24', light.on('#ffffff'), 5) : ''}</g>`);
  const many = dice.whole(2, 6);
  return `<g transform="translate(0 ${n(-h * 0.02)})">${water({ ...view, light: { ...light, sky: 'grey' } }, -4, h * 1.04, '#4f7f6a')}</g>` + each(9, () => { const [x, y, r] = [dice.next() * w, dice.next() * h, dice.between(16, 44)]; return oval(x, y, r, r * 0.42, light.on('#6d9a4a')) + shape(`M${n(x)} ${n(y)}l${n(r)} ${n(-r * 0.12)}v${n(r * 0.24)}Z`, light.on('#4f7f6a')); }) + each(many, (at) => { const deep = (at + 0.6) / many; const s = (h / 560) * (0.5 + deep * 0.8); const [x, y] = [w * dice.between(0.14, 0.86) + time * 12, h * (0.2 + deep * 0.66)]; return each(3, (ring) => oval(x, y + 12 * s, (74 + ring * 26) * s, (13 + ring * 8) * s, 'none', 'stroke="#ffffff" stroke-width="2" opacity="0.24"')) + duck(x, y, s, dice.chance(0.5), dice.chance(0.5)); });
};

/** Fish behind glass, and somebody small in front of it. */
export const aquarium: Scene = ({ w, h, dice, time, who }) => {
  const back = fade([[0, '#4fc4dc'], [0.5, '#1c7fae'], [1, '#0b3a63']]);
  const fish = (x: number, y: number, s: number, colour: string, flip: boolean): string => moved(x, y, s, `<g${flip ? ' transform="scale(-1 1)"' : ''}>${shape('M-44 0-70-24V24Z', deeper(colour, 0.15))}${shape('M-50 0C-30-32 20-34 48 0 20 34-30 32-50 0Z', colour)}${shape('M-6-26Q4 0-6 26 12 24 16 0 12-24-6-26Z', '#fff', 'opacity="0.75"')}${disc(31, -6, 5, '#fff')}${disc(32, -6, 2.8, '#111')}</g>`);
  const weed = each(9, (at) => { const x = (at / 8) * w; return line(`M${n(x)} ${h}q${n(24 + Math.sin(time + at) * 14)} ${n(-h * 0.12)} 0 ${n(-h * 0.22)}t${n(Math.sin(time + at) * 20)} ${n(-h * 0.2)}`, dice.pick(['#2f8a6a', '#4fae6a', '#c85a7a', '#e08a4a']), dice.between(8, 17)); });
  const kid = who.length ? who.map(({ looks, age }, at) => { const [x, r] = [w * (0.36 + at * 0.26), h * (0.09 + Math.min(age, 16) * 0.002)]; return shape(`M${n(x - r * 2)} ${h}Q${n(x - r * 1.9)} ${n(h - r * 2.1)} ${n(x)} ${n(h - r * 2.2)}T${n(x + r * 2)} ${h}Z`, '#0c1a2a') + disc(x, h - r * 3.1, r, hex(mix(rgb(looks.hair), rgb('#0b1c30'), 0.55))) + (looks.cut === 'pigtails' ? disc(x - r, h - r * 2.7, r * 0.42, '#1a2430') + disc(x + r, h - r * 2.7, r * 0.42, '#1a2430') : ''); }).join('') : '';
  return back.def + rect(0, 0, w, h, back.url) + each(6, (at) => shape(`M${n(w * at * 0.18)} -10h${n(w * 0.05)}l${n(w * 0.13)} ${n(h * 0.9)}h${n(-w * 0.12)}Z`, '#dffaff', 'opacity="0.1"')) + each(40, () => disc(dice.next() * w, (dice.next() * h - time * 50 + h * 9) % h, dice.between(2, 7), 'none', 'stroke="#e8fbff" stroke-width="1.6" opacity="0.6"')) + weed + each(dice.whole(8, 14), () => { const flip = dice.chance(0.5); return fish(((dice.next() * w + (flip ? -1 : 1) * time * 34) % (w * 1.1) + w * 1.1) % (w * 1.1), dice.between(0.08, 0.8) * h, h * dice.between(0.0006, 0.0018), dice.pick(['#ff8a2b', '#ffd23c', '#ff5a6a', '#8fe0ff', '#b48cff', '#f4f4f4']), flip); }) + kid;
};
