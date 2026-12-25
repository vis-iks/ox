import { MonitoringPage } from '../templates/monitoring';
import { Alerts } from '../templates/monitoring/alerts';
import { answer } from '../templates/monitoring/answers';
import { Boards } from '../templates/monitoring/boards';
import { toBuild, toText, unitOf } from '../templates/monitoring/builder';
import { changesBetween } from '../templates/monitoring/changes';
import { Clock } from '../templates/monitoring/clock';
import { Current } from '../templates/monitoring/current';
import { BOARDS } from '../templates/monitoring/data-boards';
import { ROUTES, RULES } from '../templates/monitoring/data-alerts';
import { Desk } from '../templates/monitoring/desk';
import { Explorer } from '../templates/monitoring/explorer';
import { fromFile, toFile } from '../templates/monitoring/file';
import { bottomOf, put, roomFor, settle, spread } from '../templates/monitoring/grid';
import { parse, parseLog } from '../templates/monitoring/language';
import { Mistake } from '../templates/monitoring/lexer';
import { linesOf } from '../templates/monitoring/lines';
import { panel, panelsOf, query, spot } from '../templates/monitoring/make';
import type { Page, Rule, Span } from '../templates/monitoring/model';
import { HOUR, MINUTE } from '../templates/monitoring/noise';
import { probe, Sources } from '../templates/monitoring/sources';
import { BROKEN, OPENED } from '../templates/monitoring/story';
import { suggest } from '../templates/monitoring/suggest';
import { traceOf, tracesOf } from '../templates/monitoring/traces';
import { format, stepOf } from '../templates/monitoring/units';
import { allValues, titled, troubleOf } from '../templates/monitoring/variables';
import { routesFor, stretchesOf, timesOff, watch } from '../templates/monitoring/watch';
import { openPage } from '../testing/page';

async function open(viewer = 'ilse') {
  const own = await openPage(MonitoringPage);
  const { injector } = own.fixture.debugElement;
  const stores = { alerts: injector.get(Alerts), boards: injector.get(Boards), clock: injector.get(Clock), current: injector.get(Current), desk: injector.get(Desk), explorer: injector.get(Explorer), sources: injector.get(Sources) };
  const stable = () => own.fixture.whenStable();
  const go = async (page: Page) => { stores.desk.show(page); await stable(); };
  const key = async (name: string, more: KeyboardEventInit = {}) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await stable(); };
  const undo = async () => { await stable(); expect(stores.desk.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  const type = async (selector: string, text: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await stable();
  };
  /** A button of the dialog that is open. */
  const reply = async (text: string) => { [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === text)!.click(); await stable(); };
  const text = (selector = 'main') => own.host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const names = () => [...own.host.querySelectorAll('button, a')].map((one) => (one.getAttribute('aria-label') ?? one.textContent ?? '').trim());
  if (viewer !== 'ilse') { stores.desk.become(viewer); await stable(); }
  return { ...own, ...stores, stable, go, key, undo, type, reply, text, names };
}

/** The last six hours, a value for every minute. */
const SPAN: Span = { from: OPENED - 6 * HOUR, to: OPENED, step: MINUTE };
const ask = (text: string, span = SPAN) => answer([query(text)], span);
/** What a query says at one moment. */
const at = (text: string, time: number): number => ask(text, { from: time, to: time, step: MINUTE }).series[0].values[0]!;
const wrong = (text: string, read: (text: string) => unknown = parse): Mistake => { try { read(text); } catch (error) { return error as Mistake; } throw new Error(`${text} should be wrong`); };

describe('monitoring template', () => {
  describe('numbers', () => {
    it('gives the same value for a moment, whatever the range or the zoom', () => {
      const time = OPENED - 90 * MINUTE;
      const wide = ask('queue_waiting', { from: OPENED - 6 * HOUR, to: OPENED, step: MINUTE });
      const close = ask('queue_waiting', { from: time, to: time + 10 * MINUTE, step: MINUTE });
      expect(wide.series[0].values[wide.times.indexOf(time)]).toBe(close.series[0].values[0]);
    });

    it('shows the incident in everything that has to do with it, and nowhere else', () => {
      const [during, before] = [BROKEN.from + 20 * MINUTE, BROKEN.from - 24 * HOUR];
      const failing = (service: string, time: number) => at(`sum(rate(http_requests_total{service="${service}", code=~"5.."}[5m])) / sum(rate(http_requests_total{service="${service}"}[5m]))`, time);
      expect(failing('payments', during)).toBeGreaterThan(10 * failing('payments', before));
      expect(failing('search', during)).toBeLessThan(0.05);
      expect(at('db_connections{machine="db-1"}', during)).toBeGreaterThan(2 * at('db_connections{machine="db-1"}', before));
    });

    it('keeps a counter going up, and has more visitors by day than by night', () => {
      const { values } = ask('sum(http_requests_total{service="web"})').series[0];
      expect(values.every((value, one) => !one || value! >= values[one - 1]!)).toBe(true);
      const hour = (own: number) => { const day = new Date(OPENED - 2 * 24 * HOUR); day.setHours(own, 0, 0, 0); return at('sum(rate(http_requests_total{service="web"}[5m]))', day.getTime()); };
      expect(hour(20)).toBeGreaterThan(2 * hour(4));
    });

    it('writes numbers with a unit, and no more digits than needed', () => {
      expect([format(1234, 'short'), format(0.0123, 'share'), format(0.343, 'seconds'), format(600, 'seconds'), format(1_073_741_824, 'bytes'), format(null)]).toEqual(['1.23k', '1.2%', '343 ms', '10 min', '1 GB', '–']);
    });

    it('steps along an axis in minutes and in powers of two', () => {
      expect([stepOf('seconds', 1800), stepOf('seconds', 20), stepOf('bytes', 5 * 1024 ** 3), stepOf('short', 5000)]).toEqual([600, undefined, 1024 ** 3, undefined]);
    });
  });

  describe('the query language', () => {
    it('counts with lines that have the same labels', () => {
      const share = ask('db_connections / db_connections_max * 100');
      expect(share.series.map(({ labels }) => labels['machine'])).toEqual(['db-1', 'db-2']);
      expect(share.series.every(({ values }) => values.every((value) => value! >= 0 && value! <= 100))).toBe(true);
    });

    it('takes lines together, by the labels you ask for', () => {
      expect(ask('sum by (service) (rate(http_requests_total[5m]))').series).toHaveLength(8);
      expect(ask('sum(rate(http_requests_total[5m]))').series).toHaveLength(1);
      expect(ask('topk(3, sum by (service) (rate(http_requests_total[5m])))').series.length).toBeGreaterThanOrEqual(3);
    });

    it('does times before plus, and obeys brackets', () => {
      expect([at('1 + 2 * 3', OPENED), at('(1 + 2) * 3', OPENED), at('-2 + 5', OPENED)]).toEqual([7, 9, 3]);
    });

    it('says what is wrong, where, and what to do about it', () => {
      const unknown = wrong('sum(rate(http_request_total[5m]))').trouble;
      expect([unknown.from, unknown.to]).toEqual([9, 27]);
      expect(`${unknown.text} ${unknown.hint}`).toContain('http_requests_total');
      expect(wrong('rate(http_requests_total)').trouble.hint ?? wrong('rate(http_requests_total)').trouble.text).toMatch(/\[5m\]/);
      expect(wrong('sum(up').trouble.from).toBeGreaterThanOrEqual(4);
    });

    it('does not stop the other queries when one is wrong', () => {
      const { series, troubles } = answer([query('queue_waiting', '', 'A'), query('sum(', '', 'B')], SPAN);
      expect(series.map((own) => own.query)).toEqual(['A']);
      expect(troubles.map((own) => own.query)).toEqual(['B']);
    });

    it('reads the log with labels and words', () => {
      const lines = linesOf(parseLog('{service="payments", level="error"} |= "connection"'), BROKEN.from, BROKEN.back, 50);
      expect(lines.length).toBeGreaterThan(5);
      expect(lines.every(({ service, level, message }) => service === 'payments' && level === 'error' && message.includes('connection'))).toBe(true);
      expect(wrong('{colour="red"}', parseLog).trouble.text).toContain('colour');
    });

    it('suggests what fits where the cursor is', () => {
      const names = (text: string) => suggest(text, text.length, 'metrics').items.map((own) => own.text);
      expect(names('http_req')).toContain('http_requests_total');
      expect(names('http_requests_total{')).toContain('service');
      expect(names('http_requests_total{service="pa')).toContain('payments');
    });
  });

  describe('the builder', () => {
    it('reads what it wrote, and gives up on what does not fit in a form', () => {
      for (const text of ['sum by (service) (rate(http_requests_total{code=~"5.."}[5m]))', 'queue_waiting', 'topk(3, avg by (machine) (machine_cpu_percent))']) {
        const build = toBuild(text);
        expect(build, text).not.toBeNull();
        expect(toText(build!)).toBe(text);
      }
      expect(toBuild('db_connections / db_connections_max')).toBeNull();
    });

    it('guesses the unit', () => {
      expect([unitOf('rate(http_requests_total[5m])'), unitOf('db_replica_behind_seconds')]).toEqual(['perSecond', 'seconds']);
    });
  });

  describe('the grid', () => {
    const at4 = (id: string, x: number, y: number, w = 12, h = 4) => ({ id, spot: spot(x, y, w, h) });

    it('pushes down what is in the way, and lets everything rise again', () => {
      const moved = put([at4('a', 0, 0), at4('b', 0, 4), at4('c', 12, 0)], 'b', spot(0, 0, 12, 4));
      expect(moved.map(({ id, spot: { y } }) => [id, y])).toEqual([['a', 4], ['b', 0], ['c', 0]]);
      expect(settle([at4('a', 0, 9)])[0].spot.y).toBe(0);
    });

    it('keeps a panel within the columns, and finds the first room', () => {
      expect(put([at4('a', 0, 0)], 'a', spot(20, -3, 12, 4))[0].spot).toEqual(spot(12, 0, 12, 4));
      expect(roomFor([at4('a', 0, 0)], 12, 4)).toEqual(spot(12, 0, 12, 4));
    });

    it('repeats a panel for each value, and moves down what is under it', () => {
      const all = [panel('one', 'lines', '$machine', spot(0, 0, 12, 6), [], { repeat: 'machine' }), panel('under', 'text', '', spot(0, 6, 24, 2), [])];
      const shown = spread(all, { machine: ['api-1', 'api-2', 'db-1'] });
      expect(shown.filter(({ of }) => of).map(({ of }) => of!.value)).toEqual(['api-1', 'api-2', 'db-1']);
      expect(shown.find(({ panel: { id } }) => id === 'under')!.spot.y).toBe(12);
      const beside = (many: number) => spread([all[0], panel('beside', 'text', '', spot(12, 0, 12, 6), [])], { machine: ['a', 'b', 'c', 'd'].slice(0, many) }).map((own) => ({ id: own.key, spot: own.spot }));
      for (const many of [1, 2, 3, 4]) expect(settle(beside(many)).map((own) => own.spot), `${many} values`).toEqual(beside(many).map((own) => own.spot));
      expect(beside(4).at(-1)!.spot.y).toBe(12);
    });
  });

  describe('dashboards as data', () => {
    it('have no query that is wrong, and no panels on top of each other', () => {
      for (const board of BOARDS) {
        const values = allValues(board, {});
        for (const { title, kind, queries } of panelsOf(board)) if (kind !== 'logs') expect(answer(queries, { ...SPAN, step: 30 * MINUTE }, values).troubles.map(({ text }) => text), `${board.title}: ${title}`).toEqual([]);
        for (const { panels } of board.sections) expect(settle(panels).map((own) => own.spot)).toEqual(panels.map((own) => own.spot));
      }
    });

    it('come back from a file the way they went in, and say what is wrong with a file', () => {
      const [shop] = BOARDS;
      const back = fromFile(toFile(shop));
      expect(typeof back === 'string' ? back : changesBetween(shop, back)).toEqual([]);
      expect(typeof fromFile('{')).toBe('string');
      expect(typeof fromFile('{"title": 5}')).toBe('string');
    });

    it('fill in their variables, and check a new one', () => {
      expect(titled('Requests of $service', { service: ['web', 'mail'] })).toBe('Requests of web, mail');
      expect(titled('$service', { service: ['a', 'b', 'c', 'd'] })).toBe('4 of them');
      const own = { ...BOARDS.flatMap(({ variables }) => variables)[0], name: 'my name' };
      expect(troubleOf(own, [])).toContain('letters');
      expect(troubleOf({ ...own, name: 'event' }, [{ ...own, name: 'event' }])).toContain('already');
    });
  });

  describe('watching', () => {
    const minutes = (...values: (number | null)[]) => stretchesOf(values.map((_, one) => one * MINUTE), values, { condition: 'above', limit: 5, upper: 0, hold: 2 }, values.length * MINUTE);

    it('waits as long as the rule says, and starts again when it was fine in between', () => {
      expect(minutes(1, 9, 9, 9, 1).map(({ state }) => state)).toEqual(['fine', 'waiting', 'firing', 'fine']);
      expect(timesOff(minutes(9, 9, 1, 9, 9, 1))).toBe(0);
      expect(minutes(1, null)[1].state).toBe('empty');
    });

    it('goes off for each line apart', () => {
      const rule = RULES.find(({ id }) => id === 'connections')!;
      const { alerts } = watch(rule, ask(rule.query), SPAN);
      expect(alerts.map(({ name, stretches }) => [name, timesOff(stretches)])).toEqual([['db-1', 1], ['db-2', 0]]);
    });

    it('takes the first route that fits, and goes on only when told so', () => {
      const to = (labels: Record<string, string>) => routesFor(labels, ROUTES).map(({ contact }) => contact);
      expect(to({ severity: 'critical', team: 'payments' })).toEqual(['status', 'payments']);
      expect(to({ severity: 'warning', team: 'shop' })).toEqual(['shop']);
    });
  });

  it('makes requests that belong together, and finds the ones that failed', () => {
    const [failed] = tracesOf({ service: 'payments', slower: 0, failed: true }, BROKEN.from, BROKEN.back, 5);
    const again = traceOf(failed.id)!;
    expect(again).toEqual(failed);
    const ids = new Set(again.spans.map(({ id }) => id));
    expect(again.spans.filter(({ parentId }) => parentId).every(({ parentId }) => ids.has(parentId!))).toBe(true);
  });

  it('tests a data source by its address', () => {
    const own = { kind: 'metrics' as const, timeout: 5 };
    expect(probe({ ...own, address: 'https://metrics.rowseven.example' }).good).toBe(true);
    expect(probe({ ...own, address: 'https://logs.rowseven.example' }).text).toContain('log lines');
    expect(probe({ ...own, address: 'metrics' }).good).toBe(false);
    expect(probe({ ...own, address: 'https://nobody.example' }).text).toContain('5 s');
  });

  describe('the page', () => {
    it('opens on a dashboard that is full of numbers', async () => {
      const { host, text } = await open();
      expect(text('h1')).toBe('The shop now');
      expect(host.querySelectorAll('ox-monitoring-chart').length).toBeGreaterThan(1);
      expect(text()).not.toContain('No numbers');
      const ids = [...host.querySelectorAll('[id]')].map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('shows a panel on its own, as large as the page', async () => {
      const { host, desk, stable, boards } = await open();
      const board = boards.all().find(({ title }) => title === 'The shop now')!;
      const panel = board.sections.flatMap(({ panels }) => panels).find(({ title }) => title === 'Tickets a minute')!;
      desk.place.set({ page: 'boards', board: board.id, panel: panel.id, view: 'full' });
      await stable();
      expect(host.querySelectorAll('ox-monitoring-panel')).toHaveLength(1);
      expect(host.querySelector('ox-monitoring-chart')!.clientHeight).toBeGreaterThan(100);
    });

    it('changes every panel with a variable', async () => {
      const { boards, current, desk, stable } = await open();
      desk.open(boards.all().find(({ variables }) => variables.some(({ name }) => name === 'service'))!.id);
      await stable();
      current.pick('service', ['search']);
      await stable();
      expect(current.values()['service']).toEqual(['search']);
      expect(document.querySelector('main')!.textContent).toContain('search');
    });

    it('zooms in, and goes back', async () => {
      const { clock, press, stable } = await open();
      const before = clock.range();
      clock.zoom(OPENED - 2 * HOUR, OPENED - HOUR);
      await stable();
      expect(clock.span().to - clock.span().from).toBe(HOUR);
      await press('Back to the time before');
      expect(clock.range()).toEqual(before);
    });

    it('saves with a note as a new version, and goes back to an older one', async () => {
      const { boards, current, reply, key, type } = await open();
      current.editing.set(true);
      current.change({ title: 'The shop today' });
      await key('s', { ctrlKey: true });
      await type('[role=dialog] textarea, [role=dialog] input[type=text], [role=dialog] input:not([type])', 'A better name');
      await reply('Save');
      expect(boards.get('shop')!.title).toBe('The shop today');
      const [now, before] = boards.versions()['shop'];
      expect([now.note, now.by]).toEqual(['A better name', 'ilse']);
      boards.restore('shop', before.id);
      expect(boards.get('shop')!.title).toBe('The shop now');
    });

    it('does not lose what is not saved: it asks first, and a discard can be undone', async () => {
      const { current, desk, go, undo } = await open();
      current.editing.set(true);
      current.change({ title: 'Other' });
      await go('alerts');
      expect(desk.place().page).toBe('boards');
      expect(desk.leaving()?.page).toBe('alerts');
      desk.leaving.set(null);
      current.discard();
      expect(current.dirty()).toBe(false);
      await undo();
      expect(current.board()!.title).toBe('Other');
    });

    it('moves a panel to another row, and adds and removes one', async () => {
      const { current, undo } = await open();
      current.editing.set(true);
      const [first, second] = current.board()!.sections;
      current.toRow(first.panels[0].id, second.id);
      expect(current.rowOf(first.panels[0].id)!.id).toBe(second.id);
      expect(bottomOf(current.rowOf(first.panels[0].id)!.panels)).toBeGreaterThan(bottomOf(second.panels));
      const many = panelsOf(current.board()!).length;
      const id = current.addPanel('gauge');
      current.removePanel(id);
      expect(panelsOf(current.board()!)).toHaveLength(many);
      await undo();
      expect(current.panel(id)?.kind).toBe('gauge');
    });

    it('finds a dashboard by the name of a panel in it', async () => {
      const { desk, stable, text, type } = await open();
      desk.place.set({ page: 'boards' });
      await stable();
      expect(text()).toContain('Machines');
      await type('ox-monitoring-boards input', 'Mails that still');
      expect(text()).toContain('Sale of Night Ferries');
      expect(text()).not.toContain('One service');
    });

    it('deletes a dashboard, and brings it back with its versions', async () => {
      const { boards, undo } = await open();
      const versions = boards.versions()['shop'].length;
      boards.remove(['shop']);
      expect(boards.get('shop')).toBeUndefined();
      await undo();
      expect([boards.get('shop')?.title, boards.versions()['shop'].length]).toEqual(['The shop now', versions]);
    });
  });

  describe('alerts', () => {
    it('show what goes off now, and who knows', async () => {
      const { alerts, go, text } = await open();
      await go('alerts');
      expect(alerts.loud().map(({ rule }) => rule.id)).toContain('disk');
      expect(text()).toContain('Platform on duty knows');
    });

    it('are quiet with a silence, until it ends', async () => {
      const { alerts, stable, undo } = await open();
      const quiet = () => !alerts.loud().some(({ rule }) => rule.id === 'disk');
      alerts.saveSilence({ matchers: [{ label: 'machine', op: '=', value: 'db-2' }], why: 'New disk', from: new Date(Date.now() - MINUTE).toISOString(), to: new Date(Date.now() + HOUR).toISOString() });
      await stable();
      expect(quiet()).toBe(true);
      await undo();
      expect(quiet()).toBe(false);
    });

    it('keep the last route last', async () => {
      const { alerts } = await open();
      alerts.saveRoute({ id: 'new', matchers: [{ label: 'team', op: '=', value: 'shop' }], contact: 'status', goesOn: false, again: 60 });
      expect(alerts.routes().at(-1)!.id).toBe('r-rest');
      alerts.orderRoutes(['new', 'r-status', 'r-payments', 'r-platform']);
      expect(alerts.routes().map(({ id }) => id)).toEqual(['new', 'r-status', 'r-payments', 'r-platform', 'r-rest']);
    });

    it('come from a rule that you make in its dialog', async () => {
      const { alerts, go, press, reply, type, undo } = await open();
      await go('alerts');
      await press('New rule');
      expect([...document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')].find((one) => one.textContent!.trim() === 'Save')!.disabled).toBe(true);
      await type('#monitoring-rule-name', 'Too many errors');
      await reply('Save');
      const made = alerts.rules().find(({ name }) => name === 'Too many errors') as Rule;
      expect(made.labels).toEqual({ team: 'platform' });
      expect(alerts.of(made.id).length).toBeGreaterThan(0);
      await undo();
      expect(alerts.rules()).not.toContain(made);
    });
  });

  describe('exploring', () => {
    it('puts two sides next to each other, with a time together or apart', async () => {
      const { clock, explorer, go, host, stable } = await open();
      await go('explore');
      explorer.split('logs');
      await stable();
      expect(host.querySelectorAll('ox-monitoring-pane')).toHaveLength(2);
      const [left, right] = explorer.panes();
      explorer.sync(false);
      explorer.zoom(right.id, OPENED - HOUR, OPENED);
      expect(explorer.spanOf(explorer.panes()[1]).from).toBe(OPENED - HOUR);
      expect(explorer.spanOf(explorer.panes().find(({ id }) => id === left.id)!).from).not.toBe(OPENED - HOUR);
      explorer.sync(true);
      expect(explorer.panes().every((own) => explorer.spanOf(own).from === clock.span().from)).toBe(true);
    });
  });

  describe('who may only look', () => {
    it('sees the dashboards and alerts, and nothing to change them with', async () => {
      const { go, key, current, names, desk } = await open('mila');
      expect(names()).toContain('Share');
      expect(names()).not.toContain('Change');
      expect(names()).not.toContain('Explore');
      await key('c');
      expect(current.editing()).toBe(false);
      await go('alerts');
      expect(names().filter((name) => /^(New|Silence|Pause|Delete|Change)/.test(name))).toEqual([]);
      desk.show('sources');
      expect(desk.place().page).not.toBe('sources');
    });

    it('is another person than an editor, who does not manage the data sources', async () => {
      const { names } = await open('tomas');
      expect(names()).toContain('Change');
      expect(names()).not.toContain('Data sources');
    });
  });

  it('says so in the panels when a data source stops, and works again after an undo', async () => {
    const { sources, stable, text, undo } = await open();
    sources.remove('metrics');
    await stable();
    expect(text()).toContain('Its data source is gone');
    await undo();
    expect(text()).not.toContain('Its data source is gone');
  });
});
