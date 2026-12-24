import { type Category, type Channel, ME, type Recording, type Slot, type Voice } from './model';

export const CATEGORIES: readonly Category[] = [
  { id: 'craft', name: 'Craft', scene: 'craft', hue: 18, tags: ['Making', 'Calm'], followers: 214_000 },
  { id: 'music', name: 'Music', scene: 'music', hue: 262, tags: ['Live', 'Requests'], followers: 1_480_000 },
  { id: 'board', name: 'Board games', scene: 'board', hue: 158, tags: ['Strategy', 'Chess'], followers: 684_000 },
  { id: 'cooking', name: 'Cooking', scene: 'cooking', hue: 42, tags: ['Food', 'How to'], followers: 392_000 },
  { id: 'code', name: 'Software', scene: 'code', hue: 212, tags: ['Learning', 'Open source'], followers: 301_000 },
  { id: 'travel', name: 'On the road', scene: 'travel', hue: 128, tags: ['Trains', 'Outside'], followers: 178_000 },
  { id: 'talk', name: 'Just talking', scene: 'talk', hue: 330, tags: ['Chat'], followers: 2_960_000 },
  { id: 'art', name: 'Drawing', scene: 'art', hue: 196, tags: ['Making', 'Colour'], followers: 512_000 },
  { id: 'garden', name: 'Gardens', scene: 'garden', hue: 96, tags: ['Outside', 'Calm'], followers: 87_000 },
  { id: 'race', name: 'Racing', scene: 'race', hue: 2, tags: ['Fast', 'Driving'], followers: 943_000 },
];

const TITLES: Readonly<Record<string, readonly string[]>> = {
  craft: ['The one with the crooked handle', 'Glazing everything blue', 'Forty cups in an afternoon', 'Opening the kiln, live', 'How to centre clay', 'Repairing what you sent me'],
  music: ['Three chords, one evening', 'Your requests, badly played', 'Making a song out of rain', 'Every synth in the attic', 'Quiet set for a late night', 'Learning the bass line'],
  board: ['The club takes revenge', 'Endgames for beginners', 'You choose the opening', 'Ten games against ten people', 'The slowest win of the year', 'Looking back at yesterday'],
  cooking: ['Bread that forgives you', 'Soup for a hundred people', 'Everything from one pan', 'Leftovers, properly', 'The good knife', 'Dumplings with my aunt'],
  code: ['Fixing the bug from yesterday', 'Reading code of strangers', 'A parser in one evening', 'Deleting more than I write', 'Tests first, really', 'Your pull requests, live'],
  travel: ['Night train to the coast', 'The whole line, front window', 'Rain in the mountains', 'Two ferries and a bus', 'The oldest tram still running', 'Waiting for the fog to lift'],
  talk: ['Coffee and your questions', 'What did we learn this year?', 'Reading your letters', 'Good news only', 'A long walk, a long talk', 'Advice I should follow'],
  art: ['A harbour in ink', 'Colour without fear', 'You say it, I draw it', 'One hour, one portrait', 'Old brushes, new paper', 'Finishing the big one'],
  garden: ['Planting for the bees', 'What is eating my beans?', 'The first tomatoes', 'Moving the old rose', 'Seeds for beginners', 'Autumn is not the end'],
  race: ['Wet track, no brakes', 'Last to first', 'Building the fastest slow car', 'Twenty four laps', 'You choose the tyres', 'The old circuit'],
};
const FANS = ['lotte_b', 'kees_k', 'yara', 'oleg88', 'mina.w', 'pim_h'];

/** Broadcasts, highlights and clips that look like the channel's own. */
function recordings(id: string, categoryId: string, hue: number, size: number): readonly Recording[] {
  const titles = TITLES[categoryId];
  const seed = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return [
    ...titles.map((title, i): Recording => ({ id: `${id}-b${i}`, kind: 'broadcast', title, seconds: 5400 + ((seed * (i + 3)) % 90) * 97, views: Math.round((size / (i + 3)) * 0.4), daysAgo: 1 + i * 2, hue: hue + i * 11 })),
    ...titles.slice(0, 3).map((title, i): Recording => ({ id: `${id}-h${i}`, kind: 'highlight', title: `Best of: ${title.charAt(0).toLowerCase()}${title.slice(1)}`, seconds: 300 + ((seed * (i + 5)) % 60) * 9, views: Math.round((size / (i + 2)) * 0.7), daysAgo: 9 + i * 12, hue: hue - i * 9 })),
    ...['That silence', 'It worked first time', 'Nobody saw this coming', 'The face at the end', 'Chat was right', 'Play it again', 'One second later', 'Worth the wait'].map((title, i): Recording => ({ id: `${id}-c${i}`, kind: 'clip', title, seconds: 14 + ((seed + i * 13) % 46), views: Math.round((size / (i + 1)) * 0.2), daysAgo: (i * 3 + seed) % 40, hue: hue + i * 17, by: FANS[(seed + i) % FANS.length] })),
  ];
}
const week = (categoryId: string, days: readonly number[], hour: number): readonly Slot[] => days.map((day, i) => ({ day, hour, minutes: 180, title: TITLES[categoryId][(i + 1) % 6], categoryId }));
const LINKS = [{ label: 'Website', icon: 'pi pi-globe' }, { label: 'Shop', icon: 'pi pi-shopping-bag' }, { label: 'Letters', icon: 'pi pi-envelope' }];

type Given = Pick<Channel, 'id' | 'name' | 'title' | 'categoryId' | 'tags' | 'viewers' | 'minutes' | 'followers' | 'hue' | 'about'> & Partial<Channel>;
const channel = (given: Given, days: readonly number[] = [0, 1, 3, 5], hour = 20): Channel => ({ language: 'English', links: LINKS.slice(0, 1 + (given.name.length % 3)), schedule: week(given.categoryId, days, hour), recordings: recordings(given.id, given.categoryId, given.hue, given.followers), ...given });

export const CHANNELS: readonly Channel[] = [
  channel({ id: 'clay', name: 'Studio Clay', title: 'Forty bowls before midnight', categoryId: 'craft', tags: ['Calm', 'Making', 'Questions welcome'], viewers: 1284, minutes: 134, followers: 48_200, hue: 20, verified: true, about: 'A small pottery by the river. We throw, glaze and break things, four evenings a week. Everything made on the stream goes to people who watch it.' }),
  channel({ id: 'synth', name: 'Mika Plays', title: 'Old synths, new songs. Say a word, I make it a tune', categoryId: 'music', tags: ['Requests', 'Live'], viewers: 862, minutes: 71, followers: 21_700, hue: 260, about: 'Songs from machines older than me. Requests are open, results are not promised.' }),
  channel({ id: 'chess', name: 'Open Board', title: 'You against the club, one move a minute', categoryId: 'board', tags: ['Chess', 'Strategy', 'Everyone plays'], viewers: 2410, minutes: 205, followers: 93_100, hue: 160, verified: true, about: 'The chat plays black, the club plays white. Beginners are very welcome: somebody always explains the move.' }),
  channel({ id: 'soup', name: 'Kitchen Noor', title: 'Soup for a hundred people', categoryId: 'cooking', tags: ['Food', 'How to'], viewers: 540, minutes: 48, followers: 12_400, hue: 45, about: 'Large pans, small budget. I cook for the neighbourhood and you may watch.' }),
  channel({ id: 'code', name: 'Late Compiler', title: 'Fixing the bug from yesterday', categoryId: 'code', tags: ['Open source', 'Learning'], viewers: 318, minutes: 312, followers: 7_900, hue: 210, about: 'Building a small database in the open. Slowly, with tests, after the children sleep.' }, [0, 2, 4], 21),
  channel({ id: 'train', name: 'Cab View', title: 'Night train to the coast', categoryId: 'travel', tags: ['Trains', 'Calm', 'No talking'], viewers: 0, minutes: 0, followers: 66_000, hue: 120, verified: true, about: 'The view from the front of the train. No talking, only rails, rain and now and then a cow.' }, [1, 2, 5], 8),
  channel({ id: 'letters', name: 'Ines at Home', title: 'Coffee and your questions', categoryId: 'talk', tags: ['Chat', 'Morning'], viewers: 5120, minutes: 96, followers: 312_000, hue: 335, verified: true, about: 'I read your letters aloud and give advice I do not follow myself.' }, [0, 1, 2, 3, 4], 9),
  channel({ id: 'ink', name: 'Harbour Ink', title: 'You say it, I draw it', categoryId: 'art', tags: ['Requests', 'Colour'], viewers: 1730, minutes: 22, followers: 74_500, hue: 190, about: 'Pen, water and whatever you shout. The drawings are free for whoever asked first.' }),
  channel({ id: 'beans', name: 'The Allotment', title: 'What is eating my beans?', categoryId: 'garden', tags: ['Outside', 'Calm'], viewers: 204, minutes: 40, followers: 5_600, hue: 95, about: 'Plot 41, behind the station. Vegetables, mistakes and a robin that visits at four.' }, [0, 3, 6], 15),
  channel({ id: 'laps', name: 'Late Brakes', title: 'Last to first in the rain', categoryId: 'race', tags: ['Fast', 'Driving'], viewers: 3380, minutes: 165, followers: 128_000, hue: 0, about: 'Racing on a wheel older than the car. Loud, sorry.' }),
  channel({ id: 'strings', name: 'Two Left Hands', title: 'Learning the bass line, week nine', categoryId: 'music', tags: ['Learning', 'Honest'], viewers: 96, minutes: 18, followers: 1_900, hue: 285, about: 'Two friends, one bass, no talent yet.' }),
  channel({ id: 'dough', name: 'Slow Dough', title: 'Bread that forgives you', categoryId: 'cooking', tags: ['Baking', 'Calm'], viewers: 1106, minutes: 260, followers: 39_800, hue: 32, about: 'Long nights, wet dough, good crust. Ask me about your starter.' }),
  channel({ id: 'tiles', name: 'Sunday Tiles', title: 'Ten games against ten people', categoryId: 'board', tags: ['Family', 'Strategy'], viewers: 431, minutes: 84, followers: 9_300, hue: 140, about: 'Every board game with more rules than players.' }),
  channel({ id: 'walk', name: 'Long Walk Home', title: 'A long walk, a long talk', categoryId: 'talk', tags: ['Outside', 'Chat'], viewers: 0, minutes: 0, followers: 18_300, hue: 310, hosts: 'letters', about: 'I walk home from work and tell you about the day. Eleven kilometres, most evenings.' }, [0, 2, 4], 18),
  channel({ id: 'paper', name: 'Paper Moon', title: 'One hour, one portrait', categoryId: 'art', tags: ['Colour', 'Learning'], viewers: 0, minutes: 0, followers: 26_100, hue: 230, about: 'Portraits of people who watch. Send a picture you like of yourself.' }, [1, 4], 19),
  channel({ id: ME, name: 'Your channel', title: 'Trying things out', categoryId: 'craft', tags: ['First stream'], viewers: 0, minutes: 0, followers: 128, hue: 175, about: 'Tell people what you do, and when.', links: [] }, [2], 20),
];

/** You help to keep the chat of these channels pleasant. */
export const MODERATED: readonly string[] = [ME, 'chess'];

export const VOICES: readonly Voice[] = [
  { name: 'lotte_b', badges: ['subscriber'], months: 14 }, { name: 'kees_k', badges: [] }, { name: 'sam', badges: ['subscriber'], months: 3 }, { name: 'noor', badges: ['moderator', 'subscriber'], months: 31 }, { name: 'pim_h', badges: [] },
  { name: 'yara', badges: ['vip'] }, { name: 'oleg88', badges: [] }, { name: 'mina.w', badges: ['subscriber'], months: 7 }, { name: 'tobias', badges: [] }, { name: 'juno', badges: ['subscriber'], months: 1 },
  { name: 'river', badges: ['moderator'] }, { name: 'anouk', badges: [] }, { name: 'bas_van_der_meulen', badges: ['subscriber'], months: 22 }, { name: 'ezra', badges: [] }, { name: 'fenna', badges: ['vip', 'subscriber'], months: 9 }, { name: 'hugo', badges: [] },
];
export const SAYINGS: readonly string[] = [
  'hello from Rotterdam heyHello', 'that one is perfect heyLove', 'how long have you done this?', 'please keep the music low, it is nice', 'again! again!', 'just came in, what did I miss?', 'the light looks great today',
  'number twelve is my favourite', 'heyLaugh heyLaugh heyLaugh', 'my cat is watching too', 'who else should be asleep?', '@you what do you think?', 'first time here, this is lovely', 'heyWow', 'can you show that once more?',
  'I tried this at home. Do not ask heySad', 'greetings to everyone in the chat', 'the sound is much better than yesterday', 'heyCool', 'I bet it takes three more tries', 'told you heyWink', 'is there a recording of last week?', 'heyYes heyYes', 'my whole office is watching',
];
/** Said by somebody who should not have; for the moderators to deal with. */
export const RUDE = ['buy followers cheap at a site near you', 'this is boring, watch me instead'];

export const POLLS: Readonly<Record<string, { readonly question: string; readonly options: readonly string[] }>> = {
  clay: { question: 'What do I make next?', options: ['A teapot', 'A very large bowl', 'Something for the cat'] },
  synth: { question: 'Which machine?', options: ['The one with the wood', 'The one that crackles'] },
  letters: { question: 'Next letter?', options: ['The neighbour', 'The wedding', 'The parrot'] },
};
export const PREDICTIONS: Readonly<Record<string, { readonly question: string; readonly outcomes: readonly [string, string] }>> = {
  chess: { question: 'Does the club castle in the next five moves?', outcomes: ['Yes', 'No'] },
  laps: { question: 'Podium in this race?', outcomes: ['Of course', 'Not a chance'] },
};

export const REWARDS: readonly { readonly id: string; readonly name: string; readonly cost: number; readonly icon: string; readonly asks?: boolean }[] = [
  { id: 'highlight', name: 'Highlight my message', cost: 300, icon: 'pi pi-sun', asks: true },
  { id: 'water', name: 'Drink some water', cost: 500, icon: 'pi pi-heart' },
  { id: 'emote', name: 'Subscriber emotes for a day', cost: 1_200, icon: 'pi pi-face-smile' },
  { id: 'song', name: 'Choose the next song', cost: 2_500, icon: 'pi pi-headphones', asks: true },
  { id: 'name', name: 'Name something after me', cost: 10_000, icon: 'pi pi-pencil', asks: true },
];

export const LANGUAGES = ['English', 'Nederlands', 'Deutsch', 'Français'];
