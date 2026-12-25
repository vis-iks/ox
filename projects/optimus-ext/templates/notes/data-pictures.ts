import { type Draft, draft } from './draft';

const INK = '#2b3a45';
const RED = '#b4512c';
/** A drawing on paper, so it looks the same on a light and on a dark page. */
const sheet = (width: number, height: number, inside: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" font-family="Georgia, serif" font-size="15"><rect width="${width}" height="${height}" fill="#f8f4ea" stroke="none"/>${inside}</svg>`)}`;
const line = (points: string, more = ''): string => `<path d="${points}" ${more}/>`;
const word = (x: number, y: number, text: string, more = ''): string => `<text x="${x}" y="${y}" ${more.includes('fill="') ? '' : `fill="${INK}"`} stroke="none" ${more}>${text}</text>`;
const THIN = 'stroke-width="1"';
const FAINT = `stroke-width="1" stroke="${INK}" stroke-opacity="0.35"`;

/** One plank edge of the side view: `part` is 0 at the deck and 1 at the keel. */
const plank = (part: number): string => {
  const at = (deck: number, keel: number) => Math.round(deck + (keel - deck) * part);
  return `M${at(92, 196)} ${at(150, 236)} C${at(300, 330)} ${at(176, 282)} ${at(560, 540)} ${at(172, 286)} ${at(862, 716)} ${at(112, 252)}`;
};
const lines = [
  // The water, the stations and the measure under it.
  ...[0, 1, 2, 3, 4, 5, 6].map((at) => line(`M${170 + at * 100} 92V340`, FAINT) + word(166 + at * 100, 360, String(at), 'font-size="13" fill-opacity="0.7"')),
  line('M40 212H920', `stroke="${RED}" stroke-width="1.5"`) + word(884, 205, 'WL', `fill="${RED}" font-size="13"`),
  line('M92 150 C300 176 560 172 862 112 C838 176 790 224 716 252 C650 296 600 322 540 330 L300 330 L236 326 L196 236 L92 150Z', 'fill="#fffdf6"'),
  ...[0.14, 0.28, 0.42, 0.56, 0.7, 0.85].map((part) => line(plank(part), THIN)),
  line('M196 236 C330 282 540 286 716 252', 'stroke-width="1.5"'),
  line('M300 330 L540 330 C580 326 610 316 640 300 L322 296Z', `fill="${INK}" fill-opacity="0.18" ${THIN}`),
  line('M92 150 L62 140 L206 326 L236 326 L196 236Z', 'fill="#efe6d2"'),
  line('M62 140 L70 128 L176 136', 'stroke-width="3"'),
  // The cabin, the mast and the rig as far as it fits.
  line('M330 164 L352 132 L560 126 L598 152', 'fill="#fffdf6"') + [400, 440, 480, 520].map((x) => `<rect x="${x}" y="138" width="22" height="9" rx="3" ${THIN}/>`).join(''),
  line('M536 126 V20', 'stroke-width="4"') + line('M536 26 L858 112 M536 26 L100 150', FAINT) + line('M530 108 L170 118', 'stroke-width="3"'),
  word(40, 40, 'ZWALUW', 'font-size="22" letter-spacing="4"') + word(40, 62, '7.68 × 2.20 × 1.20 m, larch on oak', 'font-size="14" font-style="italic"'),
  line('M92 384 H862 M92 378 V390 M862 378 V390', THIN) + word(452, 404, '7.68', 'font-size="14"'),
  line('M890 212 V330 M884 212 H896 M884 330 H896', THIN) + word(900, 276, '1.20', 'font-size="14"'),
].join('');

const scarf = [
  line('M40 96 H460 L300 156 H40Z', 'fill="#ecd9b3"') + line('M470 96 H760 V156 H310Z', 'fill="#e3c894"'),
  ...[108, 121, 133, 146].map((y) => line(`M52 ${y} C160 ${y - 5} 220 ${y + 4} ${Math.round(440 - (y - 96) * 2.6)} ${y}`, FAINT) + line(`M${Math.round(490 - (y - 96) * 2.6)} ${y} C560 ${y - 4} 660 ${y + 5} 748 ${y}`, FAINT)),
  line('M465 90 L305 162', `stroke="${RED}" stroke-width="2.5" stroke-dasharray="7 5"`),
  line('M305 196 H465 M305 190 V202 M465 190 V202', THIN) + word(338, 220, '8 × thickness', 'font-style="italic"'),
  line('M784 96 V156 M778 96 H790 M778 156 H790', THIN) + word(796, 131, '1'),
  word(40, 50, 'Scarf, 1:8', 'font-size="20"') + word(520, 60, 'glue', `fill="${RED}"`) + line('M516 58 L474 84', `stroke="${RED}" stroke-width="1"`),
].join('');

const rivet = [
  line('M60 70 H330 V120 H60Z', 'fill="#ecd9b3"') + line('M190 122 H460 V172 H190Z', 'fill="#e3c894"'),
  ...[84, 98, 110].map((y) => line(`M70 ${y} C150 ${y - 4} 250 ${y + 4} 322 ${y}`, FAINT)),
  ...[136, 150, 162].map((y) => line(`M200 ${y} C290 ${y + 4} 380 ${y - 4} 450 ${y}`, FAINT)),
  line('M255 66 H267 V182 H255Z', 'fill="#c9794a"') + line('M246 62 H276 V69 H246Z', 'fill="#c9794a"'),
  line('M240 173 C246 186 276 186 282 173Z', 'fill="#dd9566"') + line('M253 182 H269 L265 189 H257Z', 'fill="#c9794a"'),
  word(300, 56, 'head, just under the wood', 'font-style="italic"') + line('M296 54 L279 62', THIN),
  word(300, 208, 'rove, hollow side down', 'font-style="italic"') + line('M296 203 L284 184', THIN),
  word(60, 40, 'Rivet in a lap', 'font-size="20"'),
].join('');

const point = (x: number, y: number, name: string, color = INK): string => `<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="none"/>${word(x + 12, y + 5, name, `font-weight="bold" fill="${color}"`)}`;
const midship = [
  line('M40 190 H560', `stroke="${RED}" stroke-width="1.5"`),
  line('M170 110 L176 168 C196 226 250 250 286 262 V322 Q288 330 300 330 T314 322 V262 C350 250 404 226 424 168 L430 110 Q300 88 170 110Z', 'fill="#fffdf6"'),
  line('M286 292 H314 V322 Q312 330 300 330 T286 322Z', `fill="${INK}" fill-opacity="0.55" stroke="none"`),
  line('M300 40 V336', 'stroke-width="1" stroke-dasharray="8 6"'),
  point(300, 222, 'B') + point(300, 172, 'G', RED) + point(300, 74, 'M') + point(300, 330, 'K'),
  word(40, 46, 'Midship section', 'font-size="20"') + line('M470 330 V172 M464 330 H476 M464 172 H476', THIN) + word(482, 256, 'KG') + line('M514 172 V74 M508 74 H520', THIN) + word(526, 128, 'GM', `fill="${RED}"`),
].join('');

const picture = (name: string, made: number, text: string): Draft => draft(`Drawings/${name}.svg`, made, made, text, 'picture');
export const PICTURES: readonly Draft[] = [
  picture('Lines of Zwaluw', 398, sheet(960, 420, lines)),
  picture('Scarf joint', 300, sheet(840, 250, scarf)),
  picture('Rivet', 270, sheet(560, 240, rivet)),
  picture('Midship section', 74, sheet(600, 360, midship)),
];
