import { By } from '@angular/platform-browser';
import { OxCommandPalette } from 'optimus-ext/command-palette';
import { OxKanban } from 'optimus-ext/kanban';
import { CrmPage } from '../templates/crm';
import { Book } from '../templates/crm/book';
import { parseCsv, toCsv } from '../templates/crm/csv';
import { inMonth } from '../templates/crm/deal-forecast';
import { Desk } from '../templates/crm/desk';
import { Editor } from '../templates/crm/editor';
import { Filters, NOBODY } from '../templates/crm/filters';
import { Log } from '../templates/crm/log';
import { fill } from '../templates/crm/mail-form';
import type { Page, Ref } from '../templates/crm/model';
import { NONE, Options } from '../templates/crm/options';
import { Planner } from '../templates/crm/planner';
import { daysToWin, funnel, winRate } from '../templates/crm/reports';
import { Selection } from '../templates/crm/selection';
import { addDays, dayFromNow, monthOf, today } from '../templates/crm/words';
import { dropFiles, openPage } from '../testing/page';

async function open(page: Page = 'deals', record?: Ref) {
  const own = await openPage(CrmPage);
  const { injector } = own.fixture.debugElement;
  const [desk, book, log, filters, options, planner, selection] = [injector.get(Desk), injector.get(Book), injector.get(Log), injector.get(Filters), injector.get(Options), injector.get(Planner), injector.get(Selection)];
  const stable = () => own.fixture.whenStable();
  const go = async (next: Page, ref?: Ref) => {
    desk.show(next);
    if (ref) desk.open(ref);
    await stable();
  };
  await go(page, record);
  const type = async (selector: string, text: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await stable();
  };
  const key = async (name: string, more: KeyboardEventInit = {}) => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }));
    await stable();
  };
  /** The button in the line at the bottom. */
  const act = async (text: string) => {
    await stable();
    expect(desk.message()?.action?.label).toBe(text);
    [...own.host.querySelectorAll<HTMLElement>('ox-snackbar button')].find((button) => button.textContent!.trim() === text)!.click();
    await stable();
  };
  /** A button of the dialog that is open. */
  const answer = async (text: string) => {
    [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === text)!.click();
    await stable();
  };
  const move = async (cardId: string, toColumn: string, toIndex = 0) => {
    const { columnId } = own.fixture.debugElement.query(By.directive(OxKanban)).componentInstance.cards().find((card: { readonly id: string }) => card.id === cardId);
    own.fixture.debugElement.query(By.directive(OxKanban)).triggerEventHandler('onMove', { cardId, fromColumn: columnId, toColumn, fromIndex: 0, toIndex });
    await stable();
  };
  const history = (ref: Ref) => log.of(ref).map(({ title }) => title);
  return { ...own, desk, book, log, filters, options, planner, selection, stable, go, type, key, act, answer, move, history };
}

describe('crm template', () => {
  afterEach(() => vi.restoreAllMocks());

  it('moves a deal to another stage, writes it down, and takes it back', async () => {
    const { book, move, act, history } = await open();
    const { since } = book.deal('d4')!;
    await move('d4', 'offer');
    expect(book.deal('d4')).toMatchObject({ stage: 'offer', reached: 'offer' });
    expect(book.deal('d4')!.since > since).toBe(true);
    expect(history('deal/d4')[0]).toBe('moved this from Demo to Offer');
    expect(history('company/c4')).not.toContain('moved this from Demo to Offer');
    await act('Undo');
    expect(book.deal('d4')).toMatchObject({ stage: 'demo', since });
    expect(history('deal/d4')[0]).not.toContain('Offer');
  });

  it('keeps the order in which you put the deals', async () => {
    const { book, move } = await open();
    const order = () => book.deals().filter(({ stage }) => stage === 'offer').map(({ id }) => id);
    expect(order()).toEqual(['d2', 'd3', 'd6']);
    await move('d6', 'offer', 0);
    expect(order()).toEqual(['d6', 'd2', 'd3']);
    await move('d6', 'offer', 2);
    expect(order()).toEqual(['d2', 'd3', 'd6']);
  });

  it('asks for how much when a deal is won, and makes customers of the people in it', async () => {
    const { desk, book, move, answer, history, act } = await open();
    await move('d1', 'won');
    expect(book.deal('d1')!.stage).toBe('sign');
    expect(document.querySelector<HTMLInputElement>('#crm-won-day')!.value).not.toBe('');
    await answer('It is won');
    expect(desk.closing()).toBeNull();
    expect(book.deal('d1')).toMatchObject({ stage: 'won', reached: 'sign', closes: today() });
    expect(book.person('p1')!.standing).toBe('customer');
    expect(history('deal/d1')[0]).toBe('won this deal, €31,380');
    await act('Undo');
    expect(book.deal('d1')).toMatchObject({ stage: 'sign', closed: null });
    expect(book.person('p1')!.standing).toBe('lead');
  });

  it('asks why when a deal is lost, and opens it again where it was', async () => {
    const { book, press, answer, history, host, log, fixture } = await open('deals', 'deal/d3');
    await press('Lost');
    const lose = [...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === 'It is lost')!;
    expect(lose.disabled).toBe(true);
    document.querySelector<HTMLElement>('[role=dialog] .reason input')!.click();
    await fixture.whenStable();
    const editors = fixture.debugElement.queryAll(By.directive(Editor));
    (editors.at(-1)!.componentInstance as Editor).write('<p>Ask for the budget sooner.</p>');
    await answer('It is lost');
    expect(book.deal('d3')).toMatchObject({ stage: 'lost', reached: 'offer', reason: 'Too expensive' });
    expect(history('deal/d3')).toContain('lost this deal: too expensive');
    expect(log.of('deal/d3').some(({ html }) => html.includes('Ask for the budget sooner'))).toBe(true);
    expect(host.querySelector('header .muted')!.textContent).toContain('too expensive');
    await press('Open again');
    expect(book.deal('d3')).toMatchObject({ stage: 'offer', closed: null, reason: null });
  });

  it('marks a deal that stays too long, is late or has no next step', async () => {
    const { book, filters, host, stable } = await open();
    expect(book.slow(book.deal('d3')!)).toBe(4);
    expect(book.slow(book.deal('d1')!)).toBe(0);
    filters.deals.use(filters.deals.views().find(({ id }) => id === 'slow')!);
    await stable();
    expect(filters.deals.shown().map(({ id }) => id)).toEqual(['d3', 'd5', 'd9', 'd12', 'd13']);
    expect(filters.deals.active()).toBe('slow');
    expect(host.querySelectorAll('ox-crm-card').length).toBe(5);
  });

  it('counts what is expected with the chance of each stage', async () => {
    const { book } = await open();
    expect(book.weighted([book.deal('d1')!, book.deal('d13')!])).toBe(Math.round(31_380 * 0.9 + 4500 * 0.1));
  });

  it('moves a deal to another month in the forecast, but never to the past', async () => {
    const { desk, book, stable, move, act } = await open();
    desk.dealView.set('forecast');
    await stable();
    const next = monthOf(today(), 1);
    await move('d1', next);
    expect(monthOf(book.deal('d1')!.closes!)).toBe(next);
    await act('Undo');
    await move('d13', monthOf(today()));
    expect(book.deal('d13')!.closes! >= today()).toBe(true);
    expect(monthOf(book.deal('d13')!.closes!)).toBe(monthOf(today()));
    expect(inMonth('2026-01-31', '2026-02')).toBe('2026-02-28');
    expect(inMonth('2026-01-15', '2026-02')).toBe('2026-02-15');
  });

  it('finds deals by what you type and by whose they are, and keeps a view of it', async () => {
    const { filters, stable, host } = await open();
    filters.deals.toggle('robin');
    filters.deals.toggle(NOBODY);
    await stable();
    expect(new Set(filters.deals.shown().map(({ owner }) => owner))).toEqual(new Set(['robin', null]));
    filters.deals.save('Robin and nobody');
    filters.deals.clear();
    expect(filters.deals.any()).toBe(false);
    filters.deals.use(filters.deals.views().at(-1)!);
    expect(filters.deals.owners()).toEqual(['robin', NOBODY]);
    await stable();
    expect(host.querySelectorAll('ox-crm-filter-bar [aria-pressed=true]').length).toBe(2);
  });

  it('changes many deals at once, and takes that back in one go', async () => {
    const { desk, book, stable, selection, options, act } = await open();
    desk.dealView.set('table');
    await stable();
    selection.refs.set(['deal/d4', 'deal/d5']);
    await stable();
    options.set(selection.refs(), 'owner', 'mei');
    await stable();
    expect(['d4', 'd5'].map((id) => book.deal(id)!.owner)).toEqual(['mei', 'mei']);
    expect(desk.message()!.text).toBe('2 deals: for Mei Tanaka');
    await act('Undo');
    expect(['d4', 'd5'].map((id) => book.deal(id)!.owner)).toEqual(['bo', 'ada']);
    options.set(['deal/d4'], 'owner', NONE);
    expect(book.deal('d4')!.owner).toBeNull();
  });

  it('follows what they buy with the value', async () => {
    const { book, host } = await open('deals', 'deal/d6');
    expect(book.deal('d6')!.value).toBe(7200);
    book.setLines('d6', [{ product: 'berth', count: 3, off: 50 }]);
    expect(book.deal('d6')!.value).toBe(5400);
    expect(host.querySelector('ox-crm-lines')).not.toBeNull();
    book.setLines('d6', []);
    // Without products you set the value yourself.
    expect(book.deal('d6')!.value).toBe(5400);
  });

  it('sends a mail from a template, reminds you, and takes both back with your text', async () => {
    const { desk, fixture, log, stable, press, act, key } = await open('deals', 'deal/d2');
    await key('e');
    await stable();
    const mail = fixture.debugElement.query(By.css('ox-crm-mail')).componentInstance;
    mail.use('offer');
    await stable();
    expect(mail.subject()).toBe('Our offer for Port of Vlissingen');
    expect((fixture.debugElement.query(By.directive(Editor)).componentInstance as Editor).html()).toContain('Hi Joris');
    mail.remind.set(true);
    await stable();
    await press('Send');
    const [sent] = log.of('deal/d2');
    expect(sent).toMatchObject({ kind: 'email', title: 'Our offer for Port of Vlissingen', to: ['p9'], opened: null });
    expect(log.of('person/p9')[0].id).toBe(sent.id);
    expect(log.planned().find(({ title }) => title.startsWith('Did Joris read'))!.due).toBe(dayFromNow(3));
    expect(mail.subject()).toBe('');
    await act('Undo');
    expect(log.of('deal/d2')[0].id).not.toBe(sent.id);
    expect(log.planned().some(({ title }) => title.startsWith('Did Joris read'))).toBe(false);
    expect(mail.subject()).toBe('Our offer for Port of Vlissingen');
    expect(desk.drafts.get('mail-deal/d2')).toContain('Hi Joris');
  });

  it('makes a name safe before it goes into a mail', () => {
    expect(fill('<p>{first name} of {company}, {else}</p>', { 'first name': '<b>', company: 'A & B' })).toBe('<p>&#60;b&#62; of A &#38; B, {else}</p>');
  });

  it('answers a mail that came in', async () => {
    const { fixture, press, stable } = await open('deals', 'deal/d1');
    await press('Answer');
    await new Promise((resolve) => setTimeout(resolve));
    await stable();
    const mail = fixture.debugElement.query(By.css('ox-crm-mail')).componentInstance;
    expect(mail.subject()).toBe('Re: We can sign this week');
    expect(mail.to()).toEqual(['p1']);
  });

  it('asks what comes next when nothing is planned any more', async () => {
    const { desk, book, log, planner, act, answer, type, stable } = await open('todo');
    planner.finish(log.next('deal/d6')!);
    await stable();
    expect(desk.next()).toBe('deal/d6');
    await act('Undo');
    expect(desk.next()).toBeNull();
    planner.finish(log.next('deal/d6')!);
    await stable();
    await type('[role=dialog] input[name=title]', 'Send the drawing');
    await answer('Plan it');
    expect(desk.next()).toBeNull();
    expect(log.next('deal/d6')).toMatchObject({ title: 'Send the drawing', due: dayFromNow(1), about: book.around('deal/d6') });
    // With something else planned there is nothing to ask.
    planner.finish(log.next('deal/d1')!);
    expect(desk.next()).toBeNull();
  });

  it('puts off a meeting and keeps its time', async () => {
    const { log, planner } = await open('todo');
    const meeting = log.planned().find(({ title }) => title === 'Demo of the rosters')!;
    planner.move(meeting, 7);
    expect(log.planned().find(({ id }) => id === meeting.id)!.due).toBe(`${addDays(today(), 7)}T14:30`);
    expect(planner.groups('robin').map(({ id }) => id)).toEqual(['late', 'today', 'tomorrow', 'week']);
    expect(planner.unplanned().map(({ id }) => id)).toEqual(['d5', 'd9', 'd12', 'd13']);
  });

  it('finds somebody who is there twice, and makes one of them', async () => {
    const { book, log, press, answer, act, host } = await open('people', 'person/p1');
    expect(host.textContent).toContain('I. Dahl looks like the same person');
    log.add({ kind: 'note', about: ['person/p18'], title: '', html: '<p>From the website</p>' });
    await press('Compare them');
    await answer('Make one');
    expect(book.person('p18')).toBeUndefined();
    expect(book.person('p1')).toMatchObject({ name: 'Ingrid Dahl', role: 'Head of operations', owner: 'robin' });
    expect(log.of('person/p1').some(({ html }) => html.includes('From the website'))).toBe(true);
    await act('Undo');
    expect(book.person('p18')!.name).toBe('I. Dahl');
  });

  it('makes a deal with a company and a person that are not there yet', async () => {
    const { desk, book, stable, answer, act, fixture } = await open();
    desk.creating.set({ kind: 'deal', stage: 'demo' });
    await stable();
    const form = fixture.debugElement.query(By.css('ox-crm-create')).componentInstance;
    form.set({ name: 'Boats on the lake', company: 'Saimaa Boats', person: 'Nina Aalto', value: 9000 });
    await stable();
    expect(form.made()).toBe('Saimaa Boats and Nina Aalto are not there yet, and will be added too.');
    await answer('Add');
    const [deal] = book.deals();
    expect(deal).toMatchObject({ title: 'Boats on the lake', stage: 'demo', value: 9000 });
    expect(book.company(deal.company)!.name).toBe('Saimaa Boats');
    expect(book.person(deal.people[0])).toMatchObject({ name: 'Nina Aalto', company: deal.company });
    await act('Open');
    expect(desk.place()).toEqual({ page: 'deals', record: `deal/${deal.id}` });
  });

  it('says when a new person looks like one that is there', async () => {
    const { desk, stable, fixture } = await open('people');
    desk.creating.set({ kind: 'person' });
    await stable();
    const form = fixture.debugElement.query(By.css('ox-crm-create')).componentInstance;
    form.set({ name: 'Somebody', phone: '+47 5550112' });
    expect(form.similar()).toEqual(['person/p1', 'person/p18']);
    form.set({ phone: '', name: 'J. Maes', company: 'port of vlissingen' });
    expect(form.similar()).toEqual(['person/p9']);
  });

  it('reads people from a file, and fills up who is there already', async () => {
    const { desk, book, stable, fixture, answer, act } = await open('people');
    book.change(['person/p11'], { role: '' });
    const before = book.people().length;
    desk.importing.set(true);
    await stable();
    const form = fixture.debugElement.query(By.css('ox-crm-import')).componentInstance;
    form.text.set(form.example);
    await stable();
    expect(form.fits()).toEqual(['name', 'email', 'role', 'companyName']);
    expect(form.sum()).toBe('3 people found. One is there already: only what is empty will be filled in.');
    await answer('Add them');
    expect(book.people().length).toBe(before + 2);
    expect(book.person('p11')!.role).toBe('Harbour master');
    expect(book.companies().at(-1)!.name).toBe('Saimaa Boats');
    await act('Undo');
    expect(book.people().length).toBe(before);
    expect(book.companies().at(-1)!.name).toBe('Fährlinie Sylt');
  });

  it('reads and writes files with quotes, and makes no formula of a name', () => {
    expect(parseCsv('a;b\n"x;y";"say ""hi"""\r\n\nlast')).toEqual([['a', 'b'], ['x;y', 'say "hi"'], ['last']]);
    expect(toCsv([['Name', 1, null], ['=1+1', 'say "hi"', 2.5]])).toBe('"Name",1,""\r\n"\'=1+1","say ""hi""",2.5');
  });

  it('deletes a company without its people, and brings everything back', async () => {
    const { desk, book, log, act } = await open('companies', 'company/c7');
    book.remove(['company/c7']);
    expect(desk.place()).toEqual({ page: 'companies' });
    expect(book.person('p9')!.company).toBeNull();
    expect(book.deal('d2')!.company).toBeNull();
    expect(log.next('deal/d2')).toBeDefined();
    await act('Undo');
    expect(book.person('p9')!.company).toBe('c7');
  });

  it('takes a stage off, and puts its deals in the one before', async () => {
    const { desk, book, act } = await open('settings');
    book.removeStage('demo');
    expect(desk.openStages().map(({ id }) => id)).toEqual(['new', 'talk', 'offer', 'sign']);
    expect(book.deal('d4')!.stage).toBe('talk');
    await act('Undo');
    expect(book.deal('d4')!.stage).toBe('demo');
    expect(desk.openStages().length).toBe(5);
  });

  it('counts how far deals come, how many are won and how long that takes', async () => {
    const { desk, book } = await open('reports');
    const won = book.deals().filter(({ stage }) => stage === 'won');
    const ended = book.deals().filter(({ closed }) => closed);
    const steps = funnel(book.deals(), desk.stages());
    expect(steps[0].count).toBe(book.deals().length);
    expect(steps.at(-1)).toMatchObject({ id: 'won', count: won.length, on: null });
    expect(steps.every(({ count }, at) => !at || count <= steps[at - 1].count)).toBe(true);
    expect(winRate(ended, ({ stage }) => stage === 'won')).toBe(Math.round((won.length / ended.length) * 100));
    expect(winRate([], () => true)).toBeNull();
    expect(daysToWin([])).toBeNull();
    expect(daysToWin(won)).toBeGreaterThan(20);
  });

  it('goes everywhere by keyboard', async () => {
    const { desk, key, go, stable, fixture } = await open();
    await key('g');
    await key('p');
    expect(desk.place().page).toBe('people');
    await key('c');
    expect(desk.creating()).toEqual({ kind: 'person' });
    desk.creating.set(null);
    // Escape belongs to the dialog until it is gone.
    await vi.waitFor(() => expect(document.querySelector('.p-dialog-mask')).toBeNull());
    await go('deals', 'deal/d1');
    await key('j');
    expect(desk.place().record).toBe('deal/d2');
    await key('k');
    expect(desk.place().record).toBe('deal/d1');
    await key('Escape');
    expect(desk.place()).toEqual({ page: 'deals' });
    await key('k', { ctrlKey: true });
    const palette = fixture.debugElement.query(By.directive(OxCommandPalette)).componentInstance as OxCommandPalette;
    expect(palette.groups().map(({ label }) => label)).toEqual(['Do', 'Go to', 'Deals', 'People', 'Companies']);
    fixture.debugElement.query(By.directive(OxCommandPalette)).triggerEventHandler('onPick', { item: { id: 'open:company/c3' } });
    await stable();
    expect(desk.place()).toEqual({ page: 'companies', record: 'company/c3' });
  });

  it('shows every kind of record and every page', async () => {
    const { go, host } = await open();
    for (const page of ['deals', 'todo', 'people', 'companies', 'reports', 'settings'] as const) {
      await go(page);
      expect(host.querySelector('main')!.textContent!.trim().length, page).toBeGreaterThan(20);
    }
    for (const ref of ['deal/d1', 'deal/d20', 'deal/d23', 'person/p5', 'company/c2'] as const) {
      await go('deals', ref);
      expect(host.querySelector('ox-crm-record header')!.textContent, ref).toBeTruthy();
      expect(host.querySelectorAll('ox-crm-history li').length, ref).toBeGreaterThan(0);
    }
  });

  it('reads people from a file you drop on the box, and no other kind of file', async () => {
    const { desk, book, stable } = await open('people');
    desk.importing.set(true);
    await stable();
    dropFiles('ox-crm-import ox-file-drop > *', new File(['x'], 'photo.png', { type: 'image/png' }));
    await stable();
    expect(document.querySelector('ox-crm-import [role=alert]')!.textContent).toContain('photo.png');
    dropFiles('ox-crm-import ox-file-drop > *', new File(['Name,Email\nAda Blom,ada@blom.example'], 'people.csv', { type: 'text/csv' }));
    await vi.waitFor(() => expect(document.querySelector('ox-crm-import')!.textContent).toContain('1 person found'));
    const before = book.people().length;
    [...document.querySelectorAll<HTMLElement>('ox-crm-import button')].find((own) => own.textContent!.trim().startsWith('Add'))!.click();
    await stable();
    expect(book.people().length).toBe(before + 1);
  });
});
