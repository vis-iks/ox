import type { Booking, Person, Received, Said, State } from './model';
import { bookingsPicture, phonePicture } from './drawn';
import type { Answers, Fact, Help, KindId, Mark, Picture } from './widget/model';
import { KINDS, titleOf } from './widget/questions';

/** Who uses the button here: you, at the counter of a boat hire. */
export const YOU = 'noor';
/** Who you are when you read what came in. */
export const TEAM_YOU = 'jip';
export const PEOPLE: readonly Person[] = [
  { id: 'noor', name: 'Noor Vermaas', team: false },
  { id: 'jip', name: 'Jip Terlouw', team: true },
  { id: 'sanne', name: 'Sanne Okafor', team: true },
  { id: 'milo', name: 'Milo Brands', team: true },
  { id: 'teun', name: 'Teun Haverkamp', team: false },
  { id: 'ines', name: 'Ines Duarte', team: false },
  { id: 'karel', name: 'Karel Wijnja', team: false },
  { id: 'fatma', name: 'Fatma Yilmaz', team: false },
  { id: 'lotte', name: 'Lotte Brink', team: false },
  { id: 'oskar', name: 'Oskar Lindqvist', team: false },
  { id: 'renee', name: 'Renée Dupont', team: false },
];
export const STATES: readonly State[] = [
  { id: 'new', name: 'New', told: 'Received', tone: 'secondary' },
  { id: 'looking', name: 'Looking into it', told: 'We look into it', tone: 'info' },
  { id: 'planned', name: 'Planned', told: 'Planned', tone: 'info' },
  { id: 'busy', name: 'Being made', told: 'We are working on it', tone: 'warn' },
  { id: 'done', name: 'Done', told: 'Done', tone: 'success' },
  { id: 'no', name: 'Not now', told: 'Not for now', tone: 'secondary' },
];
export const HELP: readonly Help[] = [
  { id: 'move', title: 'Move a booking to another boat', text: 'Open the booking and choose Change boat. You see only boats that are free at that time. The customer gets a mail with the new boat.' },
  { id: 'late', title: 'What to do when a boat is back late', text: 'A boat is marked late after fifteen minutes. Call the customer from the booking, and choose Charge extra time when they are back.' },
  { id: 'deposit', title: 'Give a deposit back', text: 'Mark the boat as back and choose Deposit. It is on the account of the customer within two working days.' },
  { id: 'closed', title: 'Close for a day', text: 'Go to Settings, Opening hours, and add a closed day. Nobody can book it, and customers with a booking on that day are shown to you first.' },
  { id: 'price', title: 'Change the price of a boat', text: 'Go to Boats, choose the boat and then Prices. A new price counts for new bookings only.' },
  { id: 'export', title: 'Export the bookings', text: 'Press Export on the page Bookings. You get a file that opens in any spreadsheet.' },
];

const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
const facts = (page: string, browser: string, screen: string, errors: readonly string[] = []): readonly Fact[] => [
  { id: 'page', name: 'Page', value: page },
  { id: 'more-Version', name: 'Version', value: '4.12.0' },
  { id: 'browser', name: 'Browser', value: browser },
  { id: 'screen', name: 'Window', value: screen },
  ...(errors.length ? [{ id: 'errors', name: 'Last errors', value: `${errors.length}`, lines: errors }] : []),
];
const LAPTOP = facts('Bookings', 'Firefox 145 on Windows', '1440 × 900');
const PHONE = facts('Bookings', 'Safari 26 on iOS', '393 × 852, 3× sharp');
const picture = (id: string, name: string, src: string, width: number, height: number, marks: readonly Mark[]): Picture => ({ id, name, src, width, height, marks });
const said = (by: string, hours: number, text: string, inside = false): Said => ({ id: `${by}-${hours}`, by, at: ago(hours), text, inside });

let number = 131;
function received(kind: KindId, by: string, hours: number, answers: Answers, own: Partial<Received> = {}): Received {
  number += 1;
  return { id: `r${number}`, number, kind, by, at: ago(hours), title: titleOf(KINDS[kind], answers), answers, part: null, pictures: [], files: [], facts: LAPTOP, mail: '', state: 'new', who: null, votes: [], talk: [], doubleOf: null, unread: false, news: false, ...own };
}
/** What came in, the oldest first. */
export const RECEIVED: readonly Received[] = [
  received('idea', 'karel', 24 * 41, { want: 'See the weather next to the bookings of the day', why: 'I keep the weather open on my phone and call people when the wind picks up.', much: 'day' }, { state: 'planned', who: 'sanne', votes: ['teun', 'ines', 'fatma', 'lotte', 'oskar', 'renee'], talk: [said('sanne', 24 * 38, 'Good one. Would wind and rain per hour be enough, or do you want a warning as well?'), said('karel', 24 * 37, 'A warning above wind force 5 would save me a lot of calls.'), said('sanne', 24 * 20, 'It is on the list for January.')] }),
  received('praise', 'lotte', 24 * 33, { like: 'The new calendar saves me an hour a week. Dragging a booking to another boat is a joy.', quote: true }, { state: 'done', who: 'jip', talk: [said('jip', 24 * 32, 'Thank you Lotte, that made our day.')] }),
  received('idea', 'teun', 24 * 26, { want: 'Send customers a text message when their boat is ready', why: 'We call them, or they stand at the counter too early.', much: 'day', talk: true }, { state: 'busy', who: 'milo', votes: ['karel', 'lotte', 'oskar', 'noor'], talk: [said('milo', 24 * 24, 'Planned for the next version. Which languages do you need?'), said('teun', 24 * 24 - 2, 'Dutch, German and English.')] }),
  received('problem', 'oskar', 24 * 19, { happened: 'The price is wrong when a booking goes past midnight', expected: 'Two days, not one', bad: 'around', often: 'always', steps: ['I make a booking from 22:00 to 02:00', 'I look at the price'] }, { state: 'done', who: 'milo', votes: ['renee'], talk: [said('milo', 24 * 17, 'Found it, and it is right again since version 4.11.')] }),
  received('question', 'renee', 24 * 12, { ask: 'Can I give a customer back half of the deposit?' }, { state: 'done', who: 'jip', talk: [said('jip', 24 * 12 - 3, 'Yes. Choose Deposit in the booking and change the amount before you confirm.'), said('renee', 24 * 12 - 4, 'Found it, thank you.')] }),
  received('idea', 'ines', 24 * 9, { want: 'A dark page for the evening', why: 'I turn my screen down and then I cannot read it.', much: 'week' }, { state: 'looking', who: 'sanne', votes: ['fatma', 'teun', 'karel'] }),
  received('problem', 'noor', 24 * 6, { happened: 'The names of long boats run into the time', expected: 'The name on two lines, or cut off', bad: 'small', often: 'always' }, {
    state: 'busy', who: 'sanne', news: true, part: { name: 'Row “De Goede Verwachting”', path: 'table > tbody > tr:nth-of-type(4)' },
    pictures: [picture('p1', 'Picture 1', bookingsPicture(true), 1200, 750, [{ id: 'm1', type: 'box', tone: 'red', x: 232, y: 468, width: 330, height: 62 }, { id: 'm2', type: 'text', tone: 'red', at: { x: 600, y: 500 }, text: 'Can you read this?' }])],
    talk: [said('sanne', 24 * 5, 'Thank you for the picture, Noor. I see it too, it goes wrong from 20 letters.'), said('sanne', 5, 'It is ready and comes with the version of next week. Names go on two lines then.')],
  }),
  received('idea', 'fatma', 24 * 5, { want: 'Show the wind and rain beside today’s bookings', why: 'I look at another site every hour.', much: 'day' }, { votes: ['ines'] }),
  received('idea', 'lotte', 24 * 4, { want: 'Print a list of the boats that go out today', why: 'I write it on the board by hand.', much: 'day' }, { votes: ['oskar', 'renee'] }),
  received('problem', 'teun', 50, { happened: 'On my phone I cannot reach the button to save a booking', expected: 'That I can scroll down to it', bad: 'stuck', phone: '+31 6 555 0143', often: 'always', steps: ['I open a booking on my phone', 'I tap Change boat', 'The keyboard covers Save'] }, {
    state: 'looking', who: 'milo', facts: PHONE, part: { name: 'Button “Save”', path: 'form > footer > button:nth-of-type(2)' },
    pictures: [picture('p2', 'Picture 1', phonePicture(), 390, 780, [{ id: 'm3', type: 'arrow', tone: 'red', from: { x: 300, y: 380 }, to: { x: 320, y: 486 } }, { id: 'm4', type: 'number', tone: 'red', at: { x: 296, y: 352 } }])],
    talk: [said('milo', 46, 'Which phone is it, and do you use the browser or the app on your home screen?'), said('teun', 45, 'An iPhone, in the browser.'), said('milo', 30, 'It happens below a height of 700. We have to make the form scroll.', true)],
  }),
  received('question', 'fatma', 28, { ask: 'How do I close for the days around New Year?' }, { unread: true }),
  received('problem', 'karel', 9, { happened: 'I press Export and nothing comes', expected: 'The file with the bookings of today', bad: 'around', often: 'times', steps: ['I open Bookings', 'I press Export', 'The button turns grey and that is it'] }, {
    unread: true, votes: ['lotte'], facts: facts('Bookings', 'Chrome 143 on Windows', '1200 × 750', ['08:41 Error: The export took too long (504)']), part: { name: 'Button “Export”', path: 'main > header > button:nth-of-type(1)' },
    pictures: [picture('p3', 'Picture 1', bookingsPicture(false), 1200, 750, [{ id: 'm5', type: 'box', tone: 'red', x: 938, y: 62, width: 116, height: 52 }, { id: 'm6', type: 'arrow', tone: 'red', from: { x: 780, y: 190 }, to: { x: 926, y: 106 } }, { id: 'm7', type: 'number', tone: 'red', at: { x: 760, y: 208 } }])],
  }),
  received('problem', 'ines', 3, { happened: 'The export of the bookings does nothing', bad: 'stuck', phone: '+31 6 555 0127', often: 'always' }, { unread: true, facts: facts('Bookings', 'Edge 143 on Windows', '1536 × 864', ['14:02 Error: The export took too long (504)', '14:05 Error: The export took too long (504)']) }),
  received('praise', 'oskar', 1.4, { like: 'The mail to customers looks great now' }, { unread: true }),
];

export const BOOKINGS: readonly Booking[] = [
  { id: 'b1', boat: 'Fuut', who: 'Family Roos', people: 5, from: '09:30', to: '12:30', euros: 95, state: 'back' },
  { id: 'b2', boat: 'Aalscholver', who: 'Hidde Postma', people: 2, from: '10:00', to: '13:00', euros: 60, state: 'late' },
  { id: 'b3', boat: 'Waterhoen', who: 'Anna Kowalska', people: 4, from: '10:30', to: '16:30', euros: 140, state: 'out' },
  { id: 'b4', boat: 'De Goede Verwachting', who: 'Studio Lindhout', people: 11, from: '11:00', to: '17:00', euros: 385, state: 'out' },
  { id: 'b5', boat: 'IJsvogel', who: 'Mats Eriksen', people: 2, from: '13:00', to: '15:00', euros: 45, state: 'out' },
  { id: 'b6', boat: 'Fuut', who: 'Priya Raman', people: 6, from: '14:00', to: '18:00', euros: 125, state: 'due' },
  { id: 'b7', boat: 'Meerkoet', who: 'Rowing club De Bocht', people: 8, from: '14:30', to: '16:30', euros: 90, state: 'due' },
  { id: 'b8', boat: 'Aalscholver', who: 'Joost Hamer', people: 3, from: '15:00', to: '19:00', euros: 80, state: 'due' },
];
