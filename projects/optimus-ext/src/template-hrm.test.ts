import { By } from '@angular/platform-browser';
import { OxCommandPalette } from 'optimus-ext/command-palette';
import { OxKanban } from 'optimus-ext/kanban';
import { HrmPage } from '../templates/hrm';
import { toCsv } from '../templates/hrm/csv';
import { cost, easter, holidaysOf } from '../templates/hrm/days';
import { Files } from '../templates/hrm/files';
import { fit } from '../templates/hrm/growth';
import { Hiring } from '../templates/hrm/hiring';
import { Hours } from '../templates/hrm/hours';
import { Inbox } from '../templates/hrm/inbox';
import { Journal } from '../templates/hrm/journal';
import { Leaves } from '../templates/hrm/leaves';
import type { Leave, Page, Person, Tab } from '../templates/hrm/model';
import { Office } from '../templates/hrm/office';
import { lastMonths, missing, sickShare, spread } from '../templates/hrm/reports';
import { Reviews } from '../templates/hrm/reviews';
import { Staff } from '../templates/hrm/staff';
import { Tasks } from '../templates/hrm/tasks';
import { addDays, dayFromNow, mondayOf, today, weekday } from '../templates/hrm/words';
import { dropFiles, openPage } from '../testing/page';

type Viewer = 'noor' | 'daan' | 'lena';

async function open(viewer: Viewer = 'noor', page: Page = 'home') {
  const own = await openPage(HrmPage);
  const { injector } = own.fixture.debugElement;
  const stores = { office: injector.get(Office), staff: injector.get(Staff), leaves: injector.get(Leaves), hours: injector.get(Hours), hiring: injector.get(Hiring), reviews: injector.get(Reviews), journal: injector.get(Journal), files: injector.get(Files), tasks: injector.get(Tasks), inbox: injector.get(Inbox) };
  const { office } = stores;
  const stable = () => own.fixture.whenStable();
  const go = async (next: Page) => { office.show(next); await stable(); };
  const see = async (person: string, tab?: Tab) => { office.person(person, tab); await stable(); };
  const become = async (id: Viewer, next: Page = 'home') => { office.become(id); office.show(next); await stable(); };
  const type = async (selector: string, text: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await stable();
  };
  const key = async (name: string) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await stable(); };
  const undo = async () => { await stable(); expect(office.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  /** A button of the dialog that is open. */
  const answer = async (text: string) => { [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === text)!.click(); await stable(); };
  const move = async (cardId: string, toColumn: string) => { own.fixture.debugElement.query(By.directive(OxKanban)).triggerEventHandler('onMove', { cardId, fromColumn: stores.hiring.candidate(cardId)!.step, toColumn, fromIndex: 0, toIndex: 0 }); await stable(); };
  /** Chooses in a group of buttons, which is a select on a narrow screen. */
  const choose = async (id: string) => { own.fixture.debugElement.query(By.css('p-selectbutton')).triggerEventHandler('ngModelChange', id); await stable(); };
  const tabs = () => [...own.host.querySelectorAll('ox-hrm-person-view [role=tab]')].map((tab) => tab.textContent!.replace(/\d+$/, '').trim());
  const text = (selector: string) => own.host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  office.become(viewer);
  office.show(page);
  await stable();
  return { ...own, ...stores, stable, go, see, become, type, key, undo, answer, move, choose, tabs, text };
}

/** The Monday so many weeks from now. */
const monday = (weeks: number): string => addDays(mondayOf(today()), weeks * 7);

describe('hrm template', () => {
  afterEach(() => vi.restoreAllMocks());

  describe('days', () => {
    it('knows Easter and the holidays that move with it', () => {
      expect([2024, 2025, 2026, 2027].map(easter)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28']);
      const days = Object.fromEntries(holidaysOf(2025).map(({ id, day }) => [id, day]));
      expect(days).toMatchObject({ easter: '2025-04-21', ascension: '2025-05-29', whit: '2025-06-09', king: '2025-04-26' });
    });

    it('counts only the days that somebody works, and half a day as half', () => {
      const free = new Map([['2026-05-14', 'Ascension Day']]);
      expect(cost('2026-05-11', '2026-05-17', null, [1, 2, 3, 4, 5], free)).toBe(4);
      expect(cost('2026-05-11', '2026-05-17', null, [1, 2, 4], free)).toBe(2);
      expect(cost('2026-05-12', '2026-05-12', 'morning', [1, 2, 3, 4, 5], free)).toBe(0.5);
      expect(cost('2026-05-16', '2026-05-17', null, [1, 2, 3, 4, 5], free)).toBe(0);
    });
  });

  describe('who sees what', () => {
    it('gives the office every tab, a lead no pay, and a colleague two tabs', async () => {
      const { become, see, tabs } = await open();
      await see('lena');
      expect(tabs()).toEqual(['Overview', 'Career', '1-on-1s', 'Reviews', 'Time off', 'Pay', 'Papers', 'To do', 'History']);
      await become('daan');
      await see('lena');
      expect(tabs()).not.toContain('Pay');
      await become('lena');
      await see('daan');
      expect(tabs()).toEqual(['Overview', 'Career']);
      await see('lena');
      expect(tabs()).toContain('Pay');
    });

    it('shows the pages that somebody can use', async () => {
      const { become, host } = await open();
      const pages = () => [...host.querySelectorAll('ox-nav-rail a[href^="#/"]')].slice(1).map((link) => link.getAttribute('href')!.slice(2));
      expect(pages()).toEqual(['home', 'people', 'leave', 'hours', 'reviews', 'hiring', 'reports', 'settings']);
      await become('daan');
      expect(pages()).not.toContain('reports');
      await become('lena');
      expect(pages()).toEqual(['home', 'people', 'leave', 'hours', 'reviews']);
    });

    it('keeps the 1-on-1s between the two people', async () => {
      const { become, see, text, journal } = await open();
      await see('lena', 'journal');
      expect(text('ox-hrm-journal')).toContain('Only Lena and Daan can read this');
      expect(journal.of('lena')).toEqual([]);
      await become('daan');
      expect(journal.of('lena').length).toBeGreaterThan(3);
      await become('lena');
      expect(journal.of('lena').length).toBeGreaterThan(3);
    });

    it('tells colleagues about allergies only when somebody shares them', async () => {
      const { become, see, staff, text, stable } = await open('lena');
      await see('lena');
      expect(text('ox-hrm-health')).toContain('Peanuts');
      staff.own('lena', { shares: false });
      await become('daan');
      await see('lena');
      expect(text('ox-hrm-health')).not.toContain('Peanuts');
      staff.own('lena', { shares: true });
      await stable();
      expect(text('ox-hrm-health')).toContain('Peanuts');
    });

    it('shows somebody the next job, but not how far their lead thinks they can go', async () => {
      const { become, see, staff, text } = await open('daan');
      const { next, text: why } = staff.person('lena').growth!;
      await see('lena', 'career');
      expect(text('ox-hrm-growth')).toContain(why);
      expect(text('ox-hrm-growth')).toContain('How far');
      await become('lena');
      await see('lena', 'career');
      expect(text('ox-hrm-growth')).toContain(next);
      expect(text('ox-hrm-growth')).not.toContain(why);
      expect(text('ox-hrm-growth')).not.toContain('How far');
      await become('lena');
      await see('daan', 'career');
      expect(text('ox-hrm-person-view')).not.toContain('The next step');
    });

    it('tells others that somebody is away, but not why', async () => {
      const { become, go, host, leaves } = await open('noor', 'leave');
      const sick = leaves.standing().find(({ kind, person, from, to }) => kind === 'sick' && person !== 'lena' && from <= today() && to >= today())!;
      const names = () => [...host.querySelectorAll('ox-hrm-leave-calendar button.bar')].map((bar) => bar.getAttribute('aria-label')!);
      expect(names().some((name) => name.includes('Sick'))).toBe(true);
      await become('lena');
      await go('leave');
      expect(names().some((name) => name.includes('Sick'))).toBe(false);
      expect(leaves.kindFor(sick).name).toBe('Away');
    });
  });

  describe('leave', () => {
    const [from, to] = [monday(10), addDays(monday(10), 4)];

    it('goes to the lead, who agrees, and then it counts', async () => {
      const { leaves, staff, become, inbox, office } = await open('lena');
      const left = leaves.balance(staff.person('lena'), 'holiday', Number(from.slice(0, 4))).left;
      leaves.ask({ person: 'lena', kind: 'holiday', from, to, half: null, note: 'Sun' });
      const own = leaves.of('lena').find((leave) => leave.from === from)!;
      expect(own.state).toBe('asked');
      expect(office.message()!.text).toBe(`Asked Daan for ${leaves.days(own)} days`);
      await become('daan');
      expect(inbox.decide().some(({ person, title }) => person === 'lena' && title.includes('Holiday'))).toBe(true);
      leaves.decide([own.id], true);
      expect(leaves.get(own.id)).toMatchObject({ state: 'yes', by: 'daan' });
      expect(leaves.balance(staff.person('lena'), 'holiday', Number(from.slice(0, 4))).left).toBe(left - leaves.days(own));
      await become('lena');
      expect(office.news()[0].title).toContain('agreed');
    });

    it('is agreed at once when a lead puts it in, or when somebody is ill', async () => {
      const { leaves, become } = await open('daan');
      leaves.ask({ person: 'lena', kind: 'holiday', from, to, half: null, note: '' });
      expect(leaves.of('lena').find((leave) => leave.from === from)).toMatchObject({ state: 'yes', by: 'daan' });
      await become('lena');
      leaves.ask({ person: 'lena', kind: 'sick', from: today(), to: today(), half: null, note: '' });
      expect(leaves.of('lena').find((leave) => leave.from === today())!.state).toBe('yes');
    });

    it('warns when too few of a team are left', async () => {
      const { leaves, office } = await open('daan');
      const asked = leaves.all().find(({ person, state }) => person === 'lena' && state === 'asked')!;
      expect(leaves.tight(asked, asked.id).length).toBeGreaterThan(0);
      office.teams.update((all) => all.map((team) => (team.id === 'install' ? { ...team, least: 0 } : team)));
      expect(leaves.tight(asked, asked.id)).toEqual([]);
    });

    it('costs a day less when the company closes on one of them', async () => {
      const { leaves, office } = await open('daan');
      const days = leaves.days({ person: 'lena', from, to, half: null });
      const day = [0, 1, 2, 3, 4].map((at) => addDays(from, at)).find((own) => !office.free().has(own))!;
      office.closed.set([{ id: 'c', name: 'Closed', day }]);
      expect(leaves.days({ person: 'lena', from, to, half: null })).toBe(days - 1);
    });

    it('asks for the days that you drag over in your own row', async () => {
      const { host, go, office, press, stable } = await open('lena');
      await go('leave');
      await press('A month on');
      const row = [...host.querySelectorAll('ox-hrm-leave-calendar .person')].find((own) => own.textContent!.includes('Lena Hoek'))!;
      const cells = [...row.querySelectorAll<HTMLElement>('.cell')];
      const at = vi.spyOn(document, 'elementsFromPoint');
      const point = (type: string, cell: HTMLElement) => { at.mockReturnValue([cell]); cell.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0 })); };
      point('pointerdown', cells[20]);
      point('pointermove', cells[18]);
      point('pointerup', cells[18]);
      await stable();
      expect(office.asking()).toMatchObject({ person: 'lena', from: cells[18].dataset['day'], to: cells[20].dataset['day'] });
      office.asking.set(null);
      const other = [...host.querySelectorAll('ox-hrm-leave-calendar .person')].find((own) => own.textContent!.includes('Daan Visser'))!;
      point('pointerdown', other.querySelector<HTMLElement>('.cell')!);
      point('pointerup', other.querySelector<HTMLElement>('.cell')!);
      expect(office.asking()).toBeNull();
    });

    it('is refused with a reason that the person reads', async () => {
      const { leaves, become, office } = await open('daan');
      const asked = leaves.all().find(({ person, state }) => person === 'lena' && state === 'asked')!;
      leaves.decide([asked.id], false, 'Three others are away');
      await become('lena');
      expect(office.news()[0]).toMatchObject({ body: 'Three others are away' });
      expect(leaves.standing().some(({ id }) => id === asked.id)).toBe(false);
    });
  });

  describe('hours', () => {
    it('sends a week to the lead, who sends it back with a reason', async () => {
      const { hours, become, stable, text } = await open('lena', 'hours');
      const week = mondayOf(addDays(today(), -7));
      hours.send('lena', week);
      expect(hours.sheet('lena', week).state).toBe('sent');
      expect(hours.mayEdit('lena', week)).toBe(false);
      await become('daan', 'hours');
      hours.decide([hours.sheet('lena', week)], false, 'Friday is missing');
      await become('lena', 'hours');
      expect(hours.sheet('lena', week)).toMatchObject({ state: 'back', why: 'Friday is missing' });
      expect(hours.mayEdit('lena', week)).toBe(true);
      await stable();
      expect(text('ox-hrm-hours')).toContain('Your week');
    });

    it('agrees in one go only to weeks with nothing strange in them', async () => {
      const { hours, press, choose, staff } = await open('noor', 'hours');
      await choose('team');
      await press('A week back');
      const week = mondayOf(addDays(today(), -7));
      const sent = staff.here().filter(({ id }) => id !== 'noor' && hours.sheet(id, week).state === 'sent');
      const strange = sent.filter((own) => hours.week(own, week).some(({ warn }) => warn) || Math.abs(hours.sum(hours.week(own, week)).over) >= 120);
      await press('Agree to all of them');
      expect(sent.filter(({ id }) => hours.sheet(id, week).state === 'sent').map(({ id }) => id)).toEqual(strange.map(({ id }) => id));
    });

    it('starts, pauses and stops the clock', async () => {
      const { hours } = await open('lena');
      hours.start();
      expect(hours.going()).toMatchObject({ person: 'lena', to: null });
      hours.rest();
      expect(hours.resting()).not.toBeNull();
      hours.stop();
      expect(hours.going()).toBeUndefined();
    });
  });

  describe('hiring', () => {
    it('moves a candidate, writes it down and takes it back', async () => {
      const { hiring, move, undo } = await open('noor', 'hiring');
      await move('a1', 'call');
      expect(hiring.candidate('a1')!.step).toBe('call');
      expect(hiring.tracesOf(hiring.candidate('a1')!)[0].text).toBe('moved them to Phone call');
      await undo();
      expect(hiring.candidate('a1')!.step).toBe('new');
    });

    it('asks why before it says no, and keeps the mail that was sent', async () => {
      const { hiring, move, type, answer } = await open('noor', 'hiring');
      await move('a3', 'no');
      expect(hiring.candidate('a3')!.step).toBe('call');
      expect(document.querySelector('.p-dialog-title')!.textContent).toBe('No to Jesse Kuipers');
      await type('[role=dialog] .p-select input', 'Too little experience');
      await answer('Say no and send');
      expect(hiring.candidate('a3')).toMatchObject({ step: 'no', why: 'Too little experience' });
      expect(hiring.tracesOf(hiring.candidate('a3')!)[0].html).toContain('Hello Jesse');
    });

    it('fills in the form for a new colleague, with the first steps for everybody', async () => {
      const { hiring, move, office, staff, tasks, answer } = await open('noor', 'hiring');
      await move('a6', 'hired');
      expect(office.adding()).toMatchObject({ candidate: 'a6', name: 'Marco Silva', role: 'Installer', lead: 'daan' });
      await answer('Hire');
      const marco = staff.all().find(({ name }) => name === 'Marco Silva')!;
      expect(marco).toMatchObject({ role: 'Installer', team: 'install', lead: 'daan' });
      expect(hiring.candidate('a6')!.step).toBe('hired');
      expect(tasks.all().filter(({ person }) => person === marco.id)).toHaveLength(office.first().length);
    });

    it('lets a lead ask the office to hire somebody', async () => {
      const { hiring, move, office, become } = await open('daan', 'hiring');
      await move('a6', 'hired');
      expect(office.adding()).toBeNull();
      expect(hiring.candidate('a6')!.step).toBe('offer');
      await become('noor');
      expect(office.news()[0].title).toBe('Hire Marco Silva');
    });

    it('shows what others think once you have said it yourself', async () => {
      const { hiring, office, stable, text } = await open('daan', 'hiring');
      office.candidate('a5');
      await stable();
      expect(hiring.maySee('a5')).toBe(false);
      expect(text('ox-hrm-scores')).toContain('Yusuf already said what they think');
      expect(text('ox-hrm-scores')).not.toContain('Asks before doing');
      hiring.score('a5', { marks: { Craft: 4, 'Works safely': 4, 'Works with others': 5, 'Good with customers': 4 }, verdict: 'yes', text: 'Good' });
      await stable();
      expect(text('ox-hrm-scores')).toContain('Asks before doing');
      expect(hiring.waiting('a5')).toEqual([]);
    });

    it('shows a lead only the jobs they have to do with', async () => {
      const { hiring, become } = await open();
      expect(hiring.mine().map(({ id }) => id)).toEqual(['j1', 'j2', 'j3']);
      await become('daan', 'hiring');
      expect(hiring.mine().map(({ id }) => id)).toEqual(['j1']);
    });

    it('says when somebody cannot be there for a talk', async () => {
      const { hiring, stable, leaves } = await open('noor', 'hiring');
      const day = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(dayFromNow).find((own) => weekday(own) < 6)!;
      leaves.ask({ person: 'daan', kind: 'holiday', from: day, to: dayFromNow(20), half: null, note: '' });
      hiring.planning.set('a4');
      await stable();
      const dialog = () => document.querySelector('[role=dialog]')!.textContent!;
      // The day it proposes is after the holiday.
      expect(dialog()).not.toContain('Not at work');
      expect(hiring.meetingsOf('a4')).toHaveLength(1);
    });
  });

  describe('people', () => {
    it('keeps a change for later until its day, and can call it off', async () => {
      const { staff, office } = await open();
      staff.changeFrom('lena', { pay: 3700 }, dayFromNow(20));
      expect(staff.person('lena').pay).toBe(3450);
      expect(staff.plans()).toHaveLength(1);
      staff.cancelPlan(staff.plans()[0].id);
      expect(staff.plans()).toEqual([]);
      staff.changeFrom('lena', { role: 'First installer' }, today());
      expect(staff.person('lena').role).toBe('First installer');
      expect(staff.eventsOf('lena')[0].text).toContain('First installer');
      expect(office.message()!.text).toBe('Changed for Lena Hoek');
    });

    it('gives the people of somebody who leaves another lead, and takes it all back', async () => {
      const { staff, tasks, undo, office } = await open();
      const before = tasks.all().length;
      const led = staff.under('daan').map(({ id }) => id);
      staff.leave('daan', dayFromNow(40), 'Another job');
      expect(led.map((id) => staff.person(id).lead)).toEqual(led.map(() => 'mira'));
      expect(tasks.all()).toHaveLength(before + office.last().length);
      await undo();
      expect(staff.person('daan').left).toBeNull();
      expect(staff.under('daan').map(({ id }) => id)).toEqual(led);
      expect(tasks.all()).toHaveLength(before);
    });

    it('lets the office look at a new address first', async () => {
      const { staff, become } = await open('lena');
      const { address } = staff.person('lena');
      staff.ask('lena', 'address', 'Dorpsweg 1, Zeist');
      expect(staff.person('lena').address).toBe(address);
      await become('noor');
      staff.decide(staff.requestOf('lena', 'address')!.id, true);
      expect(staff.person('lena').address).toBe('Dorpsweg 1, Zeist');
      expect(staff.requestOf('lena', 'address')).toBeUndefined();
    });

    it('shows them in seven ways', async () => {
      const { host, choose } = await open('noor', 'people');
      for (const [id, tag] of [['table', 'ox-hrm-table'], ['tree', 'ox-hrm-tree'], ['week', 'ox-hrm-week'], ['skills', 'ox-hrm-skills-table'], ['growth', 'ox-hrm-growth-map'], ['map', 'ox-hrm-people-map'], ['cards', 'ox-hrm-cards']]) {
        await choose(id);
        expect(host.querySelector(`ox-hrm-people ${tag}`), id).not.toBeNull();
      }
    });

    it('walks through them with j and k, and goes back with Escape', async () => {
      const { office, key, see } = await open('noor', 'people');
      await see('lena');
      await key('j');
      const next = office.place().person;
      expect(next).not.toBe('lena');
      await key('k');
      expect(office.place().person).toBe('lena');
      await key('Escape');
      expect(office.place()).toEqual({ page: 'people' });
    });
  });

  describe('1-on-1s', () => {
    it('carries what was agreed to the next talk until it is done', async () => {
      const { journal } = await open('daan');
      const open_ = journal.open('lena').length;
      const next = journal.next('lena')!;
      expect(open_).toBeGreaterThan(0);
      journal.change(next.id, { held: true });
      journal.plan('lena', `${dayFromNow(30)}T10:00`);
      expect(journal.next('lena')!.id).not.toBe(next.id);
      expect(journal.open('lena')).toHaveLength(open_);
    });

    it('keeps a note for yourself from the other', async () => {
      const { journal, become, see, text } = await open('daan');
      const { id } = journal.next('lena')!;
      journal.whisper(id, '<p>Ask about the pay</p>');
      await become('lena');
      await see('lena', 'journal');
      expect(text('ox-hrm-journal')).not.toContain('Ask about the pay');
    });
  });

  describe('reviews', () => {
    it('goes from the person to the lead, to a talk, to shared', async () => {
      const { reviews, become, see, text } = await open('daan');
      expect(reviews.stage(reviews.of('lena'))).toBe('lead');
      reviews.write('lena', 'other', { marks: { does: 5, craft: 4, together: 5 }, texts: { good: '<p>Very good</p>', next: '<p>Leading</p>' } });
      reviews.send('lena', 'other');
      await become('lena');
      await see('lena', 'reviews');
      expect(text('ox-hrm-review')).not.toContain('Very good');
      await become('daan');
      reviews.share('lena');
      expect(reviews.stage(reviews.of('lena'))).toBe('done');
      await become('lena');
      await see('lena', 'reviews');
      expect(text('ox-hrm-review')).toContain('Very good');
    });

    it('reminds those who did not begin', async () => {
      const { office, press, become, reviews } = await open('noor', 'reviews');
      const late = reviews.due().filter((own) => own.person !== 'noor' && reviews.stage(own) === 'self');
      await press(`Remind ${late.length} people`);
      await become('daan');
      expect(office.news()[0].title).toContain('your review waits');
    });
  });

  describe('papers and courses', () => {
    it('has a paper signed by the person', async () => {
      const { files } = await open('lena');
      const [paper] = files.toSign('lena');
      files.sign(paper.id, 'data:image/png;base64,AA==');
      expect(files.toSign('lena')).toEqual([]);
      expect(files.papers().find(({ id }) => id === paper.id)!.sign!.at).not.toBeNull();
    });

    it('has the lead agree with a course, and says when the money for a year is gone', async () => {
      const { files, inbox } = await open('noor');
      const course = files.courses().find(({ person, state }) => person === 'finn' && state === 'asked')!;
      const item = () => inbox.decide().find(({ id }) => id === `course:${course.id}`);
      expect(item()).toMatchObject({ warn: undefined });
      files.learning.set(100);
      expect(item()!.warn).toContain('more than there is');
      files.decideCourse(course.id, true);
      expect(item()).toBeUndefined();
    });
  });

  describe('reports', () => {
    const person = (id: string, patch: Partial<Person> = {}) => ({ id, days: [1, 2, 3, 4, 5], started: '2020-01-01', left: null, hours: 40, role: 'Apprentice', skills: {}, ...patch }) as unknown as Person;
    const ill = (own: string, from: string, to: string, patch: Partial<Leave> = {}) => ({ id: own + from, person: own, kind: 'sick', state: 'yes', from, to, half: null, ...patch }) as Leave;

    it('counts sick days against the days people should have worked', () => {
      const all = [person('a'), person('b', { days: [1, 2] })];
      // Monday until Sunday: a works five days, b two.
      expect(sickShare(all, [ill('a', '2026-03-03', '2026-03-08')], new Map(), '2026-03-02', '2026-03-08')).toBe(57.1);
      expect(sickShare(all, [ill('b', '2026-03-04', '2026-03-05')], new Map(), '2026-03-02', '2026-03-08')).toBe(0);
      expect(sickShare(all, [ill('a', '2026-03-03', '2026-03-03', { half: 'morning' })], new Map([['2026-03-02', 'Free']]), '2026-03-02', '2026-03-08')).toBe(10);
    });

    it('puts everybody between the right borders', () => {
      const borders = [{ name: 'under 2', until: 2 }, { name: '2 to 4', until: 5 }, { name: 'more', until: 99 }];
      expect(spread([0, 1.9, 2, 4.9, 5], borders).map(({ count }) => count)).toEqual([2, 2, 1]);
      expect(lastMonths(12)).toHaveLength(12);
      expect(lastMonths(12).at(-1)).toBe(today().slice(0, 7));
    });

    it('finds the skills that jobs ask for', () => {
      const own = person('a', { skills: { 'Roof work': 2, 'Working safely': 1 } });
      expect(missing([own, person('b', { skills: { 'Roof work': 1, 'Working safely': 1, 'Electrical work': 1 } })])[0]).toEqual({ name: 'Working safely', people: ['a', 'b'] });
      expect(fit(own, 'Apprentice')).toBe(50);
    });

    it('follows the team that you choose', async () => {
      const { host, press, text } = await open('noor', 'reports');
      const many = () => Number(host.querySelector('ox-kpi')!.textContent!.match(/\d+/)![0]);
      const all = many();
      await press('Engineering');
      expect(many()).toBeLessThan(all);
      expect(text('.here')).toContain('Engineering');
    });

    it('makes a file in which no cell can run', () => {
      expect(toCsv([['=1+1', 'a"b', 3, null]])).toBe(`"'=1+1","a""b",3,""`);
    });
  });

  describe('settings', () => {
    it('makes a public holiday a working day', async () => {
      const { office, host, stable } = await open('noor', 'settings');
      const king = holidaysOf(Number(today().slice(0, 4)) + 1).find(({ id }) => id === 'king')!.day;
      expect(office.free().has(king)).toBe(true);
      [...host.querySelectorAll<HTMLElement>('ox-settings-layout nav button')].find((own) => own.textContent!.includes('Leave and free days'))!.click();
      await stable();
      [...host.querySelectorAll<HTMLElement>('ox-hrm-settings-leave .days-grid .row')].find((own) => own.textContent!.includes('King’s Day'))!.querySelector('input')!.click();
      await stable();
      expect(office.free().has(king)).toBe(false);
    });

    it('gives a new colleague the steps as they are now', async () => {
      const { office, staff, tasks } = await open();
      office.first.set([{ id: 'one', title: 'Say hello', who: 'lead', day: 1 }]);
      const id = staff.add({ name: 'Sam Bos', role: 'Installer', team: 'install', lead: 'daan', started: dayFromNow(10), contract: 'permanent', until: null, hours: 40, pay: 3000 });
      expect(tasks.all().filter(({ person }) => person === id).map(({ title, owner }) => [title, owner])).toEqual([['Say hello', 'daan']]);
    });
  });

  it('finds people, pages and candidates with the search', async () => {
    const { office, stable, fixture, become } = await open();
    const items = () => (fixture.debugElement.query(By.directive(OxCommandPalette)).componentInstance as OxCommandPalette).groups().flatMap((group) => group.items.map(({ label }) => label));
    office.searching.set(true);
    await stable();
    expect(items()).toEqual(expect.arrayContaining(['Lena Hoek', 'Reports', 'Marco Silva', 'Emma Lund']));
    await become('daan');
    expect(items()).toContain('Marco Silva');
    expect(items()).not.toContain('Emma Lund');
    await become('lena');
    expect(items()).not.toContain('Marco Silva');
  });

  it('keeps papers that are dropped on them, for those who may', async () => {
    const { files, see, become, stable } = await open('noor');
    await see('lena', 'papers');
    dropFiles('ox-hrm-papers ox-hrm-card', new File(['x'], 'diploma.pdf', { type: 'application/pdf' }));
    await stable();
    expect(files.papers()[0]).toMatchObject({ person: 'lena', name: 'diploma' });
    const before = files.papers().length;
    await become('lena');
    await see('lena', 'papers');
    dropFiles('ox-hrm-papers ox-hrm-card', new File(['x'], 'other.pdf', { type: 'application/pdf' }));
    await stable();
    expect(files.papers().length).toBe(before);
  });
});
