import type { Attachment, Item, Kind, Label, Letter, Person, Settings, Task } from './types';

/** Everything here is made up. Put your own mail in, with the same shapes. */
export const ME: Person = { id: 'me', name: 'Robin Vos', email: 'robin@canalstreet.example' };
export const PEOPLE: readonly Person[] = [
  ME,
  { id: 'nora', name: 'Nora Smit', email: 'nora@smitletting.example', about: 'Lets the office on the quay' },
  { id: 'ada', name: 'Ada Vermeer', email: 'ada@canalstreet.example', about: 'Design' },
  { id: 'bo', name: 'Bo Janssen', email: 'bo@canalstreet.example', about: 'Planning and travel' },
  { id: 'mei', name: 'Mei Tanaka', email: 'mei@canalstreet.example', about: 'Development' },
  { id: 'cleo', name: 'Cleo de Wit', email: 'cleo@canalstreet.example', about: 'Projects' },
  { id: 'sam', name: 'Sam Okafor', email: 'sam@harbourmuseum.example', about: 'Harbour museum, collections' },
  { id: 'lin', name: 'Lin Bakker', email: 'lin@papierwerk.example', about: 'Printer' },
  { id: 'yara', name: 'Yara Haddad', email: 'yara@northbank.example', about: 'Accountant' },
  { id: 'letter', name: 'Type and Paper', email: 'post@typeandpaper.example', about: 'A letter every Friday' },
  { id: 'rail', name: 'Railway tickets', email: 'no-reply@tickets.example' },
  { id: 'host', name: 'Cloud hosting', email: 'billing@hosting.example' },
  { id: 'prize', name: 'Prize office', email: 'win@prizes.example' },
];

export const LABELS: readonly Label[] = [
  { id: 'office', name: 'New office', color: 'var(--p-sky-500)' },
  { id: 'museum', name: 'Museum', color: 'var(--p-violet-500)' },
  { id: 'money', name: 'Money', color: 'var(--p-emerald-500)' },
  { id: 'travel', name: 'Travel', color: 'var(--p-amber-500)' },
];

export const SETTINGS: Settings = {
  signature: '<p>Kind regards,</p><p>Robin</p>',
  undoFor: 6,
  compact: false,
  away: false,
  awayText: '<p>Hello,</p><p>I am away until Monday and read my mail again then. For something that cannot wait, write to Cleo.</p>',
};

/** What somebody writes back after a while, to have an answer coming in. */
export const REPLIES: Readonly<Record<string, string>> = {
  bo: '<p>Done, four seats, all at one table. The tickets are in the shared folder.</p>',
  nora: '<p>Thank you, that is quick. I pass it on to the owner today.</p>',
  ada: '<p>Good point. I make it a little lighter and send a new proof.</p>',
  mei: '<p>See you there!</p>',
  cleo: '<p>That works for me. I change the plan.</p>',
  sam: '<p>Lovely. I put it in the calendar on our side too.</p>',
  lin: '<p>Then I print it tonight, and you have it on Thursday.</p>',
  yara: '<p>Received, thank you. This was the last one I needed.</p>',
};

const NOW = Date.now();
const ago = (days: number, hours: number, minutes = 0): number => NOW - ((days * 24 + hours) * 60 + minutes) * 60_000;
const inDays = (days: number, hour: number): number => new Date(NOW).setHours(hour, 0, 0, 0) + days * 86_400_000;
const dayText = (days: number): string => {
  const day = new Date(NOW + days * 86_400_000);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
};
const p = (...lines: readonly string[]): string => lines.map((line) => (line.startsWith('<') ? line : `<p>${line}</p>`)).join('');

/** A drawn picture, so the page needs no files. */
function picture(name: string, hue: number, size: number): Attachment {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="hsl(${hue} 60% 78%)"/><stop offset="1" stop-color="hsl(${hue + 40} 55% 62%)"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/><circle cx="${420 + (hue % 90)}" cy="120" r="46" fill="hsl(${hue + 20} 90% 92%)"/><path d="M0 300l120-90 110 70 130-120 150 110 130-60v210H0z" fill="hsl(${hue + 60} 35% 42%)"/><path d="M0 350l200-50 180 40 260-60v140H0z" fill="hsl(${hue + 70} 38% 30%)"/></svg>`;
  return { name, size, picture: true, url: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}

interface Extra {
  readonly unread?: boolean;
  readonly starred?: boolean;
  readonly labels?: readonly string[];
  readonly folder?: Item['folder'];
  readonly until?: number;
  readonly list?: boolean;
  readonly task?: Task;
}
type LetterSeed = Omit<Letter, 'id' | 'to'> & { readonly to?: readonly string[] };
const item = (id: string, kind: Kind, title: string, letters: readonly LetterSeed[], extra: Extra = {}): Item => ({
  id,
  kind,
  title,
  folder: 'inbox',
  unread: false,
  starred: false,
  labels: [],
  ...extra,
  letters: letters.map((letter, index) => ({ to: letter.from === 'me' ? [] : ['me'], ...letter, id: `${id}-${index}` })),
});

export const ITEMS: readonly Item[] = [
  item(
    'contract',
    'mail',
    'Contract for the new office',
    [
      { from: 'nora', at: ago(6, 3), html: p('Hello Robin,', 'It was nice to show you around on Tuesday. The two rooms at the water side are free from the first of March.', 'Shall I have a contract drawn up?', '<p>Nora</p>') },
      { from: 'me', to: ['nora'], cc: ['cleo'], at: ago(5, 22), html: p('Hello Nora,', 'Yes please. We would like both rooms, and the small store room if it is still free.', 'Robin') },
      { from: 'nora', cc: ['cleo'], at: ago(4, 2), html: p('The store room is still free, so I add it. The owner asks two months of deposit, is that all right?') },
      { from: 'me', to: ['nora'], cc: ['cleo'], at: ago(3, 20), html: p('That is fine.') },
      {
        from: 'nora',
        cc: ['cleo'],
        at: ago(0, 0, 38),
        html: p('Hello Robin,', 'The contract is ready, with the floor plan. The three things to look at:', '<ul><li><p>it starts on <strong>the first of March</strong></p></li><li><p>the deposit is two months of rent</p></li><li><p>the store room is on page four</p></li></ul>', 'Could you sign it before Friday? The owner wants to keep it moving.', 'Kind regards,<br>Nora'),
        quoted: p('Robin Vos wrote:', '<blockquote><p>That is fine.</p></blockquote>'),
        files: [{ name: 'contract-quay-12.pdf', size: 412_000 }, picture('floor-plan.png', 200, 1_240_000), picture('view-from-the-room.jpg', 25, 2_310_000)],
      },
    ],
    { unread: true, starred: true, labels: ['office'] },
  ),
  item('cover', 'mention', 'Which cover do we take?', [{ from: 'ada', at: ago(0, 1, 5), html: p('<p><span class="ox-rich-text-mention">@Robin Vos</span> I made two versions of the cover. I like the second one, but it is a bit dark on paper. What do you think?</p>'), files: [picture('cover-one.png', 130, 890_000), picture('cover-two.png', 280, 910_000)] }], { unread: true, labels: ['museum'] }),
  item(
    'trains',
    'mail',
    'Trains to Antwerp',
    [{ from: 'bo', cc: ['ada', 'mei'], at: ago(0, 1, 50), html: p('There is one at 08:12 and one at 09:12. With the first we have time for coffee.', '<ol><li><p>08:12, one change, 1 h 58</p></li><li><p>09:12, direct, 1 h 41</p></li></ol>', 'Shall I book four seats?') }],
    { unread: true, labels: ['travel'] },
  ),
  item(
    'opening',
    'mail',
    'Invitation: opening of the harbour room',
    [{ from: 'sam', cc: ['ada', 'cleo'], at: ago(0, 3, 20), html: p('Dear all,', 'The harbour room opens in two weeks, with your map on the long wall. We would love to have you there.'), invite: { title: 'Opening of the harbour room', start: inDays(14, 17), end: inDays(14, 19), place: 'Harbour museum, first floor' } }],
    { unread: true, labels: ['museum'] },
  ),
  item('proof', 'mail', 'Proof of the leaflet', [
    { from: 'me', to: ['lin'], at: ago(1, 6), html: p('Hello Lin,', 'Here is the leaflet for the museum. Can you print 500 on the thin paper?'), files: [{ name: 'leaflet-final.pdf', size: 3_400_000 }] },
    { from: 'lin', at: ago(1, 1), html: p('The proof is ready to look at. Two pictures are a little small for print, on page 2 and 5. Do you have them larger, or shall I go on?') },
  ], { labels: ['museum'] }),
  item('numbers', 'task', 'Send the numbers of November', [{ from: 'me', at: ago(1, 4), html: p('Turnover, hours and what is still open. The template is in the shared folder.') }], {
    labels: ['money'],
    task: { done: false, due: dayText(1), who: 'me', steps: [{ id: 's1', text: 'Turnover from the bank', done: true }, { id: 's2', text: 'Hours of everybody', done: false }, { id: 's3', text: 'What is still open', done: false }] },
  }),
  item('invoice', 'mail', 'Invoice 2041 is waiting for you', [{ from: 'host', at: ago(1, 5), html: p('Hello,', 'Your invoice of this month is ready: <strong>€ 84.70</strong>. It is paid by itself on the 28th.'), files: [{ name: 'invoice-2041.pdf', size: 96_000 }] }], { labels: ['money'] }),
  item('lunch', 'mail', 'Lunch on Thursday', [
    { from: 'mei', at: ago(1, 7), html: p('The place around the corner is open again. Half past twelve?') },
    { from: 'me', to: ['mei'], at: ago(1, 6, 30), html: p('Good idea. I come from the museum, so ten minutes later for me.') },
  ]),
  item('review', 'mention', 'Your comment on the plan', [{ from: 'cleo', at: ago(2, 2), html: p('<p><span class="ox-rich-text-mention">@Robin Vos</span> you wrote that the second phase is too short. I moved a week over, is it better now?</p>') }]),
  item('scans', 'mail', 'Scans of the old harbour maps', [
    { from: 'sam', cc: ['ada'], at: ago(3, 5), html: p('I found three more maps in the depot. The oldest one is from 1784, and nobody has looked at it for fifty years.', 'May I send the large files, or is a link better?'), files: [picture('map-1784.jpg', 40, 5_800_000), picture('map-1822.jpg', 60, 4_900_000), picture('map-1901.jpg', 20, 6_300_000), { name: 'depot-list.xlsx', size: 41_000 }] },
    { from: 'ada', to: ['sam', 'me'], at: ago(3, 1), html: p('These are wonderful. A link is easier for me.') },
  ], { starred: true, labels: ['museum'] }),
  item('friday', 'mail', 'Paper that remembers', [{ from: 'letter', at: ago(4, 6), html: p('<h2>Paper that remembers</h2>', 'A sheet of paper keeps every fold. This week: three makers who use that on purpose, and how to choose the direction of the grain.', '<blockquote><p>If it tears straight, you tore with it.</p></blockquote>', '<p><a href="https://example.org/paper">Read the whole letter</a></p>') }], { list: true }),
  item('tickets', 'mail', 'Your tickets to Utrecht', [{ from: 'rail', at: ago(5, 3), html: p('Your journey is booked.', '<ul><li><p>Out: 09:04, platform 5</p></li><li><p>Back: 17:34, platform 2</p></li></ul>'), files: [{ name: 'tickets.pdf', size: 120_000 }] }], { labels: ['travel'] }),
  item('chairs', 'task', 'Order chairs for the new office', [{ from: 'cleo', at: ago(5, 1), html: p('Eight of them, the same as we have now if they still make them.') }], { labels: ['office'], task: { done: false, due: dayText(9), who: 'me', steps: [] } }),
  item('year', 'mail', 'Papers for the yearly accounts', [
    { from: 'yara', at: ago(8, 4), html: p('Hello Robin,', 'For the accounts I still miss three things:', '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>the bank statements</p></li><li data-type="taskItem" data-checked="false"><p>the lease of the van</p></li><li data-type="taskItem" data-checked="false"><p>the list of what you bought</p></li></ul>', 'Before the end of the month would be perfect.') },
  ], { labels: ['money'], unread: true }),
  item('van', 'mail', 'The van goes to the garage', [{ from: 'bo', at: ago(11, 2), html: p('It needs new brakes. They have it on Wednesday and Thursday, so we take the bicycles.') }], { labels: ['travel'] }),
  item('key', 'mail', 'Spare key', [{ from: 'cleo', at: ago(16, 3), html: p('The spare key is with the neighbours at number 14, second bell.') }], { starred: true, labels: ['office'] }),

  item('party', 'mail', 'Who brings what', [{ from: 'mei', cc: ['ada', 'bo', 'cleo'], at: ago(2, 6), html: p('For the evening on the 20th: write behind your name what you bring. I start with a soup.') }], { until: inDays(1, 8) }),
  item('insurance', 'mail', 'Insurance of the office', [{ from: 'yara', at: ago(6, 1), html: p('Once you have the contract, send me the size of the rooms and I ask for a price.') }], { until: inDays(4, 8), labels: ['office', 'money'] }),

  item('font', 'mail', 'Licence of the typeface', [
    { from: 'me', to: ['ada'], at: ago(9, 5), html: p('Do we have a licence for the typeface on the museum map?') },
    { from: 'ada', at: ago(9, 3), html: p('Yes, for print and for the website. It is in the shared folder.') },
  ], { folder: 'done', labels: ['museum'] }),
  item('wifi', 'mail', 'Internet in the new office', [{ from: 'nora', at: ago(10, 3), html: p('There is a fibre connection in the hall. The code is on the inside of the cupboard.') }], { folder: 'done', labels: ['office'] }),
  item('timesheet', 'task', 'Fill in the hours of October', [{ from: 'me', at: ago(20, 2), html: p('Before the third.') }], { folder: 'done', task: { done: true, due: dayText(-14), who: 'me', steps: [] } }),
  item('ink', 'mail', 'The green on the box', [
    { from: 'lin', at: ago(23, 4), html: p('The green comes out a little blue on this paper. I can mix it warmer, for the same price.') },
    { from: 'me', to: ['lin'], at: ago(23, 1), html: p('Yes please, a little warmer.') },
  ], { folder: 'done' }),

  item('won', 'mail', 'You are one of our lucky winners', [{ from: 'prize', at: ago(0, 9), html: p('You have been chosen. Send us your details to receive your prize today.') }], { folder: 'spam', unread: true }),
  item('offer', 'mail', 'Last chance: 80% off everything', [{ from: 'prize', at: ago(2, 9), html: p('Only tonight.') }], { folder: 'spam', unread: true }),
  item('old', 'mail', 'Out of office', [{ from: 'cleo', at: ago(14, 8), html: p('I am away until Monday.') }], { folder: 'trash' }),
];
