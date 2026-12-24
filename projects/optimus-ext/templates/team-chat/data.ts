import type { Reaction } from 'optimus-ext/reactions';
import { type ChatMessage, ME, type Person, type Role, type Room, type Space, named } from './model';

export const PEOPLE: readonly Person[] = [
  { id: ME, name: 'You', presence: 'online', about: 'Holds the threads together', since: 2023 },
  { id: 'ada', name: 'Ada Vermeer', presence: 'online', status: 'Drawing the last poster', about: 'Draws the posters and the maps', since: 2022 },
  { id: 'bo', name: 'Bo Janssen', presence: 'online', status: 'On the quay', about: 'Books the bands, knows the harbour', since: 2021 },
  { id: 'mei', name: 'Mei Tanaka', presence: 'away', status: 'Back at three', about: 'Sound and light', since: 2022 },
  { id: 'cleo', name: 'Cleo de Wit', presence: 'online', about: 'Volunteers and food', since: 2023 },
  { id: 'noor', name: 'Noor el Amrani', presence: 'busy', status: 'Budget day', about: 'Money and permits', since: 2021 },
  { id: 'finn', name: 'Finn Oosterhuis', presence: 'online', status: 'Listening to old records', about: 'Plays the bass in the third band', since: 2025 },
  { id: 'yara', name: 'Yara Haddad', presence: 'offline', about: 'Photos of the day itself', since: 2024 },
  { id: 'pim', name: 'Pim Hoekstra', presence: 'offline', about: 'Drives the van', since: 2024 },
  { id: 'lotte', name: 'Lotte van den Bergh-Schouten', presence: 'away', about: 'First aid, and very good at queues', since: 2024 },
  { id: 'sam', name: 'Sam Okafor', presence: 'online', status: 'Tapering', about: 'Runs marathons for fun', since: 2025 },
  { id: 'iris', name: 'Iris Kok', presence: 'offline', about: 'Bakes for everyone', since: 2026 },
];
/** People who can be found but are not friends yet. */
export const STRANGERS = ['iris', 'pim'] as const;
export const FRIENDS: Readonly<Record<string, 'friend' | 'incoming' | 'outgoing'>> = { ada: 'friend', bo: 'friend', mei: 'friend', cleo: 'friend', finn: 'friend', sam: 'incoming', lotte: 'incoming', yara: 'outgoing' };

const text = (id: string, name: string, topic?: string, extra: Partial<Room> = {}): Room => ({ id, name, kind: 'text', icon: extra.locked ? 'pi pi-lock' : 'pi pi-hashtag', topic, ...extra });
const voice = (id: string, name: string): Room => ({ id, name, kind: 'voice', icon: 'pi pi-volume-up' });
export const direct = (person: Person): Room => ({ id: person.id, name: person.name, kind: 'person' });

const ORGANISER: Role = { id: 'organiser', name: 'Organiser', color: 'violet', can: ['channels', 'invite', 'pin', 'remove', 'members'] };
const CREW: Role = { id: 'crew', name: 'Crew', color: 'sky', can: ['invite', 'pin'] };
const VOLUNTEER: Role = { id: 'volunteer', name: 'Volunteer', color: 'green', can: ['invite'] };

export const SPACES: readonly Space[] = [
  {
    id: 'festival', name: 'Harbour festival', about: 'One weekend of music on the quay, made by people who live around it.', ownerId: ME,
    roles: [ORGANISER, CREW, VOLUNTEER],
    members: { me: ['organiser'], bo: ['organiser'], noor: ['organiser'], ada: ['crew'], mei: ['crew'], finn: ['crew'], cleo: ['crew', 'volunteer'], lotte: ['volunteer'], yara: ['volunteer'], pim: ['volunteer'], sam: [], iris: [] },
    invites: [{ code: 'quay-7f2k', uses: 11, expires: 'in 5 days' }, { code: 'crew-91xa', uses: 3, expires: 'never' }],
    groups: [
      { id: 'start', label: 'Start here', channels: [text('welcome', 'welcome', 'Read this first'), text('news', 'announcements', 'Only what everybody has to know')] },
      { id: 'plan', label: 'Planning', channels: [text('general', 'general', 'Everything that has no channel of its own'), text('line-up', 'line-up', 'Who plays when, and who still has to say yes'), text('posters', 'posters', 'Print, web and the big banner'), text('volunteers', 'volunteers', 'Shifts, shirts and soup'), text('money', 'money', 'Budget and permits', { locked: true })] },
      { id: 'talk', label: 'Voice', channels: [voice('stand-up', 'Stand-up'), voice('stage', 'Stage crew'), voice('coffee', 'Coffee')] },
      { id: 'other', label: 'Off topic', channels: [text('records', 'records', 'What is playing now?'), text('pets', 'pets', undefined, { muted: true })] },
    ],
  },
  {
    id: 'running', name: 'Running club', about: 'Slow on Sunday, less slow on Wednesday.', ownerId: 'sam',
    roles: [{ ...CREW, id: 'pacer', name: 'Pacer', color: 'orange' }],
    members: { me: [], sam: ['pacer'], mei: ['pacer'], iris: [], pim: [] },
    invites: [{ code: 'run-with-us', uses: 24, expires: 'never' }],
    groups: [
      { id: 'talk', label: 'Text', channels: [text('routes', 'routes', 'Share the file, not only the story'), text('races', 'races'), text('shoes', 'shoes', 'No, you do not need another pair', { muted: true })] },
      { id: 'voice', label: 'Voice', channels: [voice('warm-up', 'Warm-up')] },
    ],
  },
  {
    id: 'shed', name: 'Makers’ shed', about: 'Tools to share and somebody who knows how they work.', ownerId: 'finn',
    roles: [], members: { me: [], finn: [], cleo: [], ada: [] }, invites: [],
    groups: [{ id: 'talk', label: 'Text', channels: [text('tools', 'tools', 'Put it back where you found it'), text('projects', 'projects')] }],
  },
];

export const ago = (minutes: number): string => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;
const REACTORS = ['Ada Vermeer', 'Bo Janssen', 'Mei Tanaka', 'Cleo de Wit', 'Finn Oosterhuis', 'Noor el Amrani', 'Sam Okafor', 'Lotte van den Bergh-Schouten'];
const react = (emoji: string, count: number, mine = false): Reaction => ({ emoji, count, mine, people: [...(mine ? ['You'] : []), ...REACTORS.slice(0, count - (mine ? 1 : 0))] });
const p = (words: string) => words.split('\n').map((line) => `<p>${line}</p>`).join('');
let made = 0;
const say = (authorId: string, minutes: number, words: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({ id: `m${made++}`, authorId, html: words.startsWith('<') ? words : p(words), sentAt: ago(minutes), ...extra });

const drawing = (width: number, height: number, inner: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${inner}</svg>`)}`;
/** The poster, in the colours of `hue`; drawn, so the page needs no files. */
export const poster = (hue: number) =>
  drawing(480, 640, `<rect width="480" height="640" fill="hsl(${hue} 60% 92%)"/><circle cx="240" cy="230" r="130" fill="hsl(${hue} 80% 62%)"/><path d="M0 400q60-34 120 0t120 0 120 0 120 0v240H0Z" fill="hsl(${hue + 170} 45% 38%)"/><path d="M0 450q60-34 120 0t120 0 120 0 120 0v190H0Z" fill="hsl(${hue + 170} 50% 28%)"/><path d="M130 400h220l-34 60H164ZM232 210h10v190h-10zM246 226l90 150h-90Z" fill="hsl(${hue + 190} 40% 18%)"/><text x="240" y="560" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="44" fill="hsl(${hue} 70% 94%)">Harbour festival</text><text x="240" y="598" text-anchor="middle" font-family="sans-serif" font-size="24" fill="hsl(${hue} 60% 88%)">Three days on the quay</text>`);
export const PLAN = drawing(720, 420, `<rect width="720" height="420" fill="#eef2f6"/><path d="M0 300h720v120H0z" fill="#a9cfe4"/><path d="M0 292h720v12H0z" fill="#8a97a6"/><g fill="#fff" stroke="#5b6b7c" stroke-width="2"><rect x="60" y="70" width="190" height="110" rx="6"/><rect x="300" y="60" width="90" height="70" rx="6"/><rect x="430" y="60" width="90" height="70" rx="6"/><rect x="560" y="60" width="100" height="170" rx="6"/></g><circle cx="410" cy="230" r="36" fill="#f6c667" stroke="#5b6b7c" stroke-width="2"/><g font-family="sans-serif" font-size="18" fill="#33404d" text-anchor="middle"><text x="155" y="131">Stage</text><text x="345" y="101">Food</text><text x="475" y="101">Bar</text><text x="610" y="151">Crew</text><text x="410" y="236">Crane</text><text x="360" y="366" fill="#23576f">Water</text></g>`);
export const VIEW = drawing(720, 480, `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#f7b267"/><stop offset="1" stop-color="#f4845f"/></linearGradient></defs><rect width="720" height="480" fill="url(#s)"/><circle cx="520" cy="210" r="56" fill="#fff1c9"/><path d="M0 290h720v190H0z" fill="#33658a"/><path d="M40 290h120v-70h40v-40h30v110h90v-50h50v50Z" fill="#22333b"/><path d="M430 290l20-150 14 0 10 150Z" fill="#22333b"/><path d="M456 142l130-30 2 8-120 40Z" fill="#22333b"/>`);

/** The pages behind links; your server reads them (`ox-link-preview` fetches nothing). */
export const PREVIEWS: Readonly<Record<string, { readonly title: string; readonly site: string; readonly description: string; readonly image?: string }>> = {
  'https://example.com/stage-plan': { title: 'Stage plan, version 3', site: 'example.com', description: 'Where the stage, the bar and the crane stand, with the power groups.', image: PLAN },
  'https://example.org/river-loop': { title: 'River loop, 12.4 km', site: 'example.org', description: 'Flat, half gravel, one ferry. Leaves from the station.' },
  'https://example.com/slow-tide': { title: 'Slow Tide: live in the old pump house', site: 'example.com', description: 'Forty minutes, one take. The bass starts at 3:10.' },
};

const you = named(ME, 'You');
const at = (id: string) => named(id, PEOPLE.find((person) => person.id === id)!.name);
export const MESSAGES: Readonly<Record<string, readonly ChatMessage[]>> = {
  welcome: [
    say('bo', 40 * DAY, '<h3>Welcome to the harbour festival</h3><p>Everything we do is in the channels on the left. Three things to know:</p><ol><li><p>What has to be decided goes in <strong>general</strong>, with a date.</p></li><li><p>Bands go in <strong>line-up</strong>, not in private messages.</p></li><li><p>Nobody works a double shift. Not even you.</p></li></ol>', { pinned: true, reactions: [react('❤️', 8, true), react('👋', 5)] }),
    say('iris', 2 * DAY, 'Hello! I saw the sign at the bakery. I can bring bread for the crew.', { reactions: [react('🥖', 6, true)] }),
    say('cleo', 2 * DAY - 9, `Welcome ${at('iris')}, we will not say no to that. Have a look in ${named('volunteers', 'volunteers', '#')}.`),
  ],
  news: [
    say('noor', 6 * DAY, `<p><strong>The permit is in.</strong> Music until eleven on Friday and Saturday, until eight on Sunday.</p>`, { reactions: [react('🎉', 8, true), react('🕺', 3)] }),
    say('bo', 3 * DAY, '<p>Building starts on <strong>Thursday at eight</strong>. Closed shoes, please.</p><ul class="ox-rich-text-tasks" data-type="taskList"><li class="ox-rich-text-done" data-type="taskItem" data-checked="true"><p>Fence ordered</p></li><li class="ox-rich-text-done" data-type="taskItem" data-checked="true"><p>Crane booked</p></li><li data-type="taskItem" data-checked="false"><p>Toilets, second row</p></li></ul>', { pinned: true, reactions: [react('👍', 7)] }),
  ],
  general: [
    say('mei', DAY + 5 * HOUR, 'Does anybody have the key of the container? Not in the usual place.'),
    say('pim', DAY + 5 * HOUR - 4, 'In my jacket. Sorry. I am back at five.', { reactions: [react('😅', 4)] }),
    say(ME, DAY + 4 * HOUR, 'I made a list of what we still have to decide this week:\n<br>', { html: '<p>What we still have to decide this week:</p><ul><li><p>Where the second bar stands</p></li><li><p>Rain plan for Saturday</p></li><li><p>Who opens the gate on Sunday</p></li></ul>', reactions: [react('🙏', 3)] }),
    say('cleo', DAY + 3 * HOUR, 'I can do the gate. I am awake anyway.'),
    say('bo', 5 * HOUR, 'The harbour said yes. We have the whole quay from Friday noon.', { pinned: true, reactions: [react('🎉', 6, true), react('⚓', 2)] }),
    say('bo', 5 * HOUR - 1, 'And they lend us two boats for the lights.'),
    say('ada', 5 * HOUR - 6, 'Then I can put the place on the poster.'),
    say('mei', 3 * HOUR, 'How much power is there? I need two groups for the light alone.', {
      answers: [say('bo', 3 * HOUR - 4, 'Four groups, near the crane.'), say('mei', 3 * HOUR - 5, 'Perfect. Then the food trucks take the other two?'), say('noor', 2 * HOUR + 40, 'One. The bar has its own, that is in the contract.'), say('mei', 2 * HOUR + 38, 'Good, that fits.')],
    }),
    say('bo', 2 * HOUR, 'This is the plan with the crane in it: <a href="https://example.com/stage-plan">https://example.com/stage-plan</a>', { reactions: [react('👀', 3)] }),
    say('cleo', 95, '', { html: '', poll: { question: 'When do we test the sound?', multiple: false, options: [{ label: 'Thursday evening', votes: ['mei', 'finn', 'bo'] }, { label: 'Friday morning', votes: ['cleo', 'lotte'] }, { label: 'We will hear it on the day', votes: ['pim'] }] } }),
    say('finn', 52, 'Thursday please, on Friday I still have to buy strings.', { reactions: [react('🎸', 2)] }),
    say('yara', 21, 'Last evening from the pier. This is what the stage looks at.', { files: [{ name: 'quay-evening.svg', size: 482_000, url: VIEW, picture: true, width: 720, height: 480 }], reactions: [react('😍', 5)] }),
    say('ada', 14, `${you} is it fine if I use this one for the website?`),
  ],
  'line-up': [
    say('bo', 2 * DAY, '<p>Where we are:</p><ul class="ox-rich-text-tasks" data-type="taskList"><li class="ox-rich-text-done" data-type="taskItem" data-checked="true"><p>Slow Tide, Friday 21:00</p></li><li class="ox-rich-text-done" data-type="taskItem" data-checked="true"><p>Kade Kapel, Saturday 16:00</p></li><li class="ox-rich-text-done" data-type="taskItem" data-checked="true"><p>The Third Band, Saturday 20:00</p></li><li data-type="taskItem" data-checked="false"><p>Somebody for Sunday</p></li></ul>', { pinned: true }),
    say('finn', 2 * DAY - 12, 'We need a better name by then.', { reactions: [react('😂', 6)] }),
    say('mei', DAY, 'Listen to this, from 3:10 on: <a href="https://example.com/slow-tide">https://example.com/slow-tide</a>', { reactions: [react('🔥', 4, true)] }),
    say('finn', 70, 'I know a brass band that is free on Sunday. Eleven people, one van.'),
    say('bo', 40, `Three are confirmed. ${you} can you call the fourth? You know them best.`),
  ],
  posters: [
    say('ada', DAY + 2 * HOUR, 'Two versions. The first is warmer, the second prints better.', { files: [{ name: 'poster-warm.svg', size: 1_240_000, url: poster(18), picture: true, width: 480, height: 640 }, { name: 'poster-cool.svg', size: 1_190_000, url: poster(190), picture: true, width: 480, height: 640 }], reactions: [react('1️⃣', 5, true), react('2️⃣', 2)] }),
    say('noor', DAY + HOUR, 'The first. But can the date be larger?'),
    say('ada', 6 * HOUR, 'Larger date, and the file for the printer.', { files: [{ name: 'poster-A2-print.pdf', size: 8_400_000, url: 'data:application/pdf,', }] }),
    say('cleo', 5 * HOUR, 'The print shop needs it before Wednesday noon.'),
  ],
  volunteers: [
    say('cleo', DAY + 6 * HOUR, `<p>Shifts for Saturday are open. We need <strong>six more</strong> for the evening.</p>`, { answers: [say('lotte', DAY + 5 * HOUR, 'I take the first aid post until ten.'), say('iris', DAY + 4 * HOUR, 'Put me with the bread, 10 to 14.')] }),
    say('lotte', 7 * HOUR, 'The shirts are in: ten small, thirty medium, twenty large. The colour is… orange. Very orange.', { reactions: [react('🧡', 7)] }),
    say('cleo', 6 * HOUR, 'Soup for forty on Thursday. Who has a pan that size?'),
    say('pim', 3 * HOUR, 'My aunt. Do not ask.', { reactions: [react('🍲', 5), react('😂', 4)] }),
  ],
  money: [
    say('noor', DAY, '<p>Where we stand:</p><pre><code>permits      1.250\nstage        6.400\nsound        3.100\nfood and bar 2.700\nleft         4.550</code></pre>', { pinned: true }),
    say('bo', 20 * HOUR, 'The second boat costs 300. Worth it, I think.'),
    say('noor', 90, `${named('everyone', 'everyone')} send me your receipts before Friday, with a photo.`),
  ],
  records: [say('finn', 8 * HOUR, 'Side B of the blue one. All morning.'), say('mei', 7 * HOUR, 'The neighbours know it by heart now.', { reactions: [react('🎧', 2)] })],
  pets: [say('pim', DAY, 'The cat sleeps in the drum case.'), say('iris', 5 * HOUR, 'As it should be.')],
  routes: [
    say('sam', DAY, 'Sunday nine o’clock, the river loop: <a href="https://example.org/river-loop">https://example.org/river-loop</a>', { reactions: [react('🏃', 4)] }),
    say('iris', 9 * HOUR, 'Is there a shorter way back? Asking for a friend.'),
    say('mei', 2 * HOUR, 'The ferry at seven kilometres. Your friend can wait there with cake.'),
  ],
  races: [say('sam', 3 * DAY, 'The half marathon opens for entries on Monday at noon. Last year it was full in an hour.')],
  shoes: [say('pim', 2 * DAY, 'I bought another pair.')],
  tools: [say('finn', 4 * DAY, 'The band saw has a new blade. Mind your fingers, it is not joking.', { pinned: true }), say('cleo', 30 * HOUR, 'Who borrowed the long clamps?')],
  projects: [say('ada', 5 * DAY, 'I am making a sign for the bar. Letters of driftwood, lit from behind.', { reactions: [react('🤩', 3)] })],
  ada: [say('ada', DAY + HOUR, 'Do you have the logo of the harbour? The one without the text.'), say(ME, DAY + 50, 'I will ask Bo.'), say(ME, 22 * HOUR, 'Got it.', { files: [{ name: 'harbour-logo.svg', size: 14_000, url: poster(200), picture: true, width: 480, height: 640 }] }), say('ada', 21 * HOUR, 'You are the best.', { reactions: [react('😊', 1, true)] })],
  bo: [say('bo', 2 * DAY, 'Are you there on Thursday?'), say(ME, 2 * DAY - 20, 'From eight. I bring coffee.'), say('bo', 33, 'Then I will bring the van to the gate. Can you let me in?')],
  mei: [say(ME, 5 * DAY, 'Which cable did you mean, the thick one?'), say('mei', 5 * DAY - 30, 'The thick one. Always the thick one.')],
};

/** When you last looked, in minutes ago; a channel that is not here was read to the end. */
export const READ_UNTIL: Readonly<Record<string, number>> = { 'line-up': 90, money: 100, routes: 4 * HOUR, bo: 40, pets: 6 * HOUR, general: 60 };

export const IN_VOICE: Readonly<Record<string, readonly string[]>> = { 'stand-up': ['bo', 'cleo', 'finn'], stage: [], coffee: [], 'warm-up': ['sam'] };

/** What people say when you write, in turn; your server brings the real ones. */
export const ANSWERS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  general: [['bo', 'Good point. I will ask the harbour master.'], ['cleo', 'Fine with me!'], ['mei', 'Then we have to move one cable, but it can be done.'], ['ada', 'I put it on the map.']],
  'line-up': [['bo', 'Great, tell me what they say.'], ['finn', 'They will say yes. They always say yes.']],
  posters: [['ada', 'I will make a new version tonight.'], ['noor', 'Good, but not more expensive please.']],
  '*': [['cleo', 'I see it.'], ['finn', 'Sounds good.'], ['bo', 'Let us talk about it tomorrow in the stand-up.'], ['ada', 'Yes!']],
  person: [['', 'Ha, good.'], ['', 'I will have a look right away.'], ['', 'Can I call you in ten minutes?'], ['', 'Thank you!']],
};

/** Older messages of a long channel, fetched while you scroll up. */
export function olderPage(before: string, page: number): readonly ChatMessage[] {
  const lines: readonly (readonly [string, string])[] = [['noor', 'The insurance wants a drawing of the exits.'], ['ada', 'I have one, I will add the arrows.'], ['bo', 'The tide is low on Saturday evening. The stairs will be slippery.'], ['cleo', 'Then we put a light there.'], ['mei', 'And a person.'], ['finn', 'Not me, I will be playing the bass.'], ['pim', 'Van is full of fences. Where do they go?'], ['bo', 'Behind the crane, along the wall.'], ['lotte', 'Who has the list of telephone numbers?'], ['cleo', 'It is on the door of the container.'], ['yara', 'I took photos of all the damage, before we get the blame.'], ['noor', 'Very wise.']];
  const start = Date.parse(before);
  return lines.map(([authorId, words], index) => ({ id: `old-${page}-${index}`, authorId, html: `<p>${words}</p>`, sentAt: new Date(start - (lines.length - index) * 47 * 60_000).toISOString() }));
}

export const EMOJI: readonly { readonly value: string; readonly label: string }[] = [
  ['😀', 'grin'], ['😂', 'joy'], ['😅', 'sweat smile'], ['😊', 'blush'], ['😍', 'heart eyes'], ['🤩', 'star eyes'], ['😎', 'cool'], ['🤔', 'thinking'], ['😴', 'sleeping'], ['😢', 'cry'], ['🙈', 'see no evil'], ['👍', 'thumbs up'], ['👎', 'thumbs down'], ['👏', 'clap'], ['🙏', 'thanks'], ['💪', 'strong'], ['👋', 'wave'], ['👀', 'eyes'], ['❤️', 'heart'], ['🧡', 'orange heart'], ['🔥', 'fire'], ['🎉', 'party'], ['✨', 'sparkles'], ['✅', 'done'], ['❓', 'question'], ['☕', 'coffee'], ['🍲', 'soup'], ['🥖', 'bread'], ['🍰', 'cake'], ['🎸', 'guitar'], ['🎧', 'headphones'], ['🥁', 'drum'], ['⚓', 'anchor'], ['⛵', 'boat'], ['🌧️', 'rain'], ['☀️', 'sun'], ['🏃', 'running'], ['🚚', 'van'], ['🔑', 'key'], ['📸', 'photo'],
].map(([value, label]) => ({ value, label }));

