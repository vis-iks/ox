import { bird, chart, dish, hills, letter, night, plant, train } from './art';
import { type Awards, type Comment, DAY, HOUR, type Post } from './model';
import { ME, PEOPLE } from './people';

const NOW = Date.now();
const NAMES = PEOPLE.map((own) => own.name).filter((name) => name !== ME);
const html = (text: string): string => (text.startsWith('<') ? text : text.split('\n\n').map((part) => `<p>${part}</p>`).join(''));
let made = 0;

type Says = readonly [who: string, hoursAgo: number, text: string, score: number, replies?: readonly Says[], more?: Partial<Comment>];
/** A written-out tree as the flat list the page keeps. */
const talk = (tree: readonly Says[], parentId: string | null = null): readonly Comment[] =>
  tree.flatMap(([author, hours, text, score, replies = [], more = {}]) => {
    const id = `c${++made}`;
    return [{ id, parentId, author, at: NOW - hours * HOUR, html: html(text), score, vote: 0 as const, ...more }, ...talk(replies, id)];
  });

const SAID = ['This is why I read this place.', 'I did not know that, thank you.', 'Saved for the weekend.', 'Same here, and I still have no answer.', 'You make it look easy.', 'More of this, please.', 'I tried this once. Once.', 'My neighbour does exactly this and swears by it.', 'That second detail is the best part.', 'How long did it take you?', 'I have questions, but mostly admiration.', 'This deserves more attention.', 'Came here to say the same.', 'You convinced me.'];
/** Some friendly talk under a post that has no written-out tree. */
const chatter = (count: number, hours: number): readonly Comment[] => {
  const list: Comment[] = [];
  for (let i = 0; i < count; i++) {
    const id = `c${++made}`;
    const parent = i % 3 === 1 ? list[i - 1] : i % 5 === 4 ? list[i - 2] : null;
    list.push({ id, parentId: parent?.id ?? null, author: NAMES[(made * 5) % NAMES.length], at: NOW - (hours * (count - i) * HOUR) / (count + 2), html: `<p>${SAID[(made * 3) % SAID.length]}</p>`, score: (made * 13) % 61, vote: 0 });
  }
  return list;
};

const post = (id: string, community: string, author: string, hours: number, score: number, title: string, more: Partial<Post> & Pick<Post, 'kind'>, comments: number | readonly Says[] = 0): Post => ({ id, community, author, title, at: NOW - hours * HOUR, score, vote: 0, ...more, comments: typeof comments === 'number' ? chatter(comments, hours) : talk(comments) });
const text = (words: string, more: Partial<Post> = {}): Partial<Post> & Pick<Post, 'kind'> => ({ kind: 'text', html: html(words), ...more });
const shots = (list: readonly (readonly [string, string])[], more: Partial<Post> = {}): Partial<Post> & Pick<Post, 'kind'> => ({ kind: 'pictures', pictures: list.map(([src, caption]) => ({ src, caption })), ...more });
const awards = (own: Awards): Partial<Post> => ({ awards: own });

export const POSTS: readonly Post[] = [
  post('dunes', 'cycling', 'lena', 4, 842, 'Through the dunes in the last light', shots([[hills(20), 'The last hill before the sea'], [hills(330), 'Ten minutes later'], [hills(250), 'And then you need a lamp']], { flair: 'picture', ...awards({ beautiful: 3, lovely: 1 }) }), [
    ['tom', 3.4, 'Which path is this? It looks empty.', 96, [
      ['lena', 3.2, 'North of Zandvoort. After six there is nobody, only rabbits.', 141, [
        ['tom', 2.8, 'Going this weekend, thanks.', 33, [['lena', 2.6, 'Take the path along the water on the way out and the high one back. The wind will thank you.', 58, [['tom', 2.2, 'That is the kind of detail no app gives you.', 41, [['ravi', 2, 'And then put it in an app, please.', 22, [['lena', 1.8, 'Never.', 67]]]]]]]]],
        ['pim_van_der_heijden_maas', 2.5, 'Can you do it on a road bike?', 12, [['lena', 2.4, 'On 28 mm, yes. On 23 you will walk some of it.', 19]], { later: true }],
        ['kofi', 2.1, 'The rabbits have been there longer than the path.', 38, [], { later: true }],
      ]],
    ], { awards: { helpful: 1 } }],
    ['ravi', 1.4, 'What a colour. Did you bring lights for the way back?', 54, [['lena', 1.2, 'One. The other is on the kitchen table, as always.', 72]]],
    ['ada', 3.1, 'If you stay another hour you see Jupiter over the water this month. South east, very bright.', 88, [['lena', 3, 'Now I have to go back.', 26]], { awards: { lovely: 1 } }],
    ['olu', 2.9, 'I came for the bike and stayed for the third picture.', 31],
    ['mees', 2.4, 'Is there a map of the paths that are open in winter? <strong>The signs contradict each other.</strong>', 27, [['noor', 2.1, 'The water company has one on paper, at the entrance. Better than anything online.', 45]]],
    ['joost', 2, 'Fun fact: the yellow plants in the first picture hold the dune together. Please stay on the path.', 109, [['ines', 1.7, 'I did not know that. I will.', 14]]],
    ['freya', 1.9, 'You can take the bike on the train back from the next village, for free after seven.', 63, [['tom', 1.6, 'This thread is better than a guide book.', 29]]],
    [ME, 1.3, 'Went there on Sunday because of this post. Sand in everything, no regrets.', 47, [['lena', 1.1, 'Sand is how you know it was a good day.', 35]]],
    ['yuki', 1.1, 'The sign at the entrance has the most beautiful hand-painted letters, by the way.', 18],
    ['kofi', 0.9, 'Listen for the nightjar when it is almost dark. Sounds like a small machine.', 24],
    ['pim_van_der_heijden_maas', 0.6, 'Nice.', -7],
  ]),
  post('fern', 'plants', 'ines', 2, 57, 'My fern turns brown at the tips. Too dry, or too much water?', text('It hangs in the bathroom, about two metres from the window. I water it twice a week and the soil never feels dry.\n\nThe new leaves are fine, it is only the old ones.', { flair: 'help' }), [
    ['joost', 1.2, '<p>Dry air does this. The bathroom helps, but not when the window is open all day.</p><ul><li><p>Cut the brown leaves off at the base.</p></li><li><p>Put a saucer with stones and water under it.</p></li><li><p>Water when the top centimetre is dry, not by the calendar.</p></li></ul>', 44, [['ines', 0.7, 'It is open all day. I will close it.', 12]], { awards: { helpful: 2 } }],
    ['sam', 1, 'Two metres is far. Try it closer for two weeks and look at the new leaves.', 9],
  ]),
  post('atlas', 'maps', 'noor', 9, 316, 'How the old sea charts showed depth without numbers', { kind: 'link', link: { href: 'https://example.com/sea-charts', title: 'Reading the seabed', text: 'Dots, crosses and shades of blue: five charts from 1650 to 1800, side by side.', image: chart(45) }, flair: 'old' }, [
    ['mees', 7, 'The dots for sand banks still work on a phone. We tried five modern ways and went back to dots.', 87, [['noor', 6.8, 'That makes me very happy.', 22]]],
    [ME, 6.5, 'Is the blue in the fourth one still the original colour?', 16, [['noor', 6.2, 'Yes. It was the most expensive ink on the table, and it shows.', 41]]],
    ['freya', 6, 'The third one has a sea monster exactly where the ferry turns around now. Coincidence?', 64],
  ]),
  post('chain', 'cycling', 'ravi', 26, 128, 'Wax or oil in winter?', text('Oil lasts longer in the rain but turns to paste with the salt. Wax stays clean, for about two hundred kilometres. What do you do?', { flair: 'question' }), 9),
  post('milky', 'stars', 'ada', 7, 1920, 'The Milky Way from a balcony, in 40 exposures', shots([[night(0), '40 times 8 seconds, 24 mm, f/2']], { flair: 'photo', ...awards({ beautiful: 6, masterpiece: 2 }) }), 23),
  post('storm', 'trains', 'freya', 11, 604, 'Seventeen hours to Vienna: the whole trip in one minute', { kind: 'video', video: { scene: 'train', seconds: 62 }, flair: 'night' }, 14),
  post('kingfisher', 'birds', 'kofi', 5, 1310, 'Four winters of waiting for this one', shots([[bird(205), 'He looked at me first']], { flair: 'garden', ...awards({ lovely: 4 }) }), 19),
  post('dinner', 'cooking', 'olu', 6, 733, 'What do you cook when there is nothing in the house?', { kind: 'poll', html: '<p>Everybody has one dish that always works. Which one is yours?</p>', poll: { mine: null, ends: NOW + 2 * DAY, options: [{ id: 'pasta', text: 'Pasta with garlic and oil', votes: 1840 }, { id: 'eggs', text: 'Eggs, in some form', votes: 1322 }, { id: 'soup', text: 'Soup from the last vegetables', votes: 611 }, { id: 'order', text: 'The phone number of the pizzeria', votes: 978 }] } }, 26),
  post('gsign', 'letters', 'yuki', 13, 412, 'Found under three layers of paint: a sign from 1931', shots([[letter('Bäcker', 25), 'Before'], [letter('ß', 340), 'The best letter of the whole street']], { flair: 'sign', ...awards({ clever: 1 }) }), 11),
  post('light', 'plants', 'joost', 24 * 80, 2210, 'Start here: how much light is "bright, indirect"?', text('<p>Hold your hand 30 cm above a sheet of paper at noon.</p><ul><li><p><strong>A sharp shadow</strong>: direct light, for cactuses.</p></li><li><p><strong>A soft shadow</strong>: bright and indirect, for most of them.</p></li><li><p><strong>No shadow</strong>: only for the patient ones.</p></li></ul>', { flair: 'science' }), 17),
  post('swap', 'plants', ME, 24 * 12, 96, 'Swap day in January: what do you bring?', text('Bring cuttings with roots, in water or in soil, and a note with the name. Say below what you have and what you are looking for.', { flair: 'swap' }), 8),
  post('monstera', 'plants', 'ines', 15, 688, 'One leaf in March, eleven in December', shots([[plant(0, 5), 'March'], [plant(12, 9), 'July'], [plant(24, 11), 'December']], { flair: 'progress' }), 13),
  post('spam-pots', 'plants', 'pim_van_der_heijden_maas', 3.5, 2, 'Best pots, 30% off, only today', { kind: 'link', link: { href: 'https://example.com/pots', title: 'Pots. Pots. Pots.', text: 'Every pot must go.' }, reports: ['It is an advertisement', 'It is an advertisement', 'It breaks a rule: No shops'] }, 2),
  post('gnats', 'plants', 'tom', 8, 34, 'Small flies in the soil. Is this the end?', text('Every time I water, ten of them come out. The plant looks fine, I do not.', { flair: 'help' }), [
    ['joost', 7.5, 'Let the top three centimetres dry out and put sand on it. In two weeks they are gone.', 52],
    ['pim_van_der_heijden_maas', 7, 'Only an idiot gets those.', -12, [], { reports: ['It is not kind'] }],
  ]),
  post('oddplant', 'plants', 'kofi', 20, 15, 'Does anybody know what this is? It grew by itself', shots([[plant(60, 6), 'It was not there in May']], { flair: 'help', reports: ['It breaks a rule: Say how much light it gets'] }), 5),
  post('routes', 'cycling', 'lena', 24 * 40, 530, 'Every route from this place on one list', text('Sorted by length, with the start and how steep it gets. Ask below to add yours.', { flair: 'route' }), 12),
  post('begin', 'stars', 'ada', 24 * 100, 1450, 'You do not need a telescope: ten things to see tonight', text('<ol><li><p>The moon, along the edge of the shadow.</p></li><li><p>Jupiter, with four dots in a row next to it.</p></li><li><p>The Pleiades. Count them.</p></li></ol><p>The other seven are in the comments, by month.</p>', { flair: 'question' }), 21),
  post('monday', 'cooking', 'olu', 30, 402, 'What is on the table this week?', text('Say what you eat from Monday to Friday. Leftovers count, toast counts.'), 24),
  post('metro', 'maps', 'mees', 17, 1105, 'I drew the canals of Amsterdam as a metro map', shots([[chart(45), 'Version nine'], [chart(95), 'Version one, for the laugh']], { flair: 'own', ...awards({ clever: 5, masterpiece: 1 }) }), 18),
  post('finale', 'trains', 'tom', 19, 214, 'The last stop of the Bergen line', shots([[hills(200), 'No more rails']], { flair: 'trip', spoiler: true }), 7),
  post('hawk', 'birds', 'ravi', 22, 187, 'A hawk had lunch in our garden', shots([[bird(24), 'After lunch']], { flair: 'garden', sensitive: true }), 9),
  post('ragu', 'cooking', 'lena', 12, 918, 'Lentil ragù that fooled my whole family', shots([[dish(12), 'Four hours on low']], { flair: 'cheap', html: html('Brown lentils, one carrot, one onion, tomato, and a spoon of soy sauce at the end. Do not tell them.') }), 16),
  post('kern', 'letters', 'yuki', 28, 264, 'Which letter pair annoys you most?', { kind: 'poll', poll: { mine: 'av', ends: NOW - HOUR, options: [{ id: 'av', text: 'AV', votes: 402 }, { id: 'rn', text: 'rn, because it is not m', votes: 731 }, { id: 'ly', text: 'Ly', votes: 88 }] }, flair: 'which' }, 12),
  post('satellite', 'stars', 'tom', 16, 77, 'What is this line across my photo?', shots([[night(20), 'It took about four seconds']], { flair: 'question' }), [['ada', 15, 'A satellite. A plane would blink.', 120, [['tom', 14.6, 'I was hoping for something else.', 48]]]]),
  post('owl', 'birds', 'kofi', 33, 540, 'The sound of a barn owl is not a hoot', { kind: 'video', video: { scene: 'owl', seconds: 34 }, flair: 'sound' }, 10),
  post('brakes', 'cycling', 'tom', 10, 41, 'My disc brakes sing. Is that normal?', text('Only when it is wet, and then very loud. People step aside, which is nice.', { flair: 'repair' }), 6),
  post('sill', 'plants', ME, 52, 340, 'Everything on this windowsill was a cutting from somebody', shots([[plant(8, 9), 'From my neighbour'], [plant(40, 6), 'From the office, with permission']], { flair: 'progress', ...awards({ lovely: 2 }) }), 14),
  post('lamp', 'cycling', ME, 27, 118, 'A lamp that lasts the whole winter: what do you use?', text('Mine gives up after forty minutes at three degrees. I ride an hour each way, half of it without street lights.', { flair: 'question' }), [
    ['ravi', 26, 'A dynamo in the front wheel. You forget it exists, which is the best thing you can say about a lamp.', 74, [[ME, 25.5, 'That means a new wheel, right?', 9, [['ravi', 25, 'Yes, once, and then never again.', 31]]]]],
    ['freya', 24, 'Keep the battery in your inside pocket until you leave.', 52],
  ]),
  post('commute', 'cycling', 'freya', 21, 356, 'One year of riding to work, in numbers', text('<p>212 days, 4 punctures, 1 fall (ice), 0 regrets.</p><p>The best buy was not the bike but the <strong>gloves</strong>.</p>'), 11),
  post('dumplings', 'cooking', 'yuki', 25, 1240, 'My grandmother folds 60 an hour. I made 11', shots([[dish(40), 'The good ones are in front']], { flair: 'fail', ...awards({ lovely: 7 }) }), 22),
  post('sleeper', 'trains', 'freya', 40, 298, 'How to sleep in a seat: a short guide', text('Window side, scarf over the eyes, shoes on. Take the seat in the middle of the carriage, away from the doors and the wheels.', { flair: 'tip' }), 8),
  post('contours', 'maps', 'noor', 44, 151, 'Contour lines, but for noise', { kind: 'link', link: { href: 'https://example.com/noise', title: 'A city by ear', text: 'A year of measurements from two hundred balconies.', image: chart(300) }, flair: 'data' }, 6),
  post('sparrow', 'birds', 'ines', 14, 92, 'Is this a sparrow or a small something else?', shots([[bird(30), 'In the hedge, this morning']], { flair: 'which' }), 7),
  post('ampersand', 'letters', 'mees', 36, 188, 'I practised the ampersand for a month', shots([[letter('&amp;', 200), 'Day 30']], { flair: 'own' }), 9),
  post('meteor', 'stars', 'lena', 50, 803, 'One hour on my back in a field: 31 of them', shots([[night(300), 'Only one wanted to be in the picture']], { flair: 'photo' }), 13),
  post('basil', 'plants', 'olu', 31, 1504, 'Supermarket basil is twelve plants in one pot', text('That is why it dies. Take them apart, three to a pot, and you have basil until October.', { flair: 'science', ...awards({ helpful: 9 }) }), 20),
];

/** What comes in while you read. */
export const ARRIVING = (): readonly Post[] => [
  { ...post('fresh-1', 'cycling', 'tom', 0, 3, 'First ice of the year. Who else fell?', text('Nothing broken, except the pride. The bridge near the station is a mirror.')), at: Date.now() - 40_000 },
  { ...post('fresh-2', 'plants', 'joost', 0, 6, 'Reminder: stop feeding them until March', text('They sleep. So should your watering can, mostly.', { flair: 'science' })), at: Date.now() - 15_000 },
];
