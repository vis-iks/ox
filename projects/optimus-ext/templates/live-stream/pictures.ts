import type { Scene } from './model';

const uri = (width: number, height: number, inner: string): string => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`)}`;

type Move = (attribute: string, values: string, seconds: number) => string;
/** What stands on the table, per kind of stream, in a box of 260 by 200. */
const PROPS: Readonly<Record<Scene, (hue: number, move: Move) => string>> = {
  craft: (h, move) => `<ellipse cx="130" cy="170" rx="96" ry="18" fill="hsl(${h} 25% 30%)"/><path d="M70 100h120c0 40-22 66-60 66s-60-26-60-66Z" fill="hsl(${h} 60% 62%)"/><ellipse cx="130" cy="100" rx="60" ry="14" fill="hsl(${h} 55% 48%)"/><path d="M84 128q46 18 92 0" fill="none" stroke="hsl(${h} 70% 78%)" stroke-width="4">${move('d', 'M84 128q46 18 92 0;M80 118q50 20 100 0;M84 128q46 18 92 0', 3)}</path>`,
  music: (h, move) => `<rect x="10" y="90" width="240" height="80" rx="8" fill="hsl(${h} 30% 20%)"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${20 + i * 24.5}" y="112" width="22" height="50" rx="3" fill="hsl(${h + 40} 30% 92%)">${move('fill', `hsl(${h + 40} 30% 92%);hsl(${h + i * 24} 85% 68%);hsl(${h + 40} 30% 92%)`, 1.2 + (i % 4) * 0.5)}</rect>`).join('')}${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${40 + i * 32}" y="${50 - i * 3}" width="14" height="30" rx="4" fill="hsl(${h + 20} 80% 66%)">${move('height', `30;${12 + i * 4};30`, 0.8 + i * 0.13)}</rect>`).join('')}`,
  board: (h, move) => `<path d="M30 170 70 70h120l40 100Z" fill="hsl(${h} 30% 76%)"/>${[0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3].map((column) => ((row + column) % 2 ? `<path d="M${70 - row * 10 + column * (30 + row * 5)} ${70 + row * 25}h${30 + row * 5}l${2 + column} 25h-${35 + row * 5}Z" fill="hsl(${h} 35% 34%)"/>` : ''))).join('')}<circle cx="110" cy="98" r="12" fill="hsl(${h + 180} 60% 60%)">${move('cx', '110;150;150;110', 6)}</circle><circle cx="170" cy="130" r="14" fill="hsl(${h} 20% 14%)"/>`,
  cooking: (h, move) => `<rect x="50" y="90" width="160" height="80" rx="14" fill="hsl(${h} 12% 74%)"/><rect x="40" y="82" width="180" height="16" rx="8" fill="hsl(${h} 14% 58%)"/><rect x="16" y="112" width="40" height="12" rx="6" fill="hsl(${h} 20% 30%)"/>${[90, 130, 170].map((x, i) => `<path d="M${x} 70q-12-16 0-30t0-30" fill="none" stroke="hsl(${h} 40% 92%)" stroke-width="6" stroke-linecap="round" opacity=".6">${move('opacity', '.1;.7;.1', 2 + i * 0.6)}</path>`).join('')}`,
  code: (h, move) => `<rect x="10" y="10" width="240" height="160" rx="10" fill="hsl(${h} 30% 12%)"/>${[90, 150, 120, 60, 170, 100].map((width, i) => `<rect x="${26 + (i % 3) * 14}" y="${28 + i * 22}" width="${width}" height="8" rx="4" fill="hsl(${h + i * 40} 60% 66%)">${move('width', `0;${width};${width}`, 5 + i)}</rect>`).join('')}`,
  travel: (h, move) => `<path d="M0 180 110 60h40l110 120Z" fill="hsl(${h} 12% 34%)"/><path d="M70 180 124 60M190 180 136 60" stroke="hsl(${h} 10% 80%)" stroke-width="5"/>${[0, 1, 2, 3].map((i) => `<path d="M${110 - i * 22} ${84 + i * 26}h${40 + i * 44}" stroke="hsl(${h} 25% 22%)" stroke-width="${4 + i * 2}">${move('opacity', '1;.2;1', 0.5)}</path>`).join('')}<circle cx="130" cy="34" r="16" fill="hsl(50 90% 74%)"/>`,
  talk: (h, move) => `<rect x="112" y="40" width="36" height="66" rx="18" fill="hsl(${h} 14% 26%)"/><path d="M96 84a34 34 0 0 0 68 0M130 118v44M100 166h60" fill="none" stroke="hsl(${h} 14% 26%)" stroke-width="8" stroke-linecap="round"/>${[60, 40, 200, 220].map((x, i) => `<path d="M${x} 60v40" stroke="hsl(${h} 80% 72%)" stroke-width="7" stroke-linecap="round">${move('d', `M${x} 60v40;M${x} 74v12;M${x} 60v40`, 0.9 + i * 0.2)}</path>`).join('')}`,
  art: (h, move) => `<path d="M60 180 110 20M200 180 150 20M130 60v120" stroke="hsl(${h} 30% 30%)" stroke-width="8"/><rect x="50" y="30" width="160" height="110" rx="4" fill="hsl(40 30% 94%)"/><circle cx="100" cy="80" r="26" fill="hsl(${h} 75% 62%)">${move('r', '6;26;26', 7)}</circle><path d="M60 130q50-50 90-14t60-20v34Z" fill="hsl(${h + 120} 45% 50%)"/>`,
  garden: (h, move) => `<rect x="40" y="130" width="180" height="44" rx="6" fill="hsl(24 40% 34%)"/>${[70, 110, 150, 190].map((x, i) => `<path d="M${x} 130q-4-30 0-${50 + (i % 2) * 20}" stroke="hsl(${h} 45% 40%)" stroke-width="6" fill="none"/><circle cx="${x}" cy="${76 - (i % 2) * 20}" r="16" fill="hsl(${h + 200 + i * 40} 70% 66%)">${move('cy', `${76 - (i % 2) * 20};${72 - (i % 2) * 20};${76 - (i % 2) * 20}`, 3 + i * 0.4)}</circle>`).join('')}`,
  race: (h, move) => `<path d="M0 180 90 70h80l90 110Z" fill="hsl(${h} 8% 30%)"/><path d="M130 76v20M130 108v26M130 148v32" stroke="#fff" stroke-width="6">${move('opacity', '1;.1;1', 0.4)}</path><path d="M96 150h68l-10-24h-48Z" fill="hsl(${h} 80% 58%)"/><rect x="88" y="148" width="84" height="16" rx="6" fill="hsl(${h} 70% 42%)">${move('x', '88;96;84;88', 2.4)}</rect>`,
};

const SKINS = ['#f0c8a6', '#8a5a3c', '#dba67e', '#5f3d2a', '#e9b994', '#b97f57'];
/** A drawn stream, so the page needs no video. With `moving` it is alive, as the picture of a player that plays. */
export function scene(kind: Scene, hue: number, moving = false): string {
  const move: Move = (attribute, values, seconds) => (moving ? `<animate attributeName="${attribute}" values="${values}" dur="${seconds}s" repeatCount="indefinite"/>` : '');
  const nod = moving ? '<animateTransform attributeName="transform" type="translate" values="0 0;0 5;0 0" dur="3.4s" repeatCount="indefinite"/>' : '';
  const skin = SKINS[Math.abs(hue) % SKINS.length];
  return uri(640, 360, `<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="hsl(${hue} 42% 36%)"/><stop offset="1" stop-color="hsl(${hue + 50} 48% 16%)"/></linearGradient></defs><rect width="640" height="360" fill="url(#b)"/><circle cx="560" cy="60" r="110" fill="hsl(${hue + 30} 80% 70%)" opacity=".22"/><rect x="40" y="40" width="130" height="84" rx="6" fill="hsl(${hue} 40% 60%)" opacity=".28"/><g>${nod}<circle cx="440" cy="150" r="44" fill="${skin}"/><path d="M352 340q0-128 88-128t88 128Z" fill="hsl(${hue + 200} 35% 52%)"/><path d="M394 146q4-48 48-46t42 40q-30-22-52-20t-38 26Z" fill="hsl(${hue + 10} 40% 24%)"/></g><rect y="312" width="640" height="48" fill="hsl(${hue + 40} 40% 13%)"/><g transform="translate(80 126)">${PROPS[kind](hue, move)}</g>`);
}

/** The cover of a category: only what it is about, upright. */
export function cover(kind: Scene, hue: number): string {
  return uri(300, 400, `<rect width="300" height="400" fill="hsl(${hue} 45% 82%)"/><circle cx="230" cy="90" r="120" fill="hsl(${hue + 30} 70% 90%)"/><path d="M0 290h300v110H0Z" fill="hsl(${hue} 35% 62%)"/><g transform="translate(20 130)">${PROPS[kind](hue, () => '')}</g>`);
}

const MOUTHS = { smile: 'M20 38q12 14 24 0', laugh: 'M18 36h28q-2 16-14 16T18 36Z', sad: 'M20 46q12-12 24 0', open: 'M26 42a6 7 0 1 0 12 0a6 7 0 1 0-12 0', flat: 'M22 42h20', kiss: 'M30 38q8 2 2 5q8 2-2 5' } as const;
const EYES = { dots: '<circle cx="23" cy="26" r="4"/><circle cx="41" cy="26" r="4"/>', hearts: '<path d="M23 31c-14-9-3-15 0-8c3-7 14-1 0 8ZM41 31c-14-9-3-15 0-8c3-7 14-1 0 8Z" fill="#e11d48"/>', closed: '<path d="M18 28q5-7 10 0M36 28q5-7 10 0" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/>', cool: '<path d="M12 20h40v4l-4 9h-10l-4-8h-4l-4 8H16l-4-9Z"/>', wide: '<circle cx="23" cy="26" r="7" fill="#fff"/><circle cx="41" cy="26" r="7" fill="#fff"/><circle cx="23" cy="27" r="3"/><circle cx="41" cy="27" r="3"/>', wink: '<circle cx="23" cy="26" r="4"/><path d="M36 28q5-6 10 0" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/>' } as const;
const face = (hue: number, eyes: keyof typeof EYES, mouth: keyof typeof MOUTHS): string => uri(64, 64, `<circle cx="32" cy="32" r="30" fill="hsl(${hue} 85% 66%)"/><g fill="#1f2937">${EYES[eyes]}</g><path d="${MOUTHS[mouth]}" fill="${mouth === 'laugh' || mouth === 'open' ? '#7f1d1d' : 'none'}" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/>`);

/** The emotes: a word in the chat that is a picture. The last ones are for subscribers. */
export const EMOTES: readonly { readonly name: string; readonly picture: string; readonly subscribers?: boolean }[] = [
  { name: 'heyHello', picture: face(48, 'dots', 'smile') },
  { name: 'heyLaugh', picture: face(44, 'closed', 'laugh') },
  { name: 'heyLove', picture: face(350, 'hearts', 'smile') },
  { name: 'heyCool', picture: face(200, 'cool', 'smile') },
  { name: 'heySad', picture: face(215, 'dots', 'sad') },
  { name: 'heyWow', picture: face(30, 'wide', 'open') },
  { name: 'heyHmm', picture: face(80, 'wink', 'flat') },
  { name: 'heySleep', picture: face(260, 'closed', 'open') },
  { name: 'heyWink', picture: face(20, 'wink', 'smile') },
  { name: 'heyKiss', picture: face(330, 'wink', 'kiss') },
  { name: 'heyStare', picture: face(140, 'wide', 'flat') },
  { name: 'heyYes', picture: face(120, 'closed', 'smile') },
  { name: 'fanProud', picture: face(285, 'cool', 'laugh'), subscribers: true },
  { name: 'fanMelt', picture: face(10, 'hearts', 'open'), subscribers: true },
  { name: 'fanParty', picture: face(170, 'wide', 'laugh'), subscribers: true },
  { name: 'fanCry', picture: face(230, 'closed', 'sad'), subscribers: true },
];
export const EMOTE_NAMES: ReadonlySet<string> = new Set(EMOTES.map((emote) => emote.name));
export const emotePicture = (name: string): string => EMOTES.find((emote) => emote.name === name)?.picture ?? '';
