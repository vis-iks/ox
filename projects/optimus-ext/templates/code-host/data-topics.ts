import type { Reaction } from 'optimus-ext/reactions';
import { commitNamed, hoursAgo } from './data-code';
import { PEOPLE } from './data-people';
import type { Change, Entry, Remark, Topic, Verdict } from './model';

const liked = (emoji: string, ...people: readonly string[]): Reaction => ({ emoji, count: people.length, mine: people.includes('robin'), people: people.filter((id) => id !== 'robin').map((id) => PEOPLE.find((person) => person.id === id)!.name) });
const p = (...parts: readonly string[]): string => parts.map((part) => (part.startsWith('<') ? part : `<p>${part}</p>`)).join('');
let made = 0;
const said = (author: string, hours: number, html: string, reactions?: readonly Reaction[]): Entry => ({ id: `d${++made}`, kind: 'comment', author, at: hoursAgo(hours), html, reactions });
const did = (author: string, hours: number, icon: string, text: string): Entry => ({ id: `d${++made}`, kind: 'event', author, at: hoursAgo(hours), icon: `pi pi-${icon}`, text });
const judged = (author: string, hours: number, verdict: Verdict, html = ''): Entry => ({ id: `d${++made}`, kind: 'review', author, at: hoursAgo(hours), verdict, html });
const remark = (author: string, hours: number, html: string, suggestion?: string): Remark => ({ id: `d${++made}`, author, at: hoursAgo(hours), html, suggestion });

type More = Partial<Pick<Topic, 'labels' | 'assignees' | 'milestone' | 'pinned' | 'locked' | 'followed' | 'reactions' | 'entries' | 'state' | 'reason' | 'links' | 'change'>>;
const topic = (number: number, author: string, hours: number, title: string, html: string, more: More = {}): Topic => ({ number, author, at: hoursAgo(hours), title, html, state: 'open', labels: [], assignees: [], entries: [], ...more });
/** One that is over: closed by someone, some hours ago. */
const over = (number: number, author: string, hours: number, title: string, html: string, by: string, closed: number, more: More = {}): Topic =>
  topic(number, author, hours, title, html, { state: 'closed', reason: 'done', ...more, entries: [...(more.entries ?? []), did(by, closed, 'check-circle', more.reason === 'not planned' ? 'closed this as not planned' : 'closed this as done')] });
const change = (from: string, reviewers: Change['reviewers'] = {}, more: Partial<Change> = {}): Change => ({ from, into: 'main', reviewers, threads: [], ...more });
/** A pull request that went in as one commit on the main branch. */
const merged = (number: number, author: string, hours: number, title: string, from: string, by: string, after: number, more: More = {}): Topic => {
  const commit = commitNamed(`${title} (#${number})`);
  return topic(number, author, hours, title, p('See the title: small, and one thing.'), {
    state: 'merged',
    ...more,
    change: change(from, { [by]: 'approved' }, { fixed: { base: commit.parents[0], head: commit.sha }, mergedAs: commit.sha }),
    entries: [...(more.entries ?? []), judged(by, after + 1, 'approved', p('Works for me.')), did(author, after, 'check-circle', `merged this as <code>${commit.sha.slice(0, 7)}</code>`)],
  });
};

export const TOPICS: readonly Topic[] = [
  topic(63, 'sam', 1.5, 'Can the map show opening hours?', p('We have forty small museums in town and visitors keep asking which ones are open today. A line under the name would be enough.', 'Is there a place for that in the panel, or should we put it in the name?'), { labels: ['question'], entries: [said('mei', 1, p('Not yet. #36 is about more text per place, and hours would fit there. I will think along.'))] }),
  topic(62, 'iris', 9, 'Arrow keys jump two places in the list', p('With the focus in the list, one press on the down arrow skips a place.', '<ol><li><p>Open the panel</p></li><li><p>Press Tab until the first place has the focus</p></li><li><p>Press the down arrow once</p></li></ol>', 'I expected the second place and got the third. Firefox and Chrome do the same.'), { labels: ['bug', 'access'], milestone: '1.5', assignees: ['robin'], followed: true, reactions: [liked('👍', 'ada', 'sam')], entries: [did('iris', 9, 'tag', 'added the labels Bug and Accessibility'), said('robin', 8, p('Both the list and the page listen to the key. I will have a look this week.')), did('robin', 8, 'user', 'took this on')] }),
  topic(61, 'jules', 19, 'Your own tiles, with two examples', p('Two examples for people who want another background: tiles from the internet, and a drawing of your own.', 'Still a draft: I want to try the second one with a real drawing first. Part of #44.'), { labels: ['docs'], milestone: '1.5', change: change('docs-tiles', {}, { draft: true }), entries: [said('noor', 12, p('I have a drawing of the old harbour you can use, I will send it over.'), [liked('🎉', 'jules')])] }),
  topic(60, 'ada', 47, 'The panel as a sheet at the bottom of a phone', p('On a phone the panel covered the map. Now it is a sheet at the bottom, at most 60% high.', 'Closes #51.'), {
    labels: ['design'], assignees: ['ada'], milestone: '1.5', followed: true,
    change: change('panel-on-a-phone', { robin: 'waiting', iris: 'approved' }),
    entries: [did('ada', 47, 'user', 'asked Robin de Vries and Iris Lindqvist-van Amerongen for a review'), judged('iris', 40, 'approved', p('Tried it with a screen reader, the order is right.')), said('ada', 26, p('The main branch changed the same lines in the meantime. Which width do we keep, @robin?'))],
  }),
  topic(59, 'noor', 51, 'Keep a marker once it is drawn', p('Every time the map moved, each marker was drawn again. With 5,000 places that took most of the time.', '<ul><li><p>One picture per colour, kept in memory</p></li><li><p>A test that it is drawn once</p></li></ul>', 'Closes #54.'), {
    labels: ['speed'], assignees: ['noor'], milestone: '1.5', followed: true,
    change: change('marker-cache', { robin: 'waiting', bo: 'approved' }, {
      threads: [
        { id: 't1', path: 'src/markers.ts', side: 'new', line: 5, resolved: false, remarks: [remark('mei', 24, p('What if someone uses a colour per place? Then this grows without an end.')), remark('noor', 23, p('Good point. Most maps have five to ten colours. Shall I clear it at a hundred?')), remark('mei', 22, p('Yes, that is plenty.'))] },
        { id: 't2', path: 'src/markers.ts', side: 'new', line: 1, resolved: false, remarks: [remark('bo', 21, p('A name that says what the key is reads easier.'), 'const drawn = new Map<string, ImageData>(); // by colour')] },
        { id: 't3', path: 'tests/markers.test.ts', side: 'new', line: 5, resolved: true, remarks: [remark('bo', 27, p('Maybe also a test with two colours?')), remark('noor', 26.5, p('Added.'))] },
      ],
    }),
    entries: [did('noor', 51, 'user', 'asked Robin de Vries and Bo Janssen for a review'), said('noor', 28, p('Measured on my laptop: from 41 ms to 6 ms per frame.'), [liked('🎉', 'ada', 'mei', 'robin'), liked('👍', 'bo')]), judged('bo', 21, 'approved', p('One small thing about a name, not worth waiting for.'))],
  }),
  topic(58, 'mei', 56, 'Keep the search in view', p('Puts the search box in a header of its own. The list scrolls under it.', 'Closes #57.', 'To try it: open the panel with more than twenty places and scroll.'), {
    labels: ['design'], assignees: ['mei'], milestone: '1.5', followed: true,
    change: change('sticky-search', { ada: 'approved', robin: 'waiting' }, { threads: [{ id: 't4', path: 'src/panel.css', side: 'new', line: 17, resolved: false, remarks: [remark('ada', 2.5, p('Can the list keep a little room at the bottom? The last place sits right on the edge.'), '  flex: 1;\n  padding-bottom: 1rem;')] }] }),
    entries: [did('mei', 56, 'user', 'asked Ada Vermeer for a review'), did('mei', 6, 'refresh', 'put the branch on top of <code>main</code> again'), did('mei', 3, 'user', 'asked Robin de Vries for a review'), judged('ada', 2.5, 'approved', p('Looks calm. One small question about the list.'))],
  }),
  topic(57, 'ada', 60, 'Keep the search box at the top while the list scrolls', p('On a long list the search box scrolls away, and you have to go back up to change a word. It should stay where it is.', 'The box itself was fixed in #42, this is about the panel around it.'), { labels: ['design'], assignees: ['mei'], milestone: '1.5', reactions: [liked('👍', 'bo', 'mei', 'sam')], followed: true, entries: [did('ada', 60, 'tag', 'added the label Design'), said('mei', 58, p('I will take this one. A header that sticks is not enough in Safari, so I make only the list scroll.')), did('mei', 58, 'user', 'took this on')] }),
  topic(56, 'bo', 66, 'Tell people what changes in 2.0', p('We change how a place is written down in 2.0. Let us collect here what people have to do.', '<ul class="ox-rich-text-tasks"><li class="ox-rich-text-done"><p>List what changes</p></li><li><p>Write a page about moving over</p></li><li><p>A warning in the console for the old way</p></li></ul>'), { labels: ['docs'], milestone: '2.0', pinned: true, assignees: ['bo', 'jules'], entries: [did('bo', 65, 'thumbtack', 'pinned this')] }),
  topic(55, 'sam', 70, 'Two maps on one page share their search', p('We show the ground floor and the first floor under each other. What I type in one search box also appears in the other.'), { labels: ['bug'], entries: [said('mei', 66, p('Do you make the two maps from the same options object? Then they share the list of places.')), said('sam', 65, p('Yes, that is it. With two objects it works, but it did surprise me.')), did('mei', 64, 'tag', 'added the label Bug')] }),
  topic(54, 'noor', 100, 'Moving the map stutters with 5,000 places', p('Below 1,000 places all is well. With 5,000 a frame takes 41 ms, and nearly all of it is drawing markers.'), { labels: ['speed', 'bug'], milestone: '1.5', assignees: ['noor'], reactions: [liked('👀', 'robin', 'mei')], entries: [said('robin', 98, p('We draw every marker again each time. Most of them are the same picture.')), did('noor', 97, 'user', 'took this on')] }),
  topic(53, 'jules', 118, 'Translate the words in the routes', p('`Left into Canal Street` should be in the language of the page. Dutch and French would already help a lot.').replace(/`(.+?)`/, '<code>$1</code>'), { labels: ['feature', 'start'], milestone: '2.0', entries: [said('iris', 110, p('I can do Swedish.'), [liked('❤️', 'jules')])] }),
  topic(52, 'ada', 130, 'A lighter street colour in the dark', p('The streets are nearly white on black now. A grey that is one step darker reads calmer.'), { labels: ['design', 'start'] }),
  topic(51, 'sam', 140, 'On a phone the panel hides the map', p('When I open the list on my phone, the map is gone and I do not see where the place is.'), { labels: ['bug', 'design'], milestone: '1.5', assignees: ['ada'], reactions: [liked('👍', 'iris', 'jules', 'noor', 'robin')], entries: [said('ada', 60, p('A sheet at the bottom that leaves half of the map free. I will make it.')), did('ada', 60, 'user', 'took this on')] }),
  topic(50, 'mei', 160, 'Search in the text of a place, not only its name', p('`museum` finds the City museum, `paintings` finds nothing, although it is in the text.').replace(/`(.+?)`/g, '<code>$1</code>'), { labels: ['feature'], milestone: '2.0', links: [] }),
  merged(49, 'noor', 170, 'Only draw what is in view', 'only-in-view', 'robin', 96, { labels: ['speed'], milestone: '1.5' }),
  over(48, 'ada', 180, 'The map jumps back when the colours change', p('Switch between light and dark: the map goes back to where it started.'), 'robin', 30, { labels: ['bug'], milestone: '1.5', assignees: ['robin'], entries: [said('robin', 31, p('Found it: the map is made again with the options of the start.'))] }),
  topic(47, 'iris', 190, 'Say each step of a route aloud', p('Someone who does not see the line needs the steps as a list, and the next one read out while walking.'), { labels: ['feature', 'access'], milestone: '2.0', reactions: [liked('❤️', 'mei', 'sam')] }),
  merged(46, 'ada', 200, 'Fold the panel with a key', 'fold-panel', 'iris', 175, { labels: ['feature', 'access'], milestone: '1.4' }),
  topic(45, 'bo', 215, 'The tests take nine minutes on a busy day', p('Most of it is waiting for a browser. Can we run the search and route tests without one?'), { labels: ['speed'], assignees: ['bo'] }),
  topic(44, 'jules', 230, 'A page about using your own tiles', p('The question comes back every month. One page with two examples would answer it.'), { labels: ['docs'], milestone: '1.5', assignees: ['jules'] }),
  merged(43, 'mei', 262, 'Draw the focus ring outside the search box', 'focus-ring', 'ada', 250, { labels: ['bug'], milestone: '1.4' }),
  over(42, 'ada', 300, 'The search box jumps when it gets the focus', p('The border gets one pixel thicker and everything under it moves.'), 'mei', 250, { labels: ['bug', 'design'], milestone: '1.4', assignees: ['mei'] }),
  merged(41, 'iris', 330, 'Give the panel a name', 'panel-name', 'bo', 320, { labels: ['access'] }),
  over(40, 'iris', 350, 'A screen reader calls the panel "complementary"', p('It needs a name: "Places".'), 'iris', 320, { labels: ['access', 'bug'], milestone: '1.4' }),
  topic(39, 'noor', 400, 'Buildings with a height', p('A first try is on the branch <code>try-3d</code>. It is slow, but it looks nice.'), { labels: ['feature'], milestone: 'someday', assignees: ['noor'] }),
  merged(38, 'ada', 480, 'Colours for light and dark', 'dark-colours', 'robin', 470, { labels: ['design'], milestone: '1.4' }),
  over(37, 'robin', 520, 'Follow the colours of the page', p('A white map on a dark page hurts.'), 'ada', 470, { labels: ['design'], milestone: '1.4' }),
  topic(36, 'sam', 560, 'Room for more text about a place', p('A name is not enough for us. A few lines and a link would do.'), { labels: ['feature'], milestone: '2.0', reactions: [liked('👍', 'ada', 'jules', 'mei')] }),
  over(35, 'jules', 600, 'Show how to add a route', p('There is no example with a route yet.'), 'jules', 560, { labels: ['docs'], milestone: '1.4' }),
  over(34, 'sam', 650, 'A map inside a map', p('A small overview in the corner.'), 'ada', 630, { labels: ['feature'], reason: 'not planned', entries: [said('ada', 631, p('It takes room on every map for something few people use. The button that shows everything does the same.'))] }),
  over(33, 'mei', 720, 'Steps in words beside a route', p('The line alone does not say which street to take.'), 'mei', 640, { labels: ['feature'], milestone: '1.4' }),
  topic(32, 'bo', 760, 'Measure the size of the package on every change', p('It grew by 12 kB in a month and nobody saw it.'), { labels: ['speed', 'start'] }),
  over(31, 'sam', 940, 'Searching for "musem" finds nothing', p('Visitors type fast. One wrong letter and the list is empty.'), 'mei', 900, { labels: ['bug'] }),
  topic(30, 'iris', 980, 'Enough contrast for the names on water', p('Dark blue on blue is 3.1 to 1. It should be 4.5.'), { labels: ['access', 'design', 'start'] }),
  topic(29, 'noor', 1010, 'Two buttons to zoom', p('For people without a wheel.'), { state: 'closed', labels: ['feature'], change: change('zoom-buttons', { ada: 'changes' }, { fixed: { base: commitNamed('Two buttons to zoom').parents[0], head: commitNamed('Two buttons to zoom').sha } }), entries: [judged('ada', 1000, 'changes', p('Can they look like the other buttons of the page? These are a style of their own.')), said('noor', 990, p('I will start over with the new button.')), did('noor', 990, 'times-circle', 'closed this')] }),
  over(28, 'jules', 1220, 'Where do I start?', p('The readme says what it is, not how to use it.'), 'jules', 1180, { labels: ['docs', 'question'] }),
  over(27, 'sam', 1320, 'Dots in the colour of the place', p('Names on the map overlap. A dot with a colour would be easier to read.'), 'noor', 1300, { labels: ['design'] }),
  topic(26, 'robin', 1400, 'Look for a new name', p('There are three other packages called town map. Ideas are welcome, there is no hurry.'), { labels: ['question'], milestone: 'someday', locked: true, entries: [said('sam', 1390, p('Stroll?')), said('jules', 1388, p('Pocket town.'), [liked('😄', 'ada', 'bo')]), did('robin', 1200, 'lock', 'locked this talk')] }),
  over(25, 'mei', 1450, 'One type for a place, everywhere', p('The search, the list and the routes each have a type of their own for the same thing.'), 'mei', 1100, { labels: ['feature'], milestone: '2.0' }),
  over(24, 'bo', 1500, 'Build for the browsers of today only', p('Half of the package is there for browsers nobody uses any more.'), 'bo', 1050, { labels: ['speed'], milestone: '2.0', reactions: [liked('🎉', 'noor', 'robin')] }),
  over(23, 'robin', 1700, 'Zooming is not smooth', p('The wheel jumps a whole step at a time.'), 'robin', 1620, { labels: ['bug'] }),
];
