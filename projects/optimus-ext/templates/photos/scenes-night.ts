import { bust } from './draw-face';
import { disc, each, fade, hex, hills, line, mix, moved, n, oval, poly, rect, rgb, shape, twice, type Dice } from './draw';
import { pine } from './draw-things';
import { type Light, skyOf } from './light';
import { poseOf } from './scenes-people';
import { type Scene, type Someone, people } from './view';

/** Heads, arms and phones between you and the stage. */
function crowd(dice: Dice, w: number, h: number, time: number): string {
  return each(2, (row) => each(15, (at) => {
    const [x, y, r] = [((at + dice.between(0.1, 0.9)) / 15) * w * 1.06 - w * 0.03, h * (0.84 + row * 0.1) + dice.between(-14, 14) + Math.sin(time * 7 + at) * 5, h * dice.between(0.036, 0.05) * (1 + row * 0.35)];
    const ink = row ? '#07070c' : '#12111c';
    const arm = dice.chance(0.4) ? line(`M${n(x + r)} ${n(y + r * 2)}L${n(x + r * 1.6)} ${n(y - r * 0.6)}L${n(x + r * dice.between(1, 2.2))} ${n(y - r * 3)}`, ink, r * 0.6) + (dice.chance(0.4) ? rect(x + r * 0.7, y - r * 4, r * 1.15, r * 0.75, '#dff0ff', 'rx="3"') : disc(x + r * 1.6, y - r * 3.1, r * 0.4, ink)) : '';
    return arm + disc(x, y, r, ink) + shape(`M${n(x - r * 2)} ${n(h + 10)}Q${n(x - r * 1.9)} ${n(y + r * 0.9)} ${n(x)} ${n(y + r * 0.8)}T${n(x + r * 2)} ${n(h + 10)}Z`, ink);
  }));
}

/** A band on a stage, beams of light, and the crowd in front of you. */
export const concert: Scene = ({ w, h, dice, time }) => {
  const [a, b] = dice.pick([['#ff3d81', '#4d5dff'], ['#ff8a2b', '#d9264a'], ['#21d4c0', '#7a3cff'], ['#ffd23c', '#ff4b5c'], ['#5aa9ff', '#c44bff']]);
  const glow = fade([[0, a, 0.75], [0.5, b, 0.35], [1, '#0a0a14', 0]], { round: true, at: 'cx="0.5" cy="0.62" r="0.7"' });
  const floor = h * dice.between(0.66, 0.74);
  const ray = [a, b, '#ffffff'].map((colour) => fade([[0, colour, 0.6], [1, colour, 0]]));
  const beams = each(9, (at) => { const x = w * (0.08 + at * 0.105); const swing = Math.sin(time * 1.2 + at * 1.3 + dice.next()) * w * 0.17 + (at - 4) * -w * 0.02; return shape(`M${n(x - 5)} ${n(h * 0.07)}h10L${n(x + swing + w * 0.07)} ${n(h * 0.86)}h${n(-w * 0.12)}Z`, ray[at % 3].url) + disc(x, h * 0.065, 8, '#ffffff') + disc(x, h * 0.065, 22, at % 2 ? a : b, 'opacity="0.55"'); });
  const player = (x: number, s: number, kind: number): string => moved(x, floor, s, shape('M-7 0-9-46Q-20-56-15-84-8-94 0-94 8-94 15-84 20-56 9-46L8 0H2L0-40-2 0Z', '#0b0a12') + disc(0, -106, 11, '#0b0a12') + (kind === 0 ? line('M-14-76 6-60 30-72', '#0b0a12', 6) + shape('M-24-56-2-70 14-56-10-42Z', '#0b0a12') + line('M4-62 46-84', '#0b0a12', 4) : kind === 1 ? line('M12-80 22-98 8-106M16-104H26', '#0b0a12', 5) + line('M24-110V0', '#0b0a12', 2) : line('M-14-78-34-60M14-78 34-60', '#0b0a12', 6) + rect(-52, -58, 104, 9, '#0b0a12') + line('M-40-50-46 0M40-50 46 0', '#0b0a12', 3)));
  const bits = dice.chance(0.4) ? each(60, () => { const [x, y] = [dice.next() * w, (dice.next() * h * 0.8 + time * 50) % (h * 0.8)]; return rect(x, y, 7, 4, dice.pick([a, b, '#ffffff', '#ffd23c']), `transform="rotate(${dice.whole(0, 180)} ${n(x)} ${n(y)})" opacity="0.85"`); }) : '';
  return glow.def + ray.map(({ def }) => def).join('') + rect(0, 0, w, h, '#0a0a14') + rect(0, 0, w, h, glow.url) + rect(0, h * 0.04, w, 9, '#1b1a26') + each(20, (at) => line(`M${n((at / 20) * w)} ${n(h * 0.04)}l${n(w / 40)} 9l${n(w / 40)} -9`, '#2b2a3a', 1.7)) + rect(w * 0.14, h * 0.2, w * 0.72, floor - h * 0.24, b, 'opacity="0.16"') + beams + rect(0, floor, w, h * 0.06, '#0d0c15') + player(w * 0.5, h * 0.0024, 1) + player(w * 0.27, h * 0.0022, 0) + player(w * 0.72, h * 0.0022, dice.whole(0, 2)) + bits + crowd(dice, w, h, time);
};

/** Fireworks over water or roofs. */
export const fireworks: Scene = ({ w, h, dice, light, time }) => {
  const foot = h * dice.between(0.74, 0.82);
  const burst = (at: number): string => {
    const [x, y, size, start] = [w * dice.between(0.12, 0.88), h * dice.between(0.12, 0.48), h * dice.between(0.14, 0.3), dice.between(0, 2.4)];
    const colour = dice.pick(['#ffd45c', '#ff6b6b', '#7fd8ff', '#c79bff', '#8dffb0', '#ffb3e0']);
    const age = time ? ((time + start + at * 0.5) % 2.6) / 1.5 : dice.between(0.65, 1);
    if (age > 1.35) return '';
    const open = Math.min(1, age) ** 0.5;
    const many = dice.whole(16, 28);
    return `<g opacity="${n(age > 1 ? 0.4 : 1)}">${disc(x, y, size * 0.6 * open, colour, 'opacity="0.13"')}${each(many, (ray) => { const turn = (ray / many) * 6.283; const long = size * open * dice.between(0.8, 1.08); const [dx, dy] = [Math.cos(turn), Math.sin(turn)]; return line(`M${n(x + dx * long * 0.35)} ${n(y + dy * long * 0.35)}Q${n(x + dx * long * 0.75)} ${n(y + dy * long * 0.75)} ${n(x + dx * long)} ${n(y + dy * long + size * 0.12 * open)}`, colour, 2.4, 'opacity="0.8"') + disc(x + dx * long, y + dy * long + size * 0.12 * open, 3.2, '#fff8e4'); })}</g>`;
  };
  const bursts = twice(each(dice.whole(2, 5), burst));
  const town = each(18, (at) => { const [wide, tall] = [w / 17, h * dice.between(0.03, 0.12)]; const x = (at / 18) * w; return rect(x, foot - tall, wide + 1, tall + 2, '#0a0e1c') + each(3, () => rect(x + dice.between(0.1, 0.8) * wide, foot - dice.between(0.2, 0.85) * tall, 5, 6, '#ffcf7a', 'opacity="0.8"')); });
  return skyOf(dice, light, w, foot, 0, false) + bursts.first + town + rect(0, foot, w, h - foot, '#0b1224') + bursts.again(`transform="translate(0 ${n(foot * 2)}) scale(1 -1)" opacity="0.26"`) + each(26, () => { const y = dice.between(foot, h); return line(`M${n(dice.next() * w)} ${n(y)}h${n(dice.between(20, 90))}`, dice.pick(['#ffd45c', '#7fd8ff', '#ff9d8a']), 2, 'opacity="0.35"'); });
};

/** Stars, sometimes with the green light of the north. */
export const stars: Scene = (view) => {
  const { w, h, dice, light, time, who } = view;
  const foot = h * dice.between(0.7, 0.8);
  const north = dice.chance(0.5);
  const back = fade([[0, '#050914'], [0.6, north ? '#0d2a35' : '#141d3e'], [1, north ? '#1d4a4a' : '#3a3560']]);
  const veil = [fade([[0, '#4dffb0', 0], [0.7, '#4dffb0', 0.42], [1, '#8dffd0', 0]]), fade([[0, '#a26bff', 0], [0.7, '#59e6b8', 0.3], [1, '#59e6b8', 0]])];
  // A curtain of thin strips that hang from a wave: the edges disappear because each is a little weaker than the one before.
  const curtain = (at: number): string => {
    const [from, wide, start, tall] = [w * dice.between(-0.1, 0.35), w * dice.between(0.55, 0.85), dice.between(0, 6), h * dice.between(0.3, 0.46)];
    return each(54, (strip) => { const share = strip / 53; const top = h * 0.12 + Math.sin(start + share * 5 + time * 0.5) * h * 0.07 + at * h * 0.05; const long = tall * (0.7 + 0.3 * Math.sin(start * 2 + share * 11 + time * 0.8)); return rect(from + share * wide + Math.sin(share * 8 + start) * 14, top, wide / 42, long, veil[at % 2].url, `opacity="${n(Math.sin(share * Math.PI) * (0.6 + 0.4 * Math.sin(start + share * 23 + time)))}"`); });
  };
  const lights = north ? each(3, curtain) : each(90, () => { const at = dice.next(); return disc(w * at + dice.between(-0.09, 0.09) * w, h * (0.08 + at * 0.5) + dice.between(-0.08, 0.08) * h, dice.between(0.5, 1.4), '#dfe6ff', 'opacity="0.5"'); });
  const glow = fade([[0, '#ffb860', 0.4], [1, '#ffb860', 0]], { round: true });
  const ridge = hills(dice, w, h, foot, h * 0.12, 0.1, 5);
  return back.def + glow.def + veil.map(({ def }) => def).join('') + rect(0, 0, w, h, back.url) + each(130, () => disc(dice.next() * w, dice.next() * foot, dice.between(0.5, 2.2), '#ffffff', `opacity="${n(dice.between(0.3, 1))}"`)) + lights + shape(ridge.d, '#070b14') + each(12, () => { const x = dice.next() * w; return pine(x, h * dice.between(0.86, 0.98), h * dice.between(0.16, 0.34), { ...light, on: () => '#05080f' }, '#05080f'); })
    + (dice.chance(0.5) ? moved(w * dice.between(0.3, 0.7), h * 0.9, h * 0.0018, shape('M-64 0 0-74 64 0Z', '#e8973c') + shape('M-64 0 0-74 6 0Z', '#ffc163') + shape('M-12 0 4-46 20 0Z', '#5c3215') + disc(0, -20, 130, glow.url)) : '') + (who.length ? people({ ...view, light: { ...light, on: (colour) => hex(mix(rgb(typeof colour === 'string' ? colour : hex(colour)), rgb('#0a1020'), 0.62)) } }, w * 0.5, h * 0.97, h * 0.3, { behind: true, warm: true }) : '');
};

/** A cake with a candle for each year, and who blows them out. */
export const birthday: Scene = (view) => {
  const { w, h, dice, light, time, who, faces } = view;
  const lamp: Light = { ...light, on: (colour, _far = 0, lit = 1) => hex(mix(rgb(typeof colour === 'string' ? colour : hex(colour)), rgb('#e08a3a'), 0.16).map((part) => part * 0.88 * lit) as unknown as [number, number, number]) };
  const back = fade([[0, '#2a1a1e'], [1, '#5a3324']]);
  const spots = each(22, () => disc(dice.next() * w, dice.next() * h * 0.7, dice.between(0.02, 0.07) * h, dice.pick(['#ffbf6a', '#ff8a5a', '#ffe2a8', '#d96a8a', '#6ab0c8']), `opacity="${n(dice.between(0.15, 0.5))}"`));
  const flags = line(`M0 ${n(h * 0.06)}Q${n(w * 0.5)} ${n(h * 0.2)} ${w} ${n(h * 0.05)}`, '#f3e4c8', 2) + each(11, (at) => { const x = (at + 0.5) / 11; const y = h * (0.06 + x * (1 - x) * 0.29); return shape(`M${n(x * w - 22)} ${n(y)}h44l-22 42Z`, lamp.on(['#e2574a', '#f0b632', '#4f9c8f', '#5a7fc0', '#e8829a'][at % 5])); });
  const child: Someone | undefined = who[0];
  const guests = who.slice(0, 3).map((own, at, all) => { const s = Math.min(h * 0.0029, w * 0.0026) * (own.age < 13 ? 0.9 : 1); const x = w * (all.length === 1 ? 0.5 : 0.5 + (at === 0 ? 0 : at === 1 ? -0.3 : 0.3)); const y = h * (at === 0 ? 0.4 : 0.33); faces.push({ id: own.id, x: (x - 58 * s) / w, y: (y - 72 * s) / h, w: (116 * s) / w, h: (142 * s) / h }); return { at, drawing: moved(x, y, s, bust(own.looks, { ...poseOf(dice, own, view), mood: dice.pick(['laugh', 'smile']), hat: dice.chance(0.6) ? 'party' : undefined, scarf: undefined, shades: false }, lamp, dice)) }; }).sort((a, b) => b.at - a.at).map(({ drawing }) => drawing).join('');
  const many = child && child.age >= 1 && child.age < 13 ? Math.round(child.age) : dice.whole(5, 9);
  const [x, y, r] = [w * 0.5, h * 0.87, Math.min(w * 0.25, h * 0.27)];
  const icing = dice.pick(['#f6d9de', '#fbf3e2', '#cfe6df', '#8a5236']);
  const cake = oval(x, y + r * 0.44, r * 1.3, r * 0.2, lamp.on('#f1ece2')) + rect(x - r, y - r * 0.24, r * 2, r * 0.62, lamp.on(icing, 0, 0.94)) + oval(x, y + r * 0.38, r, r * 0.17, lamp.on(icing, 0, 0.9)) + rect(x - r, y + r * 0.02, r * 2, r * 0.08, lamp.on('#d9566b')) + oval(x, y - r * 0.24, r, r * 0.18, lamp.on(icing, 0, 1.1)) + each(9, (at) => shape(`M${n(x - r + (at / 9) * r * 2)} ${n(y - r * 0.23)}h${n((r * 2) / 9)}v${n(r * 0.1)}a${n(r / 9)} ${n(r / 9)} 0 0 1 ${n(-(r * 2) / 9)} 0Z`, lamp.on(icing, 0, 1.1))) + each(13, (at) => disc(x + Math.cos((at / 13) * 6.28) * r * 0.86, y - r * 0.25 + Math.sin((at / 13) * 6.28) * r * 0.14, r * 0.05, lamp.on('#c8313a')));
  const candles = each(many, (at) => { const turn = (at / many) * 6.28 + 0.3; const [cx, cy] = [x + Math.cos(turn) * r * 0.6, y - r * 0.25 + Math.sin(turn) * r * 0.09]; const flick = Math.sin(time * 13 + at * 2) * 2.4; return rect(cx - 3.4, cy - r * 0.34, 7, r * 0.34, ['#f7f1e4', '#8fc4d8', '#f3b04a', '#e8829a'][at % 4], 'rx="2"') + disc(cx, cy - r * 0.44, r * 0.17, '#ffcf6a', 'opacity="0.22"') + shape(`M${n(cx + flick)} ${n(cy - r * 0.56)}Q${n(cx + 7)} ${n(cy - r * 0.42)} ${n(cx)} ${n(cy - r * 0.36)}Q${n(cx - 7)} ${n(cy - r * 0.42)} ${n(cx + flick)} ${n(cy - r * 0.56)}Z`, '#ffe9a6'); });
  const warm = fade([[0, '#ffc46a', 0.38], [1, '#ffc46a', 0]], { round: true });
  return back.def + warm.def + rect(0, 0, w, h, back.url) + spots + flags + guests + rect(0, h * 0.88, w, h * 0.12, '#6b3f28') + shape(poly([[0, h * 0.88], [w, h * 0.88], [w, h * 0.89], [0, h * 0.89]]), '#a9663f') + cake + candles + disc(x, y - r * 0.4, r * 2.1, warm.url);
};
