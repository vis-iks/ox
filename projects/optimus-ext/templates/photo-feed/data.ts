import { type Chat, type Collection, type Comment, type Highlight, type News, type Person, type Picture, type Post, type Slide, type Story, mention, withTags } from './types';

export const ME = 'me';

/** A drawn landscape, so the app needs no pictures. `kind` picks hills, a sea, a town, a wood or a plate. */
export const drawn = (hue: number, kind = 0, tall = false): string => {
  const front = [
    `<path d="M0 520 190 330 350 480 520 360 800 560V1100H0Z" fill="hsl(${hue + 10} 34% 50%)"/><path d="M0 640Q230 520 470 610T800 590V1100H0Z" fill="hsl(${hue + 20} 38% 32%)"/>`,
    `<rect y="500" width="800" height="600" fill="hsl(195 42% 42%)"/><path d="M0 560h800M0 630h800M0 710h800" stroke="hsl(195 50% 66%)" stroke-width="6" stroke-dasharray="120 60"/><path d="M330 500l70-170 70 170Z" fill="hsl(${hue} 30% 96%)"/><path d="M290 505h220l-34 46H324Z" fill="hsl(${hue + 20} 40% 28%)"/>`,
    `<path d="M0 1100V480h120v-70h110v120h90V360h130v150h110V440h100v110h140v550Z" fill="hsl(${hue - 20} 24% 26%)"/><path d="M40 540h40M160 470h40M160 540h40M360 420h50M360 490h50M590 500h40M700 610h50M360 570h50" stroke="hsl(45 90% 72%)" stroke-width="22"/>`,
    `<path d="M0 600h800v500H0Z" fill="hsl(${hue + 20} 30% 34%)"/>${[80, 230, 400, 560, 720].map((x, index) => `<path d="M${x} ${200 + index * 23}l110 ${380 - index * 14}h-220Z" fill="hsl(${hue + index * 8} 36% ${26 + index * 4}%)"/>`).join('')}`,
    `<rect width="800" height="1100" fill="hsl(${hue} 32% 84%)"/><circle cx="400" cy="420" r="270" fill="#fff"/><circle cx="400" cy="420" r="205" fill="hsl(${hue + 20} 30% 93%)"/><circle cx="350" cy="400" r="92" fill="hsl(${hue} 66% 58%)"/><circle cx="478" cy="356" r="54" fill="hsl(${hue + 80} 46% 50%)"/><circle cx="462" cy="478" r="70" fill="hsl(${hue + 40} 76% 62%)"/>`,
  ][kind % 5];
  const height = tall ? 1100 : 800;
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${height}" viewBox="0 0 800 ${height}"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="hsl(${hue} 68% 68%)"/><stop offset="1" stop-color="hsl(${hue + 40} 82% 88%)"/></linearGradient></defs><rect width="800" height="${height}" fill="url(#s)"/><circle cx="600" cy="220" r="72" fill="hsl(${hue + 50} 92% 94%)"/>${front}</svg>`)}`;
};
const picture = (hue: number, kind: number, alt: string, tall = false): Picture => ({ src: drawn(hue, kind, tall), alt });
const ago = (hours: number): number => Date.now() - hours * 3_600_000;

export const PEOPLE: readonly Person[] = [
  { id: ME, name: 'Robin Vos', handle: 'robin.vos', about: 'Walks, boats and too many clouds.', link: 'robinvos.example', followers: 128, follows: 6 },
  { id: 'lena', name: 'Lena Mulder', handle: 'lena.mulder', about: 'Sails an old boat along the coast.', link: 'oldboat.example', followers: 12_480, follows: 312, verified: true },
  { id: 'tom', name: 'Tom Bakker', handle: 'tombakker', about: 'Roofs of cities, mostly at night.', followers: 3180, follows: 541 },
  { id: 'ines', name: 'Ines Costa', handle: 'ines.up', about: 'Up is nice.', followers: 8720, follows: 190 },
  { id: 'mei', name: 'Mei Tanaka', handle: 'mei.cooks', about: 'One plate a day. Recipes on the site.', link: 'meicooks.example', followers: 41_300, follows: 88, verified: true },
  { id: 'bo', name: 'Bo Janssen', handle: 'bo.j', about: 'Trees.', followers: 402, follows: 377 },
  { id: 'ada', name: 'Ada Vermeer', handle: 'ada.vermeer', about: 'Draws maps, photographs corners.', followers: 960, follows: 610 },
  { id: 'cleo', name: 'Cleo de Wit', handle: 'cleo', about: 'For friends.', closed: true, followers: 74, follows: 81 },
  { id: 'museum', name: 'Harbour museum', handle: 'harbourmuseum', about: 'Ships, ropes and the people who made them. Open from ten to five.', link: 'harbourmuseum.example', followers: 23_900, follows: 12, verified: true },
];
export const FOLLOWING: readonly string[] = ['lena', 'tom', 'ines', 'mei', 'ada', 'museum'];
export const FOLLOWERS: readonly string[] = ['lena', 'tom', 'bo', 'ada'];

let made = 0;
const comment = (by: string, hours: number, text: string, likes = 0, answers: readonly Comment[] = []): readonly Comment[] => {
  const id = `comment-${++made}`;
  return [{ id, by, at: ago(hours), html: `<p>${withTags(text)}</p>`, likes }, ...answers.map((answer) => ({ ...answer, under: id }))];
};
const post = (id: string, by: string, hours: number, likes: number, place: string, caption: string, pictures: readonly Picture[], more: Partial<Post> = {}): Post => ({ id, by, at: ago(hours), likes, place, caption: `<p>${withTags(caption)}</p>`, pictures, ratio: 1, people: [], comments: [], ...more });

export const POSTS: readonly Post[] = [
  post('boat', 'lena', 2, 1214, 'Hoorn', `Back in the harbour before the rain, with ${mention('@', 'tom', 'Tom Bakker')} at the ropes. #harbour #sailing`, [picture(18, 1, 'A sailing boat in a warm evening light'), picture(30, 0, 'The hills behind the dike'), picture(205, 1, 'The boat in the last blue light')], {
    people: ['tom'],
    ratio: 4 / 5,
    comments: [...comment('tom', 1.8, 'What a light!', 12, [...comment('lena', 1.6, `${mention('@', 'tom', 'Tom Bakker')} and you slept through the best of it.`, 4)]), ...comment('ines', 1.2, 'Is that the old boat? It looks new.', 3), ...comment('museum', 0.7, 'We still have her first mast here, come and see it.', 38)],
  }),
  post('roofs', 'tom', 5, 398, 'Antwerp', 'Everybody still awake. #night #roofs', [picture(250, 2, 'Lit windows in a town at night')], { liked: true, comments: comment('lena', 4, 'I see my window.', 2) }),
  post('plate', 'mei', 8, 5230, 'At home', 'Tomato, basil and the last of the peaches. The recipe is on the site. #oneplateaday', [picture(8, 4, 'A plate with tomato and basil'), picture(40, 4, 'The same plate with peach')], { comments: [...comment('ada', 7, 'Made it. Ate it. Made it again.', 91), ...comment('bo', 6, 'Can I use a plum?', 5, comment('mei', 5.5, 'A plum is even better.', 17))] }),
  post('hills', 'ines', 26, 1367, 'Serra da Estrela', 'Nine hours up, twenty minutes of view, worth it. #hills', [picture(150, 0, 'Green hills under a pale sun')], { ratio: 16 / 9, comments: comment(ME, 25, 'Next time I come along.', 1) }),
  post('ropes', 'museum', 30, 812, 'Harbour museum', 'This rope is 214 metres long and was made in one day. The rope walk opens on the seventh of January. #harbour #ropes', [picture(200, 2, 'The museum in the evening')], { people: ['ada'] }),
  post('corner', 'ada', 50, 121, 'Ghent', 'My favourite corner, for the maps and for the coffee.', [picture(330, 2, 'A corner with tall houses')], { comments: comment('cleo', 49, 'The bench is gone!', 0) }),
  post('mine-1', ME, 500, 41, 'Ardennes', 'First snow. #winter #hills', [picture(200, 0, 'Hills in the snow'), picture(215, 3, 'A wood in the snow')], { comments: comment('bo', 499, 'Good trees.', 1) }),
  post('mine-2', ME, 1300, 63, 'Texel', 'Last boat.', [picture(330, 1, 'A boat under a pink sky')], { people: ['lena'] }),
  post('mine-3', ME, 2100, 55, 'Ghent', 'Lights on. #night', [picture(40, 2, 'A town at dusk')]),
  post('reel-boat', 'lena', 20, 20_340, 'Hoorn', 'Out through the lock at six in the morning. #sailing', [picture(190, 1, 'A boat that leaves the harbour', true)], { reel: true, plays: 310_000, ratio: 9 / 16, comments: comment('ines', 19, 'Turn the sound on for the gulls.', 210) }),
  post('reel-wood', 'bo', 44, 902, 'Speulder wood', 'One minute of wind. #trees', [picture(120, 3, 'Trees in the wind', true)], { reel: true, plays: 8400, ratio: 9 / 16, comments: comment('ada', 40, 'I needed that.', 6) }),
  post('reel-plate', 'mei', 70, 48_200, 'At home', 'Dumplings for six, by one. #oneplateaday', [picture(24, 4, 'A plate that fills up', true)], { reel: true, plays: 1_240_000, ratio: 9 / 16, comments: comment('tom', 60, 'By one!', 33) }),
  post('pines', 'bo', 90, 64, 'Speulder wood', 'Same tree, other year. #trees', [picture(110, 3, 'Pines in the sun')]),
  post('sea', 'ines', 120, 990, 'Nazaré', 'Down is nice too, for once. #sea', [picture(170, 1, 'A small boat on a green sea')]),
  post('bridge', 'tom', 150, 422, 'Porto', 'Counted 61 lit windows. #night #roofs', [picture(280, 2, 'A town under a purple sky'), picture(300, 2, 'The same town, later')]),
  post('soup', 'mei', 170, 3911, 'At home', 'Pumpkin soup in ten minutes. #oneplateaday', [picture(30, 4, 'A plate with pumpkin')]),
  post('dike', 'lena', 200, 740, 'Marken', 'Wind six, coffee cold. #sailing #sea', [picture(220, 0, 'A dike in the wind')]),
  post('mast', 'museum', 260, 508, 'Harbour museum', 'The first mast, back from the painter. #harbour', [picture(20, 1, 'A ship with a new mast')]),
  post('attic', 'cleo', 60, 9, 'At home', 'Attic is done.', [picture(60, 2, 'A house at dusk')]),
];

const slide = (id: string, hours: number, hue: number, kind: number, alt: string, seenBy?: readonly string[]): Slide => ({ id, at: ago(hours), picture: picture(hue, kind, alt, true), seenBy });
export const STORIES: readonly Story[] = [
  { by: ME, slides: [slide('s-me-1', 6, 205, 0, 'A walk along the dike', ['lena', 'ada', 'bo'])] },
  { by: 'lena', slides: [slide('s-lena-1', 3, 18, 1, 'The boat'), slide('s-lena-2', 2, 30, 0, 'Behind the dike')] },
  { by: 'tom', slides: [slide('s-tom-1', 7, 250, 2, 'Roofs'), slide('s-tom-2', 6, 280, 2, 'More roofs'), slide('s-tom-3', 5, 300, 1, 'A boat, by mistake')] },
  { by: 'mei', slides: [slide('s-mei-1', 9, 8, 4, 'Lunch')] },
  { by: 'ines', slides: [slide('s-ines-1', 12, 150, 0, 'The top')] },
  { by: 'museum', slides: [slide('s-museum-1', 14, 200, 2, 'The new wing')] },
];
export const HIGHLIGHTS: readonly Highlight[] = [
  { id: 'h-walks', by: ME, name: 'Walks', slides: [slide('h-1', 900, 120, 3, 'A wood'), slide('h-2', 880, 150, 0, 'Hills')] },
  { id: 'h-boat', by: 'lena', name: 'The boat', slides: [slide('h-3', 2000, 190, 1, 'The boat in spring')] },
  { id: 'h-soup', by: 'mei', name: 'Soups', slides: [slide('h-4', 1600, 30, 4, 'Pumpkin'), slide('h-5', 1500, 100, 4, 'Pea')] },
];
export const COLLECTIONS: readonly Collection[] = [{ id: 'to-cook', name: 'To cook', posts: ['soup'] }];

const iso = (hours: number): string => new Date(ago(hours)).toISOString();
const says = (id: string, authorId: string, hours: number, html: string, more: object = {}) => ({ id, authorId, sentAt: iso(hours), html: `<p>${html}</p>`, ...more });
export const CHATS: readonly Chat[] = [
  { id: 'lena', people: ['lena'], unread: 1, messages: [says('l1', 'lena', 26, 'We sail on Sunday if the wind is right. Coming?'), says('l2', ME, 25, 'If I may steer.'), says('l3', 'lena', 3, 'You may hold the sandwiches.')] },
  { id: 'mei', people: ['mei'], unread: 0, messages: [says('m1', ME, 50, 'This one, for Saturday?', { post: 'soup' }), says('m2', 'mei', 49, 'Take twice the ginger.', { liked: true })] },
  { id: 'walk', people: ['bo', 'ada'], unread: 0, messages: [says('w1', 'bo', 80, 'Who comes to look at trees?'), says('w2', 'ada', 79, 'Me, with cake.'), says('w3', ME, 78, 'Me, for the cake.')] },
];
export const NEWS: readonly News[] = [
  { id: 'n1', kind: 'ask', by: 'cleo', at: ago(1) },
  { id: 'n2', kind: 'like', by: 'lena', at: ago(2), post: 'mine-1' },
  { id: 'n3', kind: 'comment', by: 'bo', at: ago(20), post: 'mine-1', text: 'Good trees.' },
  { id: 'n4', kind: 'follow', by: 'bo', at: ago(28), seen: true },
  { id: 'n5', kind: 'tag', by: 'ada', at: ago(52), post: 'corner', seen: true },
  { id: 'n6', kind: 'like', by: 'tom', at: ago(200), post: 'mine-3', seen: true },
];

/** To post without a photo of your own. */
export const SAMPLES: readonly Picture[] = [picture(100, 0, 'Hills'), picture(190, 1, 'A boat'), picture(270, 2, 'A town'), picture(130, 3, 'A wood'), picture(350, 4, 'A plate')];
export const FILTERS: readonly { readonly name: string; readonly css: string }[] = [
  { name: 'None', css: '' },
  { name: 'Warm', css: 'sepia(0.28) saturate(1.25) brightness(1.04)' },
  { name: 'Cool', css: 'hue-rotate(12deg) saturate(0.9) brightness(1.06)' },
  { name: 'Faded', css: 'contrast(0.82) brightness(1.12) saturate(0.78)' },
  { name: 'Vivid', css: 'saturate(1.55) contrast(1.08)' },
  { name: 'Silver', css: 'grayscale(1) contrast(1.08)' },
  { name: 'Night', css: 'brightness(0.78) contrast(1.18) saturate(0.85)' },
];
/** What comes back when you write to somebody. */
export const ANSWERS: Readonly<Record<string, string>> = { lena: 'Ha! Bring a warm coat as well.', mei: 'And send me a photo of the plate.', bo: 'Trees say hello.', tom: 'I am on a roof, call you later.', ines: 'Only if it goes up.', ada: 'I draw you the way.', museum: 'Thank you. We are open from ten to five.', cleo: 'See you there!' };
