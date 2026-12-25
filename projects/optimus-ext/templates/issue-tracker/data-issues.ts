import { hoursAgo } from './data';
import type { Entry, Issue, IssueLink, Kind, Priority } from './model';
import { dayFromNow } from './words';

type Extra = Partial<Omit<Issue, 'key' | 'kind' | 'title' | 'made' | 'done'>> & { readonly made?: number; readonly done?: number };
/** `made` and `done` in days ago. */
const issue = (number: number, kind: Kind, title: string, { made = 30, done, ...extra }: Extra = {}): Issue => ({
  key: `FER-${number}`, kind, title, html: '', status: done === undefined ? 'todo' : 'done', priority: 'normal', assignee: null, author: 'robin', labels: [], points: null, epic: null, parent: null, sprint: null, due: null,
  made: hoursAgo(made * 24), done: done === undefined ? null : hoursAgo(done * 24 + 3), flagged: false, watched: false, estimate: null, links: [], entries: [], ...extra,
});
const epic = (number: number, title: string, color: string, from: number | null, to: number | null, html: string, extra: Extra = {}): Issue =>
  issue(number, 'epic', title, { made: 70, color: `var(--p-${color}-500)`, from: from === null ? null : dayFromNow(from), to: to === null ? null : dayFromNow(to), html, ...extra });
const said = (id: string, author: string, hours: number, html: string, extra: Partial<Entry> = {}): Entry => ({ id, kind: 'comment', author, at: hoursAgo(hours), html, ...extra });
const did = (id: string, author: string, hours: number, icon: string, text: string): Entry => ({ id, kind: 'event', author, at: hoursAgo(hours), icon: `pi pi-${icon}`, text });
const worked = (id: string, author: string, hours: number, spent: number): Entry => ({ id, kind: 'work', author, at: hoursAgo(hours), spent: spent * 3600 });
const link = (kind: IssueLink['kind'], number: number): IssueLink => ({ kind, key: `FER-${number}` });
const part = (number: number, parent: number, title: string, assignee: string | null, done?: number): Issue => issue(number, 'part', title, { parent: `FER-${parent}`, assignee, made: 7, done, status: done === undefined ? 'todo' : 'done' });
const [TICKET, LIVE, BIKE, OFFLINE, PASS] = ['FER-1', 'FER-2', 'FER-3', 'FER-4', 'FER-5'];
const p = (text: string): string => `<p>${text}</p>`;
const [urgent, high, low]: readonly Priority[] = ['urgent', 'high', 'low'];

/** An app to buy a ticket for the ferry. The order is the order of the board and the backlog. */
export const ISSUES: readonly Issue[] = [
  epic(1, 'Buy a ticket', 'violet', -50, 4, p('From picking a crossing to a ticket on the screen, in under a minute.'), { status: 'doing', assignee: 'bo' }),
  epic(2, 'Know when it leaves', 'sky', -64, 12, p('The timetable as it really is today, with delays and other quays.'), { status: 'doing', assignee: 'noor' }),
  epic(3, 'Bring your bike', 'amber', -8, 19, p('Half of the people on board have a bike. There is not always room for it.'), { status: 'doing', assignee: 'mei' }),
  epic(4, 'Works without a connection', 'emerald', 6, 40, p('There is no signal halfway across the water, and that is where the ticket is checked.')),
  epic(5, 'Season pass', 'pink', 34, 75, p('Pay once, cross all year.')),

  // The sprint that runs now.
  issue(24, 'story', 'Show how late the ferry is', {
    epic: LIVE, sprint: 's5', status: 'doing', assignee: 'mei', priority: high, points: 5, labels: ['speed'], made: 12, watched: true, estimate: 57_600, due: dayFromNow(1),
    html: `${p('As someone on the quay I want to see how late the ferry is, so I know if I can still get a coffee.')}<h3>It is ready when</h3><ul class="ox-rich-text-tasks"><li class="ox-rich-text-done"><p>the time from the timetable is crossed out and the new one is beside it</p></li><li class="ox-rich-text-done"><p>it changes by itself, without a reload</p></li><li><p>a screen reader says it once, not every minute</p></li></ul>`,
    links: [link('blocks', 29), link('relates', 35)],
    entries: [
      did('e1', 'robin', 190, 'calendar', 'put this in Sprint 5'),
      did('e2', 'mei', 74, 'arrow-right', 'moved this from To do to In progress'),
      worked('w1', 'mei', 50, 5),
      said('c1', 'noor', 30, p('The harbour sends the position every 20 seconds. I turn that into minutes on our side, so the app only gets a number.'), { reactions: [{ emoji: '👍', count: 2, mine: true }] }),
      worked('w2', 'mei', 26, 4.5),
      said('c2', 'mei', 2, p('<span data-type="mention" class="ox-rich-text-mention" data-id="robin" data-label="robin" data-mention-suggestion-char="@">@robin</span> do we show a delay under three minutes? It jumps between 0 and 2 all the time.')),
    ],
  }),
  part(41, 24, 'Get the position from the harbour', 'noor', 3),
  part(42, 24, 'Draw the old and the new time', 'mei', 1),
  part(43, 24, 'Say it once in a screen reader', 'iris'),
  issue(27, 'story', 'Say how many bikes still fit', {
    epic: BIKE, sprint: 's5', status: 'todo', assignee: 'robin', points: 3, made: 10, watched: true, due: dayFromNow(4),
    html: p('A number beside every crossing: <strong>12 bikes fit</strong>, <strong>nearly full</strong> or <strong>full</strong>. The crew counts them on board.'),
    links: [link('blocked', 28)],
    entries: [did('e1', 'iris', 22, 'user', 'gave this to Robin de Vries')],
  }),
  issue(28, 'task', 'A button for the crew to count bikes', {
    epic: BIKE, sprint: 's5', status: 'review', assignee: 'mei', points: 3, made: 10, labels: ['design'], estimate: 28_800,
    html: p('A big plus and minus that also work with gloves on.'), links: [link('blocks', 27)],
    entries: [worked('w1', 'mei', 100, 6), did('e1', 'mei', 28, 'arrow-right', 'moved this from In progress to In review')],
  }),
  issue(31, 'bug', 'Refund a ticket for a crossing that is cancelled', {
    epic: TICKET, sprint: 's5', status: 'doing', assignee: 'bo', priority: urgent, points: 5, made: 4, labels: ['payments'], flagged: true, author: 'iris', due: dayFromNow(-1),
    html: `<h3>What happens</h3>${p('The crossing is cancelled, the ticket stays valid and nobody gets their money back.')}<h3>What should happen</h3>${p('The money goes back within a day, with a message that says so.')}`,
    entries: [did('e1', 'bo', 60, 'arrow-right', 'moved this from To do to In progress'), said('c1', 'bo', 5, p('I cannot go on: the bank has to turn on refunds for our account first. I asked them this morning.')), did('e2', 'bo', 5, 'flag', 'flagged this')],
  }),
  issue(26, 'story', 'Add a bike to your ticket', {
    epic: BIKE, sprint: 's5', status: 'review', assignee: 'ada', points: 5, made: 11, labels: ['design', 'payments'],
    html: p('One switch above the price. The price changes at once.'),
    entries: [said('c1', 'ada', 49, p('The new icons are in the file. The one with the basket was the clearest in the test on the quay.'), { reactions: [{ emoji: '🎉', count: 1, mine: false }] })],
  }),
  issue(32, 'bug', 'The date jumps back a day after midnight', { epic: LIVE, sprint: 's5', status: 'todo', assignee: 'noor', priority: high, points: 2, made: 3, author: 'iris', html: p('Look at the night ferry of 00:15. Seen on two phones.'), labels: ['android'] }),
  issue(33, 'task', 'Larger text does not fit on the ticket', { epic: TICKET, sprint: 's5', status: 'doing', assignee: 'iris', points: 2, made: 9, labels: ['access'], html: p('With the text at 200 % the name of the quay runs under the code.') }),
  issue(29, 'story', 'A message when your ferry is late', { epic: LIVE, sprint: 's5', status: 'todo', assignee: null, points: 3, made: 9, html: p('Only for a crossing you have a ticket for, and only from five minutes.'), links: [link('blocked', 24)] }),
  issue(34, 'task', 'Words for a full ferry', { epic: BIKE, sprint: 's5', status: 'done', done: 2, assignee: 'ada', priority: low, points: 1, made: 8, labels: ['copy'] }),
  issue(25, 'story', 'Pick the quay on a map', { epic: LIVE, sprint: 's5', status: 'done', done: 4, assignee: 'noor', points: 5, made: 20 }),
  issue(30, 'task', 'A bike has its own price', { epic: BIKE, sprint: 's5', status: 'done', done: 6, assignee: 'bo', points: 2, made: 11, labels: ['payments'] }),
  issue(23, 'bug', 'The code on the ticket is too dark to scan', { epic: TICKET, sprint: 's5', status: 'done', done: 1, assignee: 'ada', priority: high, points: 2, made: 13, labels: ['access'] }),

  // The sprint after that.
  issue(35, 'story', 'Show the last known timetable without a connection', { epic: OFFLINE, sprint: 's6', assignee: 'noor', points: 5, made: 8, labels: ['offline'], html: p('With the time it was loaded above it.'), links: [link('relates', 24)] }),
  issue(36, 'story', 'Keep your ticket on the phone', { epic: OFFLINE, sprint: 's6', assignee: 'mei', priority: high, points: 8, made: 8, labels: ['offline'], html: p('It has to open in the middle of the harbour, in flight mode.') }),
  issue(37, 'task', 'Check a ticket without a connection', { epic: OFFLINE, sprint: 's6', points: 5, made: 7, labels: ['offline', 'payments'] }),

  // The backlog.
  issue(38, 'bug', 'Two taps on Pay give two tickets', { epic: TICKET, priority: urgent, points: 3, made: 2, author: 'iris', labels: ['payments'], html: p('Seen twice on a slow connection. The second one is refunded by hand now.') }),
  issue(39, 'story', 'Buy a ticket for someone else', { epic: TICKET, points: 5, made: 25 }),
  issue(40, 'story', 'A ticket for a group', { epic: TICKET, points: 8, made: 25, priority: low }),
  issue(44, 'story', 'Pay with the ticket money of your work', { epic: TICKET, made: 18, labels: ['payments'] }),
  issue(45, 'story', 'See which quay is easy with a wheelchair', { epic: LIVE, points: 3, made: 16, labels: ['access'], assignee: 'iris' }),
  issue(46, 'task', 'Reserve a place for a cargo bike', { epic: BIKE, points: 5, made: 9 }),
  issue(47, 'story', 'Buy a season pass', { epic: PASS, points: 8, made: 14 }),
  issue(48, 'story', 'Stop or pause your season pass', { epic: PASS, made: 14 }),
  issue(49, 'story', 'A season pass on two phones', { epic: PASS, made: 13, priority: low }),
  issue(50, 'task', 'Start the app in under two seconds', { points: 5, made: 21, labels: ['speed', 'android'], assignee: 'mei' }),
  issue(51, 'bug', 'The app forgets the language after an update', { points: 1, made: 6, priority: low, author: 'ada', labels: ['android'] }),
  issue(52, 'task', 'Ask ten people on the quay what they miss', { points: 2, made: 5, assignee: 'ada' }),

  // Finished before.
  issue(22, 'story', 'Show the ticket on board', { epic: TICKET, sprint: 's4', done: 10, assignee: 'mei', points: 8, made: 40 }),
  issue(21, 'story', 'Pay with your bank', { epic: TICKET, sprint: 's4', done: 13, assignee: 'bo', points: 8, made: 41, labels: ['payments'] }),
  issue(20, 'task', 'A receipt by email', { epic: TICKET, sprint: 's4', done: 16, assignee: 'bo', points: 3, made: 38, labels: ['payments', 'copy'] }),
  issue(19, 'bug', 'The price shows three decimals', { epic: TICKET, sprint: 's4', done: 20, assignee: 'iris', points: 1, made: 24 }),
  issue(18, 'task', 'Brighten the screen when the ticket opens', { epic: TICKET, sprint: 's4', done: 11, assignee: 'ada', points: 4, made: 30, labels: ['access'] }),
  issue(17, 'story', 'Choose how many people go', { epic: TICKET, sprint: 's3', done: 25, assignee: 'mei', points: 5, made: 48 }),
  issue(16, 'story', 'Choose a crossing', { epic: TICKET, sprint: 's3', done: 28, assignee: 'mei', points: 8, made: 50 }),
  issue(15, 'task', 'An account without a password', { epic: TICKET, sprint: 's3', done: 32, assignee: 'bo', points: 6, made: 50 }),
  issue(14, 'story', 'Ferries of tomorrow and later', { epic: LIVE, sprint: 's2', done: 39, assignee: 'noor', points: 8, made: 58 }),
  issue(13, 'story', 'Search a quay by name', { epic: LIVE, sprint: 's2', done: 42, assignee: 'mei', points: 5, made: 58 }),
  issue(12, 'task', 'Times on a wide screen', { epic: LIVE, sprint: 's2', done: 46, assignee: 'ada', points: 8, made: 57, labels: ['design'] }),
  issue(11, 'story', 'The timetable of today', { epic: LIVE, sprint: 's1', done: 53, assignee: 'noor', points: 8, made: 66 }),
  issue(10, 'task', 'Colours that are easy to read in the sun', { epic: LIVE, sprint: 's1', done: 57, assignee: 'ada', points: 6, made: 66, labels: ['access', 'design'] }),
];
