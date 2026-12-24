import { type Category, DAY, HOUR, MINUTE, type Notice, type Post, type Topic } from './model';
import { ME, PEOPLE } from './people';

export const CATEGORIES: readonly Category[] = [
  { id: 'help', name: 'Help', text: 'Something does not work, or you do not know how', color: 'var(--p-sky-500)', answers: true },
  { id: 'show', name: 'Show and tell', text: 'What you made, also when it went wrong', color: 'var(--p-emerald-500)' },
  { id: 'recipes', name: 'Recipes', text: 'With weights, not cups', color: 'var(--p-rose-500)' },
  { id: 'tools', name: 'Ovens and tools', text: 'Pans, stones, scales and what they cost', color: 'var(--p-orange-500)', answers: true },
  { id: 'ideas', name: 'Ideas', text: 'What you miss on this forum', color: 'var(--p-amber-500)' },
  { id: 'news', name: 'News', text: 'Meetings and changes', color: 'var(--p-violet-500)' },
];
export const TAGS: readonly string[] = ['sourdough', 'rye', 'crust', 'starter', 'oven', 'flour', 'pizza', 'sweet', 'beginner', 'meeting'];

/** A drawn loaf, so the page needs no pictures. */
export const loaf = (hue: number, cuts = 3): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420"><rect width="800" height="420" fill="hsl(${hue + 170} 22% 86%)"/><path d="M0 300H800V420H0Z" fill="hsl(${hue} 30% 72%)"/><ellipse cx="400" cy="318" rx="270" ry="24" fill="hsl(${hue} 30% 40%)" opacity=".35"/><path d="M140 300C120 170 270 110 400 110S680 170 660 300Q400 335 140 300Z" fill="hsl(${hue} 58% 42%)"/><path d="M175 280C165 185 290 135 400 135S640 180 630 270Q400 230 175 280Z" fill="hsl(${hue + 6} 62% 54%)"/>${Array.from({ length: cuts }, (_, i) => `<path d="M${255 + i * (290 / cuts)} 235q40 -60 ${80} -78" stroke="hsl(${hue + 12} 70% 82%)" stroke-width="16" stroke-linecap="round" fill="none"/>`).join('')}</svg>`)}`;

const NOW = Date.now();
const NAMES = PEOPLE.map((own) => own.name).filter((name) => name !== ME);
/** The first `count` names from a place in the list, always the same. */
const crowd = (count: number, from = 0): readonly string[] => Array.from({ length: Math.min(count, NAMES.length) }, (_, i) => NAMES[(from + i) % NAMES.length]);
const html = (text: string): string => (text.startsWith('<') ? text : text.split('\n\n').map((part) => `<p>${part}</p>`).join(''));
let made = 0;
const post = (author: string, hours: number, text: string, likes = 0, more: Partial<Post> = {}): Post => ({ id: `p${++made}`, author, at: NOW - hours * HOUR, html: html(text), likes: crowd(likes, made).filter((name) => name !== author), ...more });
const topic = (id: string, title: string, category: string | null, tags: readonly string[], views: number, read: number, posts: readonly Post[], more: Partial<Topic> = {}): Topic => ({ id, title, category, tags, views, read, posts, ...more });
const at = <T>(list: readonly T[], index: number): T => list[index % list.length];

const WEEKEND = [
  'Two white loaves and one that the dog got to first.',
  'Focaccia with too much oil. That is how it should be.',
  'Nothing. The starter is on holiday and so am I.',
  'A rye with caraway. My neighbour asked for the recipe, so I take that as a yes.',
  'Buns for a children’s party. Forty of them. Never again.',
  'Tried 78% water for the first time. It was more a puddle than a dough, but the crumb is beautiful.',
  'Baguettes. The first one was a club, the third one was bread.',
  'Cinnamon rolls, and I used cardamom instead. Better.',
  'The same loaf as every week. It still makes me happy.',
  'Pizza on the stone, ninety seconds a side short of burning.',
  'A brioche that rose out of its tin. I should have used the big one.',
  'Flatbreads in the new pan. Six went in, five came out in one piece.',
  'Two kilos of pretzels for the school fair. They were gone before the music started.',
  'My first loaf with a whole night in the fridge. The crust sings.',
  'Crackers from the starter I would have thrown away. Best idea of the year.',
  'An olive bread. I forgot that olives have stones.',
  'White rolls for my grandmother, who says they taste like the ones from 1961.',
  'A tin loaf, because the week needs sandwiches.',
  'Bagels. The holes closed, so officially they are rolls.',
  'Walnut bread, a bit dark, very good with cheese.',
  'Nothing worked and I made pancakes.',
  'A braid of six strands, after three videos and one argument.',
  'Oat bread. It stays fresh until Thursday, if it lives that long.',
  'Potato bread with chives. Soft as a pillow.',
];
const REACTIONS = ['That sounds good. What flour do you use?', 'Do you have a picture?', 'I did the same last month, and it was gone in an hour.', 'How long did you let it rise?', 'I want to try this next week.', 'Did you bake it with steam?', 'Mine always sticks to the cloth. How do you prevent that?', 'Thank you, I did not know that.', 'How dark do you like the crust?', 'That is a very good crumb for a first time.', 'I would eat that.', 'Is that with fresh yeast or dry?', 'Mine never lasts until Monday either.', 'Could you post the recipe under Recipes?'];
/** A long topic, of a year of weekends. */
const weekend = (): readonly Post[] => {
  const first = post('Ada Vermeer', 24 * 60, 'Every weekend the same question: what came out of your oven? Pictures are welcome, disasters even more.\n\nNo recipe needed, somebody will ask.', 12);
  const rest: Post[] = [];
  for (let i = 0; i < 54; i++) {
    const answers = i % 3 === 1;
    const hours = 24 * 58 - i * 25.5;
    rest.push(post(at(NAMES, i * 5 + 1), Math.max(hours, 1), answers ? at(REACTIONS, i) : at(WEEKEND, i - Math.floor((i + 1) / 3)) + (i % 13 === 3 ? `<img src="${loaf(18 + (i % 5) * 4, 2 + (i % 3))}" alt="A loaf on the table">` : ''), (i * 7) % 10, answers ? { replyTo: rest[i - 1]?.id ?? first.id } : {}));
  }
  return [first, ...rest];
};

const oven: Post[] = [
  post('Bo Janssen', 30, 'Same flour, same dough, same time to rise. In the old oven it worked for years. In the new one with hot air the loaf <strong>spreads out</strong> and gets a hard crust within ten minutes.\n\nWhat should I change?', 4, { revisions: [{ at: NOW - 31 * HOUR, by: 'Bo Janssen', html: '<p>Same flour, same dough. In the old oven it worked for years. In the new one the loaf is flat.</p><p>What should I change?</p>' }] }),
  post('Cleo de Wit', 28, 'Do you bake it on a stone or on a tray?', 1),
];
oven.push(
  post('Bo Janssen', 27.5, 'On a tray. The stone does not fit in the new one.', 0, { replyTo: oven[1].id }),
  post('Mei Tanaka', 26, '<blockquote><p><strong>Bo Janssen wrote:</strong></p><p>In the new one with hot air the loaf spreads out</p></blockquote><p>Turn the fan off for the first twenty minutes. It dries the crust before the bread can rise.</p><ol><li><p>Heat to 240 °C with a tray of water below.</p></li><li><p>Bake twenty minutes without the fan.</p></li><li><p>Take the water out, 210 °C with the fan for the colour.</p></li></ol>', 11, { replyTo: oven[0].id }),
  post('Tomás Reyes', 22, 'What Mei says. And cut it a bit deeper, half a centimetre, so it knows where to go.', 5),
  post('Bo Janssen', 5, 'That was it. The best loaf since we moved.', 6),
);

const poll: Post = post('Ada Vermeer', 52, 'We have the mill until six. Which day suits you? Vote for as many as you like, I close it on Friday.', 7, {
  poll: { question: 'When do we meet?', multiple: true, options: [{ id: 'sat', text: 'Saturday 14 March', voters: crowd(6, 1) }, { id: 'sun', text: 'Sunday 15 March', voters: crowd(3, 4) }, { id: 'next', text: 'Saturday 21 March', voters: crowd(4, 6) }] },
});

const rye: Post[] = [
  post('Mei Tanaka', 80, `One picture for every day, always at eight in the morning. On day three you think it is dead. It is not.<img src="${loaf(26, 4)}" alt="A dark rye loaf on a table">`, 10),
  post('Ada Vermeer', 77, 'Day five looks alive! Which rye is it?', 2),
  post('Mei Tanaka', 76, 'Whole rye from the mill in Utrecht, so in fact yours.', 6),
  post('Ines Costa', 30, 'I am on day three. This helps more than you know.', 5),
];

const short = (id: string, title: string, category: string, tags: readonly string[], views: number, read: number, author: string, hours: number, text: string, replies: readonly (readonly [string, number, string, number?])[], more: Partial<Topic> = {}): Topic =>
  topic(id, title, category, tags, views, read, [post(author, hours, text, (id.length * 3) % 9), ...replies.map(([who, age, words, likes]) => post(who, age, words, likes ?? 0))], more);

const ALL: readonly Topic[] = [
  topic('welcome', 'Start here: how this place works', 'news', [], 1840, 2, [post('Ada Vermeer', 900, 'Ask your question in Help and say what you already tried. Found the answer yourself? Post it, the next one will be glad.\n\nBe kind. Everybody’s first loaf was flat.', 13), post(ME, 890, 'And please use weights in a recipe. A cup is not a size.', 9)], { pinned: true }),
  topic('oven', 'My bread stays flat in a new oven', 'help', ['oven', 'crust'], 212, 4, oven, { solution: oven[3].id }),
  topic('meet', 'Spring meeting at the mill: pick a day', 'news', ['meeting'], 310, 1, [poll, post('Noor Haddad', 40, 'Saturday, please. I bring something with butter.', 3), post('Lena Fischer', 9, 'Is there an oven we can use, or do we bring it baked?', 1), post('Ada Vermeer', 8.6, 'There are two. Bring dough, we have the heat.', 6)], { level: 'watching' }),
  topic('weekend', 'What did you bake this weekend?', 'show', ['beginner'], 4210, 41, weekend(), { level: 'tracking' }),
  topic('rye', 'A rye starter in seven pictures', 'show', ['rye', 'starter'], 530, 0, rye),
  short('scale', 'Recipes with a slider for the number of loaves', 'ideas', [], 96, 1, 'Cleo de Wit', 74, 'I always bake for six and do the sums on paper. It would be nice when the recipe did it.', [['Emil Novak', 60, 'With the water as a percentage of the flour, please. Then I can check it.', 4]]),
  short('starter-dead', 'Is my starter dead? Grey water on top', 'help', ['starter', 'sourdough'], 187, 0, 'Ravi Patel', 3.4, 'Day five. There is a grey layer on top and it smells like nail varnish. Do I throw it away?', [['Priya Nair', 3, 'No, it is hungry. Pour the water off and feed it twice a day for two days.', 3]]),
  short('gift', 'A first bread knife, up to 40 euros?', 'tools', ['beginner'], 143, 0, 'Jonas Berg', 6, 'It is a present for somebody who cuts bread with a steak knife. What do you have, and would you buy it again?', [['Emil Novak', 5.2, 'Any knife with wide teeth and at least 24 cm. Mine was 28 euros nine years ago.', 5], ['Wouter van der Heijden-Maas', 4.1, 'And have it sharpened once. Nobody does, and it makes all the difference.', 2]]),
  short('spelt', 'Replacing wheat with spelt: how much less water?', 'help', ['flour'], 402, 3, 'Noor Haddad', 60, 'The recipe says 70% water with wheat. With spelt it runs away. Where do you start?', [['Mei Tanaka', 58, 'At 62%, and add the rest while you knead.', 8], ['Noor Haddad', 34, 'At 64% it holds. Thank you!', 2]]),
  short('stone', 'Steel or stone for pizza at home?', 'tools', ['pizza', 'oven'], 890, 4, 'Tomás Reyes', 130, 'In the shop I have a real floor, at home I have an oven that says 275 °C and means 250. Steel is faster, stone is gentler. What do you use?', [['Lena Fischer', 126, 'Steel, 8 mm. Heavy, and I leave it in.', 6], ['Bo Janssen', 90, 'A stone, because I already had it.', 3], ['Jonas Berg', 20, 'Can I use a cast iron pan upside down?', 4]]),
  short('folding', 'How often do you fold?', 'help', ['sourdough', 'beginner'], 356, 2, 'Ines Costa', 98, 'Every recipe says something else: three times, four times, every half hour, or until it feels right. When does it feel right?', [['Tomás Reyes', 95, 'When it keeps its shape for ten minutes after a fold. For most doughs that is three or four times.', 12], ['Ines Costa', 90, 'That is something I can see. Thanks.', 1]]),
  short('pretzel', 'Pretzels without lye', 'recipes', ['crust'], 264, 0, 'Lena Fischer', 11, 'Baking soda, baked for an hour at 120 °C first, gives almost the same colour. 500 g flour, 280 g water, 10 g salt, 7 g yeast, 30 g butter.', [['Cleo de Wit', 9.4, 'This works! A bit lighter, but the taste is there.', 3]]),
  short('focaccia', 'Focaccia you can start after work', 'recipes', ['beginner'], 712, 1, 'Noor Haddad', 170, '500 g flour, 400 g water, 10 g salt, 5 g yeast. Mix at six, fold twice, bake at half past eight. Do not save on the oil.', [['Ravi Patel', 140, 'Made it on a Tuesday. On a Tuesday!', 7], ['Priya Nair', 100, 'With rosemary and coarse salt.', 2]]),
  short('noise', 'The oven cracks when I pour in water', 'tools', ['oven'], 121, 1, 'Emil Novak', 47, 'A loud bang each time the cold water hits the tray. Is that bad for the glass?', [['Tomás Reyes', 45, 'Keep it off the glass, and use hot water. The tray bends, that is the bang.', 9]]),
  short('dark', 'A dark theme for reading at night', 'ideas', [], 233, 3, 'Priya Nair', 210, 'I read here while the bread is in the oven, at eleven at night.', [['Ada Vermeer', 205, 'It is there: the forum follows your computer.', 6], ['Priya Nair', 204, 'Then I found it. Lovely.', 1]], { closed: true }),
  short('flour-price', 'Where do you buy flour by the sack?', 'tools', ['flour'], 640, 2, 'Wouter van der Heijden-Maas', 260, 'Ten kilos is gone in a month here. The shop only has bags of one kilo.', [['Mei Tanaka', 255, 'Straight from a mill. Ask whether they grind on Friday, then collect on Saturday.', 11], ['Bo Janssen', 200, 'We share a sack with three neighbours.', 5]]),
  short('salt', 'I forgot the salt', 'show', ['beginner'], 498, 3, 'Jonas Berg', 190, 'It looks perfect. It tastes like a wall.', [['Cleo de Wit', 188, 'Everybody does this once. Some of us twice.', 10], ['Noor Haddad', 187, 'Toast it, with salted butter.', 9]]),
  short('cold', 'A night in the fridge: which hour do you take it out?', 'help', ['sourdough'], 175, 0, 'Bo Janssen', 14, 'Do you bake it straight from the fridge or does it need an hour on the counter?', []),
  short('wood', 'A wood oven in a very small garden', 'show', ['oven', 'pizza'], 921, 0, 'Lena Fischer', 26, `Four square metres, one oven. The neighbours were worried until the first pizza.<img src="${loaf(14, 5)}" alt="The first bread from the oven">`, [['Tomás Reyes', 25, 'What do you burn? Beech is best, birch smells nice.', 4], ['Wouter van der Heijden-Maas', 20, 'I would like to be your neighbour.', 8]]),
  short('own-crust', 'A crust that stays crisp until the evening', 'show', ['crust'], 344, 3, ME, 118, `Ten more minutes with the door open a crack, after it is done. It is the whole trick.<img src="${loaf(30, 3)}" alt="A round loaf with a dark crust">`, [['Bo Janssen', 116, 'Do you use a wooden spoon for the door?', 1], [ME, 115.5, 'A folded towel. The spoon burns.', 7]]),
  short('own-week', 'Bread for the whole week in two hours', 'recipes', ['beginner'], 612, 4, ME, 430, 'Two loaves on Saturday: one for the counter, one sliced in the freezer. 1 kg flour, 680 g water, 20 g salt, 8 g yeast.', [['Jonas Berg', 420, 'Does it taste the same from the freezer?', 2], [ME, 419, 'Toasted, yes. Slice it before, not after.', 8], ['Cleo de Wit', 400, 'We do this now as well. Thank you.', 5]]),
  short('tray', 'My loaves stick to the tray', 'help', ['beginner'], 291, 3, 'Ravi Patel', 88, 'Flour does not help, oil makes it fry.', [[ME, 86, 'Coarse semolina, and leave it alone for five minutes after baking. It lets go by itself.', 10], ['Ravi Patel', 60, 'It slides off now!', 3]]),
  short('banana', 'Banana bread is not bread. Discuss.', 'recipes', ['sweet'], 1530, 0, 'Cleo de Wit', 340, 'There is no yeast, there is no kneading, and it is delicious. In which category do I post it?', [['Noor Haddad', 338, 'Here. Everything with butter goes here.', 12], ['Emil Novak', 330, 'By that rule a croissant is a cake.', 7]]),
  short('crumb', 'Big holes: skill or luck?', 'help', ['sourdough', 'crust'], 388, 1, 'Ravi Patel', 72, 'My loaf has one enormous hole and the rest is dense. What does that mean?', [['Mei Tanaka', 70, 'It wants to rise longer. One big hole is a dough that went in too early.', 9]]),
  short('mixer', 'A mixer that survives a stiff dough', 'tools', [], 277, 0, 'Noor Haddad', 420, 'Mine walks across the counter and then stops.', [['Emil Novak', 415, 'Half the dough, twice the time. Cheaper than a new one.', 6]]),
  short('news-badges', 'New badges for answers', 'news', [], 341, 1, 'Ada Vermeer', 300, 'Five answers that solved a question make you a helper, twenty-five a miller. They are counted from the first day.', []),
  short('muffin', 'English muffins on a flat pan', 'recipes', ['sweet', 'beginner'], 152, 0, 'Priya Nair', 150, 'No oven needed. Ten minutes on each side, on the lowest heat you have.', [['Jonas Berg', 120, 'This is the first thing I made without the machine.', 6]]),
  short('tins', 'Which tin for a loaf of 800 grams?', 'tools', ['beginner'], 88, 0, 'Ines Costa', 500, 'The recipe says "a loaf tin". There are eleven sizes in the shop.', [['Wouter van der Heijden-Maas', 490, 'Twice the weight in millilitres: about 1.6 litres.', 8]]),
  short('children', 'Baking with children: what goes well?', 'show', ['beginner', 'sweet'], 210, 0, 'Cleo de Wit', 610, 'Shaping goes well. Waiting does not.', [['Lena Fischer', 600, 'Pretzels. The wrong shape is also a shape.', 9]]),
  short('week', 'A list of what I bake on which day', 'ideas', [], 64, 0, 'Emil Novak', 720, 'It would be nice to plan the week and see when to feed the starter.', []),
  short('gluten', 'Bread without gluten that is not a brick', 'recipes', ['flour'], 830, 0, 'Noor Haddad', 800, 'Buckwheat, psyllium and patience. I am at version nine.', [['Ada Vermeer', 780, 'Please post version nine.', 11]]),
  short('burn', 'Black underneath, pale on top', 'help', ['oven', 'crust'], 199, 0, 'Jonas Berg', 340, 'Bottom shelf, 230 °C, on a dark tray.', [['Tomás Reyes', 335, 'One shelf up, and a second tray below for the last ten minutes.', 7]]),
];

/** The answer to a question is one of its posts. */
const solved = (list: readonly Topic[], answers: Readonly<Record<string, number>>): readonly Topic[] => list.map((own) => (answers[own.id] ? { ...own, solution: own.posts[answers[own.id]].id } : own));
export const TOPICS = solved(ALL, { tray: 1, spelt: 1, folding: 1, noise: 1 });

export const MESSAGES: readonly Topic[] = [
  topic('pm-mill', 'The key of the mill', null, [], 6, 1, [post('Ada Vermeer', 20, 'Could you open up on the 14th? I am there at ten, people come from nine.', 0), post('Ada Vermeer', 4, 'The code of the box is on the back of the calendar.', 0)], { people: ['Ada Vermeer', ME], level: 'watching' }),
  topic('pm-mods', 'Two topics about the same oven', null, [], 11, 3, [post('Mei Tanaka', 70, 'There are two topics about the new oven. Shall we put them together?', 1), post(ME, 69, 'I will move the replies over tonight.', 2), post('Mei Tanaka', 68, 'Thank you!', 0)], { people: ['Mei Tanaka', 'Ada Vermeer', ME], level: 'watching' }),
  topic('pm-photo', 'Your picture of the rye', null, [], 4, 2, [post(ME, 200, 'May we use your picture for the poster of the meeting?', 0), post('Lena Fischer', 198, 'Of course. I have it without the hand as well.', 1)], { people: ['Lena Fischer', ME], level: 'watching' }),
];

const firstOf = (id: string, index = 0): string => TOPICS.find((own) => own.id === id)!.posts.at(index)!.id;
export const NOTICES: readonly Notice[] = [
  { id: 'n1', kind: 'message', who: 'Ada Vermeer', at: NOW - 4 * HOUR, read: false, topic: 'pm-mill', text: 'The key of the mill' },
  { id: 'n2', kind: 'mention', who: 'Lena Fischer', at: NOW - 9 * HOUR, read: false, topic: 'meet', post: firstOf('meet', 2), text: 'Spring meeting at the mill: pick a day' },
  { id: 'n3', kind: 'like', who: 'Mei Tanaka and 3 others', at: NOW - 22 * HOUR, read: false, topic: 'welcome', post: firstOf('welcome', 1), text: 'Start here: how this place works' },
  { id: 'n4', kind: 'reply', who: 'Emil Novak', at: NOW - 60 * HOUR, read: true, topic: 'scale', post: firstOf('scale', 1), text: 'Recipes with a slider for the number of loaves' },
  { id: 'n5', kind: 'badge', who: 'Helper', at: NOW - 6 * DAY, read: true, text: '5 answers that solved a question' },
  { id: 'n6', kind: 'solution', who: 'Bo Janssen', at: NOW - 9 * DAY, read: true, topic: 'oven', post: firstOf('oven', 3), text: 'My bread stays flat in a new oven' },
];

/** What arrives while you are looking, so the list has something new to show. */
export const ARRIVING = (): { readonly topics: readonly Topic[]; readonly replies: readonly { readonly topic: string; readonly post: Post }[] } => {
  const now = Date.now();
  return {
    topics: [topic('arrived-1', 'My loaf sings when it cools down', 'show', ['crust'], 3, 0, [{ id: 'arrived-post-1', author: 'Ines Costa', at: now, html: '<p>It crackles for five minutes after it comes out of the oven. Is that good?</p>', likes: [] }])],
    replies: [
      { topic: 'cold', post: { id: 'arrived-post-2', author: 'Tomás Reyes', at: now - MINUTE, html: '<p>Straight from the fridge. A cold dough is easier to cut, and the oven does the rest.</p>', likes: [] } },
      { topic: 'gift', post: { id: 'arrived-post-3', author: 'Lena Fischer', at: now - 2 * MINUTE, html: '<p>The one from the market, 12 euros. I would buy it again.</p>', likes: [] } },
    ],
  };
};
