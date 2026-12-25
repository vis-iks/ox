import type { Answers, Candidate, Goal, Half, Leave, LeaveKindId, Meeting, Notice, Paper, Place, Review, Score, Sheet, Task, Trace, Verdict } from './model';
import { workday } from './data';
import { addDays, dayFromNow, mondayOf, today, weekday } from './words';

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
const daysAgo = (days: number, hour = 9): string => `${dayFromNow(-days)}T${String(hour).padStart(2, '0')}:20:00.000Z`;


let made = 0;
/** Nobody's leave begins in a weekend: then all of it is one or two days later. What goes on today stays where it is. */
const leave = (person: string, kind: LeaveKindId, from: number, to: number, rest: Partial<Leave> = {}): Leave => {
  const later = from <= 0 && to >= 0 ? 0 : Math.max(0, weekday(dayFromNow(from)) - 5) && 8 - weekday(dayFromNow(from));
  return { id: `v${++made}`, person, kind, from: dayFromNow(from + later), to: dayFromNow(to + later), half: null, note: '', state: 'yes', by: 'daan', why: '', made: daysAgo(Math.max(1, 30 - from)), ...rest };
};
const asked = (note: string, hours: number, half: Half = null): Partial<Leave> => ({ state: 'asked', by: null, note, half, made: hoursAgo(hours) });

export const LEAVES: readonly Leave[] = [
  leave('lena', 'holiday', 18, 24, asked('Climbing in Spain, if the weather holds.', 5)),
  leave('finn', 'holiday', 4, 8, asked('With the children.', 26)),
  leave('sanne', 'care', workday(6), workday(6), asked('To the hospital with my mother.', 3, 'afternoon')),
  leave('amara', 'holiday', 12, 14, asked('', 50)),
  leave('daan', 'holiday', 40, 47, asked('Skiing, if somebody can take over.', 70)),
  leave('yusuf', 'holiday', 18, 22),
  leave('pavel', 'holiday', 20, 27, { note: 'To family in Brno.' }),
  leave('fatima', 'holiday', 19, 21),
  leave('koen', 'sick', -2, 1, { note: 'Flu.', by: 'koen' }),
  leave('maja', 'parental', -20, 50, { by: 'noor' }),
  leave('jonas', 'holiday', -1, 3, { by: 'eva' }),
  leave('iris', 'holiday', 7, 9, { by: 'mira' }),
  leave('nina', 'holiday', 5, 6, { by: 'tom' }),
  leave('noor', 'holiday', 32, 36, { by: 'mira' }),
  leave('ruben', 'holiday', 25, 29, { state: 'no', why: 'Too many others are away that week. Any other week is fine.' }),
  leave('lena', 'holiday', -140, -127),
  leave('lena', 'holiday', -33, -33, { half: 'afternoon' }),
  leave('lena', 'sick', -75, -73, { by: 'lena' }),
  leave('daan', 'holiday', -150, -137, { by: 'mira' }),
  leave('noor', 'holiday', -120, -109, { by: 'mira' }),
  leave('noor', 'sick', -51, -50, { by: 'noor' }),
  leave('yusuf', 'holiday', -160, -148),
  leave('pavel', 'sick', -96, -90, { by: 'pavel' }),
  leave('sanne', 'holiday', -130, -122),
  leave('eva', 'holiday', -100, -90, { by: 'mira' }),
  leave('tom', 'holiday', -60, -55, { by: 'mira' }),
  leave('bram', 'holiday', -30, -22, { by: 'tom' }),
  leave('hugo', 'sick', -45, -43, { by: 'hugo' }),
  leave('zara', 'sick', -80, -74, { by: 'zara' }),
  leave('luca', 'sick', -12, -9, { by: 'luca' }),
  leave('amara', 'sick', -125, -122, { by: 'amara' }),
  leave('jonas', 'sick', -170, -160, { by: 'jonas' }),
  leave('finn', 'holiday', -145, -134, { by: 'noor' }),
  leave('fatima', 'sick', -205, -201, { by: 'fatima' }),
  leave('koen', 'sick', -240, -236, { by: 'koen' }),
  leave('hugo', 'sick', -300, -290, { by: 'hugo' }),
  leave('zara', 'holiday', -110, -100, { by: 'iris' }),
  leave('luca', 'holiday', -70, -61, { by: 'eva' }),
];

/** Last week, as far as it is not agreed already. All weeks before are. */
export const SHEETS: readonly Sheet[] = (
  [['yusuf', 'sent'], ['pavel', 'sent'], ['koen', 'sent'], ['fatima', 'sent'], ['finn', 'sent'], ['amara', 'sent'], ['lena', 'open'], ['noor', 'open'], ['daan', 'open'], ['ruben', 'back', 'Wednesday is a school day, please take that one off.']] as const
).map(([person, state, why = '']) => ({ person, state, why, week: addDays(mondayOf(today()), -7) }));

export const TASKS: readonly Task[] = [
  { id: 't1', person: 'sofia', owner: 'noor', title: 'Send the contract', due: dayFromNow(-10), done: daysAgo(12) },
  { id: 't2', person: 'sofia', owner: 'noor', title: 'Order a laptop and a phone', due: dayFromNow(-1), done: null },
  { id: 't3', person: 'sofia', owner: 'sofia', title: 'Send your bank account and a copy of your passport', due: dayFromNow(4), done: null },
  { id: 't4', person: 'sofia', owner: 'tom', title: 'Make a plan for the first week', due: dayFromNow(6), done: null },
  { id: 't5', person: 'ruben', owner: 'noor', title: 'Send the contract', due: dayFromNow(-43), done: daysAgo(45) },
  { id: 't6', person: 'ruben', owner: 'ruben', title: 'Read how we work safely', due: dayFromNow(-21), done: daysAgo(20) },
  { id: 't7', person: 'ruben', owner: 'daan', title: 'Ask somebody to show them around', due: dayFromNow(-25), done: daysAgo(24) },
  { id: 't8', person: 'ruben', owner: 'daan', title: 'Talk about the first weeks', due: dayFromNow(1), done: null },
  { id: 't9', person: 'nina', owner: 'tom', title: 'Talk about the first weeks', due: dayFromNow(-3), done: null },
  { id: 't10', person: 'gijs', owner: 'noor', title: 'Pay out the days that are left', due: dayFromNow(-48), done: daysAgo(47) },
  { id: 't11', person: 'lena', owner: 'lena', title: 'Try on the new safety harness', due: dayFromNow(2), done: null },
];

const paper = (id: string, person: string, name: string, kind: Paper['kind'], days: number, rest: Partial<Paper> = {}): Paper => ({ id, person, name, kind, at: dayFromNow(days), kb: 80 + ((id.length * 53 + name.length * 17) % 400), ...rest });
export const PAPERS: readonly Paper[] = [
  paper('d1', 'lena', 'Agreement about the van', 'other', -2, { sign: { at: null, picture: null } }),
  paper('d2', 'lena', 'Certificate for working at height', 'certificate', -690, { ends: dayFromNow(400) }),
  paper('d3', 'yusuf', 'Certificate for working at height', 'certificate', -1070, { ends: dayFromNow(25) }),
  paper('d4', 'pavel', 'Safety certificate', 'certificate', -1100, { ends: dayFromNow(-3) }),
  paper('d5', 'fatima', 'Safety certificate', 'certificate', -300, { ends: dayFromNow(790) }),
  paper('d6', 'daan', 'Agreement about the van', 'other', -200, { sign: { at: daysAgo(199), picture: null } }),
  paper('d7', 'koen', 'Certificate for working at height', 'certificate', -310, { ends: dayFromNow(700) }),
  paper('d8', 'noor', 'First aid', 'certificate', -500, { ends: dayFromNow(230) }),
];

const candidate = (id: string, job: string, name: string, step: Candidate['step'], since: number, made_: number, source: string, letter: string, past: Candidate['past'], why?: string): Candidate => ({ id, job, name, step, source, letter, past, why, since: daysAgo(since), made: daysAgo(made_), email: `${name.split(' ')[0].toLowerCase()}@mail.example`, phone: `+31 6 555 02${String(10 + ((id.charCodeAt(1) * 13 + name.length * 7) % 89))}` });
export const CANDIDATES: readonly Candidate[] = [
  candidate('a1', 'j1', 'Milan Dekker', 'new', 1, 1, 'Our website', 'I have worked as a roofer for four years and want to do something that is good for later. I am not afraid of heights and I have a driving licence.', [{ role: 'Roofer', at: 'Dakwerk Oost', years: '4 years' }]),
  candidate('a2', 'j1', 'Aisha Benali', 'new', 0, 0, 'A colleague', 'Fatima told me you are looking for people. I am an electrician and would like to work outside more.', [{ role: 'Electrician', at: 'Stroom en Zo', years: '3 years' }, { role: 'Apprentice', at: 'Bouw Midden', years: '2 years' }]),
  candidate('a3', 'j1', 'Jesse Kuipers', 'call', 3, 8, 'Job board', 'I am finished with school in the summer and looking for my first job.', [{ role: 'Work placement', at: 'Zon op Dak', years: '5 months' }]),
  candidate('a4', 'j1', 'Oleg Marchenko', 'talk', 2, 13, 'Our website', 'In Kyiv I led a team of six installers. My Dutch is getting better every week, my English is fine.', [{ role: 'Head installer', at: 'SunBuild', years: '7 years' }, { role: 'Mechanic', at: 'SunBuild', years: '4 years' }]),
  candidate('a5', 'j1', 'Tess van Dijk', 'trial', 4, 20, 'A colleague', 'I am a carpenter, I like working with my hands and I like working in a team even more.', [{ role: 'Carpenter', at: 'De Schaaf', years: '6 years' }]),
  candidate('a6', 'j1', 'Marco Silva', 'offer', 1, 27, 'Job board', 'Eight years of solar panels in Portugal, and I have been living in Utrecht since the spring.', [{ role: 'Installer', at: 'Luz do Sul', years: '8 years' }]),
  candidate('a7', 'j1', 'Wout Bos', 'no', 15, 31, 'Job board', 'I would like to know more about the job.', [{ role: 'Driver', at: 'Snel Vervoer', years: '2 years' }], 'Too little experience'),
  candidate('a8', 'j2', 'Emma Lund', 'new', 2, 2, 'Our website', 'I have helped people on the phone and in the chat for five years, and I like it when a cross customer ends up laughing.', [{ role: 'Support', at: 'Webwinkel Noord', years: '5 years' }]),
  candidate('a9', 'j2', 'Karim Haddad', 'call', 6, 11, 'School', 'I study in the evenings and am looking for four days a week.', [{ role: 'Shop assistant', at: 'Fietsplaza', years: '3 years' }]),
  candidate('b1', 'j2', 'Julia Moreau', 'talk', 5, 14, 'Job board', 'French, English, Dutch and German. I write well and quickly.', [{ role: 'Front desk', at: 'Hotel de Brug', years: '4 years' }]),
  candidate('b2', 'j2', 'Peter Holm', 'no', 7, 16, 'Wrote to us', 'I am looking for a change.', [{ role: 'Sales', at: 'Holm & Zn.', years: '12 years' }], 'Asks too much'),
];

const score = (id: string, own: string, by: string, days: number, verdict: Verdict, marks: Readonly<Record<string, number>>, text: string): Score => ({ id, candidate: own, by, at: daysAgo(days, 16), verdict, marks, text });
export const SCORES: readonly Score[] = [
  score('c1', 'a5', 'yusuf', 1, 'yes', { Craft: 4, 'Works safely': 5, 'Works with others': 5, 'Good with customers': 4 }, 'Asks before doing, and is good with a drill. The electrical part has to be learned.'),
  score('c2', 'a6', 'daan', 9, 'yes', { Craft: 5, 'Works safely': 4, 'Works with others': 4, 'Good with customers': 3 }, 'Knows more about panels than I do.'),
  score('c3', 'a6', 'pavel', 6, 'yes', { Craft: 5, 'Works safely': 4, 'Works with others': 4, 'Good with customers': 4 }, 'Went along for a day. Quick and tidy.'),
  score('c4', 'b2', 'iris', 8, 'unsure', { Listens: 3, 'Writes well': 4, 'Solves it': 3, 'Works with others': 3 }, 'Friendly, but wants a lot more than we can pay.'),
];
export const MEETINGS: readonly Meeting[] = [
  { id: 'm1', candidate: 'a4', at: `${dayFromNow(workday(1))}T10:00`, minutes: 60, with: ['daan', 'yusuf'], where: 'Utrecht, the room upstairs' },
  { id: 'm2', candidate: 'b1', at: `${dayFromNow(workday(6))}T14:00`, minutes: 45, with: ['iris', 'hugo'], where: 'Video call' },
  { id: 'm3', candidate: 'a5', at: `${dayFromNow(workday(-6))}T08:00`, minutes: 480, with: ['yusuf', 'daan'], where: 'Along to Amersfoort' },
];
export const TRACES: readonly Trace[] = [
  { id: 'x1', candidate: 'a4', by: 'noor', at: daysAgo(9), icon: 'pi pi-phone', text: 'called them', html: '<p>Clear and calm on the phone. Can begin next month.</p>' },
  { id: 'x2', candidate: 'a5', by: 'noor', at: daysAgo(15), icon: 'pi pi-phone', text: 'called them', html: '<p>Wants to stop working inside. Lives <strong>ten minutes</strong> from the workshop.</p>' },
  { id: 'x3', candidate: 'a6', by: 'daan', at: daysAgo(1), icon: 'pi pi-file', text: 'made an offer', html: '<p>€3,550 a month and a van from the first day. We hear before Friday.</p>' },
];

const answers = (sent = false, marks: Answers['marks'] = {}, texts: Answers['texts'] = {}): Answers => ({ sent, marks, texts });
export const REVIEWS: readonly Review[] = [
  { person: 'lena', lead: 'daan', shared: false, talk: dayFromNow(workday(9)), self: answers(true, { does: 4, craft: 4, together: 5 }, { good: '<p>The roofs in Amersfoort: done two days early, and nobody had to come back.</p>', next: '<p>I want to learn to <strong>lead a small team</strong> on a roof.</p>' }), other: answers() },
  { person: 'pavel', lead: 'daan', shared: false, talk: dayFromNow(workday(3)), self: answers(true, { does: 4, craft: 5, together: 3 }, { good: '<p>No fault found at any check this year.</p>', next: '<p>Being on time with my papers.</p>' }), other: answers(true, { does: 4, craft: 5, together: 4 }, { good: '<p>Everybody asks Pavel when something does not add up.</p>', next: '<p>Certificates before they run out, please.</p>' }) },
  { person: 'yusuf', lead: 'daan', shared: true, talk: dayFromNow(workday(-5)), self: answers(true, { does: 4, craft: 4, together: 4 }, { good: '<p>Showing Ruben around.</p>', next: '<p>Talking with customers.</p>' }), other: answers(true, { does: 5, craft: 4, together: 5 }, { good: '<p>Patient with new people, and quick on the roof.</p>', next: '<p>Say it sooner when a day gets too full.</p>' }) },
  { person: 'daan', lead: 'mira', shared: false, talk: dayFromNow(workday(12)), self: answers(false, { does: 4 }, {}), other: answers() },
  { person: 'finn', lead: 'noor', shared: false, talk: null, self: answers(true, { does: 4, craft: 5, together: 4 }, { good: '<p>The year is closed in January and not in March.</p>', next: '<p>Explain figures to people who do not like figures.</p>' }), other: answers() },
  { person: 'noor', lead: 'mira', shared: false, talk: dayFromNow(workday(6)), self: answers(true, { does: 4, craft: 4, together: 5 }, { good: '<p>Three people found in two months.</p>', next: '<p>Saying no.</p>' }), other: answers() },
  { person: 'hugo', lead: 'iris', shared: true, talk: dayFromNow(workday(-9)), self: answers(true, { does: 3, craft: 3, together: 5 }, {}), other: answers(true, { does: 4, craft: 3, together: 5 }, {}) },
  { person: 'amara', lead: 'eva', shared: false, talk: dayFromNow(workday(5)), self: answers(true, { does: 5, craft: 4, together: 4 }, {}), other: answers(true, { does: 5, craft: 5, together: 4 }, {}) },
];
export const GOALS: readonly Goal[] = [
  { id: 'g1', person: 'lena', title: 'Lead the work on five roofs', due: dayFromNow(110), far: 40 },
  { id: 'g2', person: 'lena', title: 'Show Ruben how to lay cables', due: dayFromNow(30), far: 75 },
  { id: 'g3', person: 'daan', title: 'Hire two installers', due: dayFromNow(45), far: 50 },
  { id: 'g4', person: 'daan', title: 'No accidents this year', due: dayFromNow(60), far: 90 },
  { id: 'g5', person: 'pavel', title: 'Bring back the time for a check to an hour', due: dayFromNow(20), far: 100 },
  { id: 'g6', person: 'noor', title: 'Everybody’s papers in one place', due: dayFromNow(80), far: 65 },
  { id: 'g7', person: 'finn', title: 'Pay invoices within ten days', due: dayFromNow(-6), far: 85 },
];

const notice = (id: string, to: string, hours: number, icon: string, title: string, body: string, place: Place, read = false): Notice => ({ id, to, title, body, at: hoursAgo(hours), icon: `pi pi-${icon}`, place, read });
export const NOTICES: readonly Notice[] = [
  notice('n1', 'noor', 1, 'user-plus', 'Aisha Benali wants to work here', 'For the job of installer. A colleague told them about it.', { page: 'hiring', candidate: 'a2' }),
  notice('n2', 'noor', 20, 'home', 'Yusuf Demir moves', 'Asks you to change the address.', { page: 'people', person: 'yusuf' }),
  notice('n3', 'noor', 60, 'check', 'Marco Silva has the offer', 'Daan sent it. We hear before Friday.', { page: 'hiring', candidate: 'a6' }, true),
  notice('n4', 'daan', 5, 'calendar', 'Lena Hoek asks for a holiday', 'Four others of the team are away that week.', { page: 'leave' }),
  notice('n5', 'daan', 30, 'star', 'Yusuf Demir gave marks to Tess van Dijk', 'Give yours to see them.', { page: 'hiring', candidate: 'a5' }),
  notice('n6', 'lena', 22, 'file-edit', 'There is something to sign', 'The agreement about the van.', { page: 'people', person: 'lena', tab: 'papers' }),
  notice('n7', 'lena', 80, 'star', 'Your review is on its way', 'Daan has read your answers.', { page: 'reviews' }, true),
];
