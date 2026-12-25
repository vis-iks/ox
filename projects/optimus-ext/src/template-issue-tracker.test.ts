import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import { By } from '@angular/platform-browser';
import { OxCommandPalette } from 'optimus-ext/command-palette';
import { OxKanban } from 'optimus-ext/kanban';
import { OxReorderList } from 'optimus-ext/reorder-list';
import { OxRichText } from 'optimus-ext/rich-text';
import { IssueTrackerPage } from '../templates/issue-tracker';
import { axisOf, pulled } from '../templates/issue-tracker/axis';
import { BacklogList } from '../templates/issue-tracker/backlog-list';
import { Filters } from '../templates/issue-tracker/filters';
import { Issues } from '../templates/issue-tracker/issues';
import type { Page } from '../templates/issue-tracker/model';
import { Options } from '../templates/issue-tracker/options';
import { Project } from '../templates/issue-tracker/project';
import { Selection } from '../templates/issue-tracker/selection';
import { Sprints, burndown } from '../templates/issue-tracker/sprints';
import { withIssueLinks } from '../templates/issue-tracker/text';
import { addDays, daysBetween, today } from '../templates/issue-tracker/words';
import { openPage } from '../testing/page';

async function open(page: Page = 'board', issue?: string, phone = false) {
  // The window of a test is small; the page only asks whether it is a phone's.
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => Object.assign(new EventTarget(), { media, matches: phone, addListener: () => undefined, removeListener: () => undefined }) as unknown as MediaQueryList);
  const own = await openPage(IssueTrackerPage);
  const { injector } = own.fixture.debugElement;
  const [project, issues, sprints, filters, options, selection] = [injector.get(Project), injector.get(Issues), injector.get(Sprints), injector.get(Filters), injector.get(Options), injector.get(Selection)];
  const stable = () => own.fixture.whenStable();
  const go = async (next: Page, key?: string, whole?: boolean) => {
    project.show(next);
    if (key) project.open(key, whole);
    await stable();
  };
  await go(page, issue);
  const type = async (field: HTMLInputElement | null, text: string) => {
    field!.value = text;
    field!.dispatchEvent(new Event('input'));
    await stable();
  };
  const submit = async (selector: string) => {
    own.host.querySelector(selector)!.dispatchEvent(new Event('submit', { cancelable: true }));
    await stable();
  };
  const key = async (name: string, more: KeyboardEventInit = {}) => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }));
    await stable();
  };
  /** The button in the line at the bottom. */
  const act = async (text: string) => {
    expect(project.message()?.action?.label).toBe(text);
    [...own.host.querySelectorAll<HTMLElement>('ox-snackbar button')].find((button) => button.textContent!.trim() === text)!.click();
    await stable();
  };
  const part = <T>(type: abstract new (...args: never[]) => T, at = 0): T => own.fixture.debugElement.queryAll(By.directive(type as never))[at].injector.get(type as never) as T;
  const cards = (column: string) => [...own.host.querySelectorAll('.ox-kanban-column')].find((own) => own.querySelector('h4')?.textContent === column)?.querySelectorAll('ox-tracker-card').length;
  const last = (name: string) => issues.get(name)!.entries.at(-1)!;
  return { ...own, project, issues, sprints, filters, options, selection, stable, go, type, submit, key, act, part, cards, last };
}

describe('the issue tracker', () => {
  afterEach(() => vi.restoreAllMocks());

  describe('the board', () => {
    it('shows the sprint that runs in its columns', async () => {
      const { host, cards } = await open();
      expect(host.querySelector('ox-tracker-board h2')!.textContent).toBe('Sprint 5');
      expect([cards('To do'), cards('In progress'), cards('In review'), cards('Done')]).toEqual([3, 3, 2, 4]);
      expect(host.querySelector('ox-tracker-board header')!.textContent).toContain('10 of 38 points');
    });

    it('moves a card, writes it down, and undoes it', async () => {
      const { part, issues, cards, last, act, stable } = await open();
      part(OxKanban).onMove.emit({ cardId: 'FER-27', fromColumn: 'todo', fromIndex: 0, toColumn: 'done', toIndex: 0 });
      await stable();
      expect(cards('Done')).toBe(5);
      expect(issues.get('FER-27')!.done).not.toBeNull();
      expect(last('FER-27').text).toBe('moved this from To do to Done');
      const inDone = issues.work().filter(({ sprint, status }) => sprint === 's5' && status === 'done');
      expect(inDone[0].key).toBe('FER-27');
      await act('Undo');
      expect(cards('Done')).toBe(4);
      expect(issues.get('FER-27')).toMatchObject({ status: 'todo', done: null });
    });

    it('asks about parts that are not finished', async () => {
      const { part, issues, act, stable } = await open();
      part(OxKanban).onMove.emit({ cardId: 'FER-24', fromColumn: 'doing', fromIndex: 0, toColumn: 'done', toIndex: 0 });
      await stable();
      await act('Finish them too');
      expect(issues.under('FER-24').every((own) => issues.isDone(own))).toBe(true);
    });

    it('makes lanes per person, and a new issue in one is theirs', async () => {
      const { fixture, host, project, press } = await open();
      const board = fixture.debugElement.query(By.css('ox-tracker-board')).componentInstance;
      board.by.set('person');
      await fixture.whenStable();
      expect([...host.querySelectorAll('.lane .cut')].map((own) => own.textContent)).toContain('Mei Tanaka');
      expect(host.querySelectorAll('ox-kanban').length).toBe(7);
      await press('New issue in To do');
      expect(project.creating()).toEqual({ sprint: 's5', status: 'todo', epic: undefined, assignee: 'robin' });
    });

    it('completes a sprint: what is open goes on, what is finished is counted', async () => {
      const { press, issues, sprints, project, host, act, fixture } = await open();
      await press('Complete sprint');
      const left = issues.work().filter((own) => own.sprint === 's5' && !issues.isDone(own)).map(({ key }) => key);
      const button = [...document.querySelectorAll<HTMLElement>('p-dialog button, .p-dialog button')].find((own) => own.textContent!.trim() === 'Complete sprint')!;
      button.click();
      await fixture.whenStable();
      expect(sprints.running()).toBeNull();
      expect(sprints.get('s5')).toMatchObject({ state: 'closed', planned: 38, finished: 10 });
      expect(left.every((key) => issues.get(key)!.sprint === 's6')).toBe(true);
      expect(host.textContent).toContain('No sprint runs now');
      await act('See the report');
      expect(project.place().page).toBe('reports');
      expect(host.querySelector('ox-tracker-reports')!.textContent).toContain('10 of 38 points were finished');
    });
  });

  describe('an issue', () => {
    it('opens beside the page, as a page of its own, and closes', async () => {
      const { host, press, project, stable } = await open();
      [...host.querySelectorAll<HTMLElement>('ox-tracker-card')].find((own) => own.textContent!.includes('FER-24'))!.click();
      await stable();
      expect(host.querySelector('ox-tracker-issue h2')!.textContent).toContain('Show how late the ferry is');
      expect(host.querySelector('ox-tracker-board')).not.toBeNull();
      await press('Show it on the whole page');
      expect(host.querySelector('ox-tracker-board')).toBeNull();
      await press('Close the issue');
      expect(project.place()).toEqual({ page: 'board' });
    });

    it('is a page of its own on a phone', async () => {
      const { host, press } = await open('board', 'FER-24', true);
      expect(host.querySelector('ox-tracker-board')).toBeNull();
      await press('Close the issue');
      expect(host.querySelector('ox-tracker-board')).not.toBeNull();
    });

    it('changes each field by its picker, with a line in the history', async () => {
      const { options, issues, last, act } = await open('board', 'FER-24');
      for (const [field, id, text] of [['assignee', 'bo', 'gave this to Bo'], ['priority', 'low', 'set the priority from High to Low'], ['points', '8', 'set the points to 8'], ['epic', 'none', 'took this out of its epic'], ['sprint', 'none', 'put this back in the backlog'], ['status', 'review', 'moved this from In progress to In review']] as const) {
        options.set(['FER-24'], field, id);
        expect(last('FER-24').text).toContain(text);
      }
      expect(issues.get('FER-24')).toMatchObject({ assignee: 'bo', priority: 'low', points: 8, epic: null, sprint: null, status: 'review' });
      await Promise.resolve();
      await new Promise((done) => setTimeout(done));
      await act('Undo');
      expect(issues.get('FER-24')!.status).toBe('doing');
    });

    it('adds a part, and counts the finished ones', async () => {
      const { host, type, submit, issues } = await open('board', 'FER-24');
      await type(host.querySelector('ox-tracker-parts input'), 'Tell the crew');
      await submit('ox-tracker-parts form');
      expect(issues.under('FER-24').at(-1)).toMatchObject({ kind: 'part', title: 'Tell the crew', parent: 'FER-24' });
      expect(host.querySelector('ox-tracker-parts')!.textContent).toContain('2 of 4 finished');
    });

    it('is blocked until the other is finished, on both sides of the link', async () => {
      const { host, issues, stable, press } = await open('board', 'FER-27');
      expect(host.querySelector('ox-tracker-issue')!.textContent).toContain('It has to wait for FER-28');
      issues.change(['FER-28'], { status: 'done' });
      await stable();
      expect(host.querySelector('ox-tracker-issue')!.textContent).not.toContain('It has to wait');
      await press('Take away the link with FER-28');
      expect(issues.get('FER-28')!.links).toEqual([]);
      issues.link('FER-27', 'blocks', 'FER-26');
      expect(issues.get('FER-26')!.links).toEqual([{ kind: 'blocked', key: 'FER-27' }]);
    });

    it('takes a comment, keeps what you did not send, and undoes a delete', async () => {
      const { fixture, host, press, project, issues, act, go } = await open('board', 'FER-24');
      await vi.waitFor(() => expect(host.querySelector('ox-tracker-talk [contenteditable=true]')).not.toBeNull());
      const editor = () => fixture.debugElement.queryAll(By.directive(OxRichText)).at(-1)!.componentInstance as OxRichText;
      editor().insertHtml('<p>Not under FER-29</p>');
      await fixture.whenStable();
      expect(project.drafts.get('talk-FER-24')).toContain('Not under');
      await go('board', 'FER-27');
      await go('board', 'FER-24');
      await press('Comment');
      const said = issues.get('FER-24')!.entries.at(-1)!;
      expect(said).toMatchObject({ kind: 'comment', author: 'robin' });
      expect(said.html).toContain('Not under FER-29');
      expect(project.drafts.has('talk-FER-24')).toBe(false);
      await vi.waitFor(() => expect(host.querySelector('ox-tracker-talk a[href="#/FER-29"]')).not.toBeNull());
      await press('Delete your comment');
      expect(issues.get('FER-24')!.entries.includes(said)).toBe(false);
      await act('Undo');
      expect(issues.get('FER-24')!.entries.at(-1)).toEqual(said);
      host.querySelector<HTMLElement>('ox-tracker-talk a[href="#/FER-29"]')!.click();
      expect(project.place().issue).toBe('FER-29');
    });

    it('goes on to the next one of the page, and shows only the time', async () => {
      const { host, press, project, stable } = await open('board', 'FER-24');
      [...host.querySelectorAll<HTMLElement>('ox-tracker-talk p-togglebutton')].find((own) => own.textContent!.trim() === 'Time')!.click();
      await stable();
      expect(host.querySelectorAll('ox-tracker-talk ol > li').length).toBe(2);
      expect(host.querySelector('ox-tracker-fields')!.textContent).toContain('1d 1h 30m worked');
      await press('Next issue');
      expect(project.place().issue).toBe('FER-27');
    });

    it('is deleted with its parts, and comes back with them', async () => {
      const { issues, project, act, stable } = await open('board', 'FER-24');
      const before = issues.all();
      issues.remove(['FER-24']);
      await stable();
      expect(issues.get('FER-41')).toBeUndefined();
      expect(issues.get('FER-29')!.links.some(({ key }) => key === 'FER-24')).toBe(false);
      expect(project.place().issue).toBeUndefined();
      await act('Undo');
      expect(issues.all().map(({ key }) => key)).toEqual(before.map(({ key }) => key));
      expect(issues.get('FER-29')!.links).toEqual(before.find(({ key }) => key === 'FER-29')!.links);
    });
  });

  describe('the backlog', () => {
    it('takes an issue from one list to another, with all that is ticked', async () => {
      const { part, issues, selection, sprints, act, stable } = await open('backlog');
      const next = part(BacklogList, 1) as unknown as { sprint(): { id: string } | null; dropped(event: Partial<CdkDragDrop<string | null>>): void };
      expect(next.sprint()?.id).toBe('s6');
      const waiting = issues.work().filter(({ sprint, status }) => !sprint && status === 'todo').slice(0, 2).map(({ key }) => key);
      selection.set(waiting);
      const drop = { item: { data: waiting[0] } as never, previousContainer: {} as never, container: { data: 's6' } as never, currentIndex: 1 };
      next.dropped(drop);
      await stable();
      const inNext = issues.work().filter(({ sprint }) => sprint === sprints.all().at(-1)!.id).map(({ key }) => key);
      expect(inNext.slice(1, 3)).toEqual(waiting);
      await act('Undo');
      expect(waiting.every((key) => issues.get(key)!.sprint === null)).toBe(true);
    });

    it('puts issues in another order', async () => {
      const { part, issues, stable } = await open('backlog');
      const before = issues.work().filter(({ sprint }) => sprint === 's5').map(({ key }) => key);
      part(OxReorderList).onReorder.emit({ id: before[2], fromIndex: 2, toIndex: 0 } as never);
      await stable();
      expect(issues.work().filter(({ sprint }) => sprint === 's5').map(({ key }) => key).slice(0, 3)).toEqual([before[2], before[0], before[1]]);
    });

    it('makes an issue with only a title, in that sprint', async () => {
      const { fixture, host, type, submit, issues } = await open('backlog');
      const add = host.querySelectorAll<HTMLElement>('ox-tracker-quick-add')[1];
      add.querySelector('button')!.click();
      await fixture.whenStable();
      await type(add.querySelector('input'), ' Tell people about it ');
      await submit('ox-tracker-quick-add form');
      expect(issues.all().at(-1)).toMatchObject({ title: 'Tell people about it', kind: 'story', sprint: 's6', key: 'FER-53' });
    });

    it('starts a sprint today, once no other runs', async () => {
      const { host, fixture, sprints, issues, project, press, stable } = await open('backlog');
      const start = () => [...host.querySelectorAll<HTMLButtonElement>('ox-tracker-backlog-list button')].find((own) => own.textContent!.trim() === 'Start')!;
      expect(start().disabled).toBe(true);
      issues.change(issues.work().filter(({ sprint }) => sprint === 's5').map(({ key }) => key), { sprint: 's6' });
      sprints.save({ ...sprints.get('s5')!, state: 'closed' });
      await stable();
      start().click();
      await stable();
      const dialog = document.querySelector<HTMLElement>('.p-dialog')!;
      expect(dialog.querySelector<HTMLInputElement>('#tracker-sprint-name')!.value).toBe('Sprint 6');
      const field = dialog.querySelector<HTMLInputElement>('#tracker-sprint-name')!;
      field.value = ' ';
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(dialog.textContent).toContain('A sprint needs a name.');
      field.value = 'Offline';
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      [...dialog.querySelectorAll<HTMLElement>('button')].find((own) => own.textContent!.trim() === 'Start sprint')!.click();
      await stable();
      expect(sprints.running()).toMatchObject({ id: 's6', name: 'Offline', from: today(), to: addDays(today(), 13) });
      expect(project.place().page).toBe('board');
      await press('Backlog');
    });

    it('adds a sprint, and deletes it with its issues back in the backlog', async () => {
      const { part, press, sprints, issues, act, stable } = await open('backlog');
      await press('New sprint');
      const added = sprints.all().at(-1)!;
      expect(added).toMatchObject({ name: 'Sprint 7', state: 'planned', from: addDays(sprints.get('s6')!.to!, 1) });
      issues.change(['FER-52'], { sprint: added.id });
      await stable();
      const own = part(BacklogList, 2) as unknown as { more(): readonly { label: string; command: () => void }[] };
      own.more().find(({ label }) => label === 'Delete')!.command();
      await stable();
      expect(sprints.get(added.id)).toBeUndefined();
      expect(issues.get('FER-52')!.sprint).toBeNull();
      await act('Undo');
      expect(issues.get('FER-52')!.sprint).toBe(added.id);
    });
  });

  describe('looking for issues', () => {
    it('keeps the search when you go to another page', async () => {
      const { filters, go, host, stable } = await open('list');
      filters.use({ id: 'bugs', state: filters.views().find(({ id }) => id === 'bugs')!.state });
      await stable();
      const bugs = filters.shown().length;
      expect(filters.shown().every(({ kind, done }) => kind === 'bug' && !done)).toBe(true);
      expect(host.querySelectorAll('ox-tracker-list tbody tr').length).toBe(bugs);
      await go('board');
      expect(host.querySelectorAll('ox-tracker-card').length).toBe(filters.shown().filter(({ sprint }) => sprint === 's5').length);
      expect([filters.active(), filters.modified()]).toEqual(['bugs', false]);
      filters.toggle('people', 'noor');
      expect(filters.modified()).toBe(true);
    });

    it('finds what is stuck', async () => {
      const { filters } = await open();
      filters.use({ id: 'stuck', state: filters.views().find(({ id }) => id === 'stuck')!.state });
      const keys = filters.shown().map(({ key }) => key);
      expect(keys).toContain('FER-31');
      expect(keys).toContain('FER-27');
      expect(keys).not.toContain('FER-24');
    });

    it('changes many at once, and undoes that as one', async () => {
      const { selection, issues, host, options, act, stable } = await open('list');
      selection.set(['FER-50', 'FER-51']);
      await stable();
      expect(host.querySelector('ox-tracker-bulk')!.textContent).toContain('2 selected');
      options.set(selection.keys(), 'sprint', 's6');
      await stable();
      expect([issues.get('FER-50')!.sprint, issues.get('FER-51')!.sprint]).toEqual(['s6', 's6']);
      await act('Undo');
      expect([issues.get('FER-50')!.sprint, issues.get('FER-51')!.sprint]).toEqual([null, null]);
    });
  });

  describe('a new issue', () => {
    const field = () => document.querySelector<HTMLInputElement>('#tracker-title');
    const button = (text: string) => [...document.querySelectorAll<HTMLElement>('.p-dialog button')].find((own) => own.textContent!.trim() === text)!;

    it('is made in the sprint of the board, and says what looks like it', async () => {
      const { press, type, issues, project, stable } = await open();
      await press('New issue');
      await vi.waitFor(() => expect(document.activeElement).toBe(field()));
      await type(field(), 'Show the late ferry');
      expect(document.querySelector('.similar')?.textContent).toContain('FER-24');
      button('Create').click();
      await stable();
      expect(issues.all().at(-1)).toMatchObject({ key: 'FER-53', title: 'Show the late ferry', sprint: 's5', author: 'robin' });
      expect(project.creating()).toBeNull();
      project.message()!.action!.run();
      expect(project.place().issue).toBe('FER-53');
    });

    it('keeps the title when you close it by accident', async () => {
      const { press, type, project, stable } = await open();
      await press('New issue');
      await type(field(), 'Half a thought');
      project.creating.set(null);
      await stable();
      await press('New issue');
      expect(field()!.value).toBe('Half a thought');
    });
  });

  describe('the other pages', () => {
    it('plans an epic on the timeline with the keyboard', async () => {
      const { host, issues, stable } = await open('timeline');
      const { from, to } = issues.get('FER-3')!;
      const bar = [...host.querySelectorAll<HTMLElement>('ox-tracker-epic-bar button')].find((own) => own.textContent!.includes('Bring your bike'))!;
      bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await stable();
      expect(issues.get('FER-3')).toMatchObject({ from: addDays(from!, 1), to: addDays(to!, 1) });
      bar.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
      await stable();
      expect(issues.get('FER-3')).toMatchObject({ from: addDays(from!, 1), to: addDays(to!, 2) });
    });

    it('shows the issues of an epic below it', async () => {
      const { host, press } = await open('timeline');
      expect(host.querySelectorAll('.part').length).toBe(0);
      await press('Issues of Bring your bike');
      expect(host.querySelectorAll('.name.child').length).toBe(6);
      expect(host.querySelectorAll('.part').length).toBe(5);
    });

    it('says how the sprint goes', async () => {
      const { host } = await open('reports');
      expect(host.querySelector('ox-tracker-reports')!.textContent).toMatch(/28 points left with 5 days to go, \d+ points behind an even pace/);
    });

    it('adds a column, and moves what is in one when it is deleted', async () => {
      const { host, type, submit, project, issues, go, cards, act, press } = await open('settings');
      await type(host.querySelector('input[name=column]'), 'On the test phone');
      await submit('form:has(input[name=column])');
      expect(project.statuses().map(({ name }) => name)).toEqual(['To do', 'In progress', 'In review', 'On the test phone', 'Done']);
      await press('Delete In review');
      expect(issues.get('FER-28')!.status).toBe('doing');
      await go('board');
      expect(cards('In progress')).toBe(5);
      await act('Undo');
      expect(issues.get('FER-28')!.status).toBe('review');
      expect(cards('In review')).toBe(2);
    });

    it('goes everywhere with the keyboard', async () => {
      const { key, project, part, issues } = await open();
      await key('g');
      await key('l');
      expect(project.place().page).toBe('backlog');
      project.open('FER-24');
      await key('j');
      expect(project.place().issue).toBe('FER-27');
      await key('k');
      await key('i');
      expect(issues.get('FER-24')!.assignee).toBe('robin');
      await key('Escape');
      expect(project.place().issue).toBeUndefined();
      await key('c');
      expect(project.creating()).toEqual({});
      project.creating.set(null);
      await key('k', { ctrlKey: true });
      expect(project.searching()).toBe(true);
      part(OxCommandPalette).onPick.emit({ item: { id: 'page:reports', label: '' } } as never);
      expect(project.place().page).toBe('reports');
    });

    it('opens an issue from a notification', async () => {
      const { press, project, stable } = await open();
      await press('Notifications, 3 new');
      [...document.querySelectorAll<HTMLElement>('ox-notification-list button, ox-notification-list a')].find((own) => own.textContent!.includes('Bo cannot go on'))!.click();
      await stable();
      expect(project.place().issue).toBe('FER-31');
      expect(project.unread()).toBe(2);
    });
  });

  describe('what it counts with', () => {
    it('draws the points that are left, up to today', () => {
      const sprint = { id: 'x', name: 'X', goal: '', state: 'running' as const, from: '2026-03-02', to: '2026-03-06' };
      const done = (points: number, day: string | null) => ({ points, done: day && `${day}T12:00:00` }) as never;
      const { days, left, even } = burndown(sprint, [done(5, '2026-03-03'), done(3, null), done(2, '2026-03-04')], '2026-03-04');
      expect(days.length).toBe(5);
      expect(left).toEqual([10, 5, 3, null, null]);
      expect(even).toEqual([10, 7.5, 5, 2.5, 0]);
    });

    it('makes links of issues that exist, but not in code or in a link', () => {
      const known = (key: string) => key === 'FER-1';
      expect(withIssueLinks('<p>See FER-1 and FER-9</p>', known)).toBe('<p>See <a href="#/FER-1">FER-1</a> and FER-9</p>');
      expect(withIssueLinks('<code>FER-1</code> <a href="x">FER-1</a>', known)).toBe('<code>FER-1</code> <a href="x">FER-1</a>');
    });

    it('pulls a bar, but never through its other end', () => {
      const bar = { from: '2026-03-10', to: '2026-03-12' };
      expect(pulled(bar, 'all', -3)).toEqual({ from: '2026-03-07', to: '2026-03-09' });
      expect(pulled(bar, 'from', 9)).toEqual({ from: '2026-03-12', to: '2026-03-12' });
      expect(pulled(bar, 'to', -9)).toEqual({ from: '2026-03-10', to: '2026-03-10' });
    });

    it('starts and ends the axis at a month, with a line on each Monday', () => {
      const axis = axisOf(['2026-03-10', '2026-04-20'], 'months');
      expect([axis.from, axis.to]).toEqual(['2026-03-01', '2026-06-01']);
      expect(axis.months.map(({ label }) => label)).toEqual(['March 2026', 'April 2026', 'May 2026']);
      expect(axis.lines[0]).toMatchObject({ label: '2', left: 7 });
      expect(daysBetween(today(), addDays(today(), 40))).toBe(40);
    });
  });
});
