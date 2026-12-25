import { CONTACTS, DEALS } from './data-book';
import { daysAgo, hoursAgo } from './data';
import type { Activity, ActivityKind, Ref } from './model';
import { dayFromNow, money } from './words';

const p = (...lines: readonly string[]): string => lines.map((line) => `<p>${line}</p>`).join('');
/** What is about a deal is also about its company and its people. */
function around(ref: Ref): readonly Ref[] {
  const [kind, id] = ref.split('/');
  if (kind === 'deal') {
    const deal = DEALS.find((own) => own.id === id)!;
    return [ref, ...(deal.company ? [`company/${deal.company}` as const] : []), ...deal.people.map((own) => `person/${own}` as const)];
  }
  const person = CONTACTS.find((own) => own.id === id);
  return person?.company ? [ref, `company/${person.company}`] : [ref];
}
let made = 0;
const item = (kind: ActivityKind, author: string, about: Ref, title: string, rest: Partial<Activity>): Activity => ({ id: `a${++made}`, kind, author, owner: author, about: around(about), title, html: '', made: daysAgo(30), due: null, done: null, ...rest });
const was = (kind: ActivityKind, author: string, about: Ref, hours: number, title: string, html = '', rest: Partial<Activity> = {}): Activity => item(kind, author, about, title, { html, made: hoursAgo(hours), done: hoursAgo(hours), ...rest });
const plan = (kind: ActivityKind, owner: string, about: Ref, due: string, title: string, rest: Partial<Activity> = {}): Activity => item(kind, owner, about, title, { due, made: daysAgo(4), ...rest });

export const ACTIVITIES: readonly Activity[] = [
  ...DEALS.map(({ id, owner, made: at }) => item('event', owner ?? 'robin', `deal/${id}`, 'made this deal', { icon: 'pi pi-plus', made: at, done: at })),
  ...DEALS.filter(({ closed }) => closed).map(({ id, owner, closed, reason, value }) => item('event', owner!, `deal/${id}`, reason ? `lost this deal: ${reason.toLowerCase()}` : `won this deal, ${money(value)}`, { icon: reason ? 'pi pi-times-circle' : 'pi pi-trophy', made: closed!, done: closed })),

  was('note', 'robin', 'deal/d1', 1300, '', p('They sail with eight ferries and plan them in a spreadsheet that only Ingrid understands. <strong>Erik from IT has to agree</strong>, so ask what he needs.'), { pinned: true }),
  was('meeting', 'robin', 'deal/d1', 900, 'Demo with their own timetable', p('It went well. They want the rosters too.'), { length: 5400, place: 'Ålesund' }),
  was('email', 'robin', 'deal/d1', 330, 'Our offer for Nordfjord Ferries', p('Hi Ingrid,', 'Here is the offer we talked about: planning and rosters for eight ferries, with 10 % off the planning in the first year.', 'Kind regards,<br>Robin'), { to: ['p1', 'p2'], opened: hoursAgo(310) }),
  was('event', 'robin', 'deal/d1', 96, 'moved this from Offer to Signing', '', { icon: 'pi pi-arrow-right' }),
  was('call', 'robin', 'deal/d1', 50, 'Call with Erik Solberg', p('He wants to know where the data is kept. In Europe is fine for them.'), { length: 720, outcome: 'Spoke to them' }),
  was('email', 'robin', 'deal/d1', 1.5, 'We can sign this week', p('Hi Robin,', 'Erik has no questions any more. We can sign this week. Can you send the contract to me, and a copy to our board?', 'Ingrid'), { inbound: 'p1', to: [] }),
  plan('task', 'robin', 'deal/d1', dayFromNow(0), 'Send the contract to Ingrid'),
  plan('meeting', 'robin', 'deal/d1', `${dayFromNow(3)}T10:00`, 'Sign, and plan the training', { length: 3600, place: 'Video call' }),

  was('email', 'robin', 'deal/d2', 200, 'Our offer for Port of Vlissingen', p('Hi Joris,', 'As promised, the price for six quays with four screens.', 'Kind regards,<br>Robin'), { to: ['p9'], opened: null }),
  was('call', 'robin', 'deal/d2', 55, 'Call with Joris Maes', '', { outcome: 'No answer' }),
  plan('call', 'robin', 'deal/d2', dayFromNow(-1), 'Ask Joris about the offer'),
  was('email', 'bo', 'deal/d3', 590, 'Our offer for Costa Verde Ferries', p('Hola Tomás,', 'The offer for all fourteen ships, with 15 % off because you take everything.', 'Kind regards,<br>Bo'), { to: ['p3'], opened: hoursAgo(5) }),
  was('note', 'bo', 'deal/d3', 400, '', p('Their board meets on the first Monday of the month. No answer before that.')),
  plan('call', 'bo', 'deal/d3', dayFromNow(-3), 'Did the board say yes?'),
  plan('meeting', 'bo', 'deal/d4', `${dayFromNow(1)}T14:30`, 'Demo of the rosters', { length: 3600, place: 'Video call' }),
  was('call', 'bo', 'deal/d4', 280, 'Call with Piotr Nowak', p('Nine ships, crews change every two weeks.'), { length: 1500, outcome: 'Spoke to them' }),
  was('meeting', 'ada', 'deal/d5', 460, 'Demo on the island', p('Sanne likes it, but finds it a lot of money for four boats.'), { length: 3600, place: 'Texel' }),
  plan('task', 'robin', 'deal/d6', dayFromNow(1), 'Make a drawing with the two new quays'),
  was('email', 'robin', 'deal/d6', 70, 'Our offer for Veerhaven Harlingen', p('Hi Hanneke,', 'Two more quays at the price you know.', 'Kind regards,<br>Robin'), { to: ['p5'], opened: hoursAgo(66) }),
  plan('call', 'bo', 'deal/d7', dayFromNow(2), 'How many boats sail in winter?'),
  was('call', 'robin', 'deal/d8', 118, 'Call with Lars Holm', p('Heard about us from Harlingen. Wants to see how the quays look on a map.'), { length: 1320, outcome: 'Spoke to them' }),
  plan('meeting', 'robin', 'deal/d8', `${dayFromNow(5)}T11:00`, 'Show the harbour on a map', { length: 2700, place: 'Video call' }),
  plan('email', 'robin', 'person/p11', dayFromNow(0), 'Send Lars the story about Harlingen'),
  plan('task', 'ada', 'deal/d10', dayFromNow(6), 'Work out a price for the slipways'),
  plan('task', 'mei', 'deal/d11', dayFromNow(3), 'Ask who makes the rosters now'),
  was('note', 'robin', 'deal/d12', 26, '', p('From the form on the website: <em>We have three boats to the seals and I plan them on paper. Can I see it once?</em>')),
  was('call', 'mei', 'person/p16', 150, 'Call with Greta Petersen', p('Happy with the winter timetable. Asked whether the crew can see it on their phone.'), { length: 1080, outcome: 'Spoke to them' }),
  was('email', 'mei', 'person/p17', 340, 'The timetable for the spring', p('Hi Jens,', 'The spring is ready for you to check. Tell me before the first of March what has to change.', 'Kind regards,<br>Mei'), { to: ['p17'], opened: hoursAgo(300) }),
  was('call', 'ada', 'person/p12', 240, 'Call with Klaas Romkes', p('Wants the prices of the auction on a screen as well.'), { length: 600, outcome: 'Spoke to them' }),
  was('meeting', 'ada', 'person/p7', 336, 'Signed on the yard', p('Wim showed the new dock. A second yard is planned for the summer.'), { length: 5400, place: 'Den Helder' }),
  was('call', 'ada', 'person/p15', 145, 'Call with Anders Lind', '', { outcome: 'Left a message' }),
  was('email', 'bo', 'person/p10', 192, 'Good to talk to you', p('Hi Fiona,', 'Thank you for your time. How many boats sail in winter? Then I can make the price.', 'Kind regards,<br>Bo'), { to: ['p10'], opened: hoursAgo(190) }),
  was('note', 'robin', 'company/c2', 2000, '', p('The best customer to visit with somebody who doubts. Hanneke likes to show it.'), { pinned: true }),
];
