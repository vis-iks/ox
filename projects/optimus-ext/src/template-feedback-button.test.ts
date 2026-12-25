import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OxKanban } from 'optimus-ext/kanban';
import { FeedbackPage } from '../templates/feedback-button';
import { codeFor } from '../templates/feedback-button/code';
import { Desk } from '../templates/feedback-button/desk';
import { likeness, mostLike } from '../templates/feedback-button/likeness';
import type { StateId } from '../templates/feedback-button/model';
import { Reports } from '../templates/feedback-button/reports';
import { finished, pageAsSvg, pictureOfPage } from '../templates/feedback-button/widget/capture';
import { Draft } from '../templates/feedback-button/widget/draft';
import { Drawing } from '../templates/feedback-button/widget/drawing';
import { browserOf } from '../templates/feedback-button/widget/facts';
import { FeedbackWidget } from '../templates/feedback-button/widget/feedback-widget';
import { boundsOf, boxOf, inside, moved, numberOf, resized } from '../templates/feedback-button/widget/marks';
import { type Mark, type Picture, SETUP } from '../templates/feedback-button/widget/model';
import { nameOf, partAt, pathOf } from '../templates/feedback-button/widget/parts-of-page';
import { KINDS, asked, inWords, kept, missing, titleOf } from '../templates/feedback-button/widget/questions';
import { openPage } from '../testing/page';

const white = (width: number, height: number): string => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  return canvas.toDataURL();
};
const pictureWith = (marks: readonly Mark[], own: Partial<Picture> = {}): Picture => ({ id: 'p', name: 'Picture 1', src: white(200, 100), width: 200, height: 100, marks, ...own });
/** The colour of a picture at a place. */
async function colourAt({ src, width, height }: Picture, x: number, y: number): Promise<readonly number[]> {
  const image = Object.assign(new Image(), { src });
  await image.decode();
  const context = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d')!;
  context.drawImage(image, 0, 0);
  return [...context.getImageData(x, y, 1, 1).data.slice(0, 3)];
}

async function open() {
  const own = await openPage(FeedbackPage);
  const { injector } = own.fixture.debugElement;
  const [desk, reports] = [injector.get(Desk), injector.get(Reports)];
  const widget = own.fixture.debugElement.query(By.directive(FeedbackWidget));
  const draft = widget.injector.get(Draft);
  const button = widget.componentInstance as FeedbackWidget;
  const stable = () => own.fixture.whenStable();
  const until = (check: () => unknown) => vi.waitFor(async () => { await stable(); expect(check()).toBeTruthy(); }, { timeout: 5000 });
  const panel = () => own.host.querySelector<HTMLElement>('.panel');
  const inPanel = async (words: string) => { [...panel()!.querySelectorAll<HTMLElement>('button, label')].find((one) => (one.getAttribute('aria-label') ?? one.textContent ?? '').trim().startsWith(words))!.click(); await stable(); };
  const write = async (id: string, text: string) => {
    const field = own.host.querySelector<HTMLInputElement>(`#feedback-${id}`)!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await stable();
  };
  const key = async (name: string, more: KeyboardEventInit = {}) => { (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await stable(); };
  /** Everything a problem needs, up to the last look. */
  const problem = async () => {
    button.start('problem', { happened: 'The clock stands still. Since this morning.', bad: 'small' });
    await stable();
    await inPanel('Next');
  };
  const send = async () => { await inPanel('Send'); await until(() => !draft.sending()); };
  return { ...own, desk, reports, draft, button, stable, until, panel, inPanel, write, key, problem, send };
}

describe('feedback button template', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

  describe('the questions', () => {
    it('asks for a phone number only of somebody who is stuck', () => {
      const ids = (bad: string) => asked(KINDS.problem, { bad }).map(({ id }) => id);
      expect(ids('stuck')).toContain('phone');
      expect(ids('small')).not.toContain('phone');
    });
    it('leaves out what was typed for a question that is gone', () => {
      expect(kept(KINDS.problem, { happened: 'It stops', bad: 'small', phone: '+31 6 555 0100', expected: ' ' })).toEqual({ happened: 'It stops', bad: 'small' });
    });
    it('knows what is missing, and that spaces are no answer', () => {
      expect(missing(KINDS.problem, { happened: '  ' }).map(({ id }) => id)).toEqual(['happened', 'bad']);
      expect(missing(KINDS.praise, { like: 'The calendar' })).toEqual([]);
    });
    it('names a report after its first sentence', () => {
      expect(titleOf(KINDS.problem, { happened: 'The export stops. I tried it twice.' })).toBe('The export stops');
      const long = titleOf(KINDS.idea, { want: 'word '.repeat(40) });
      expect(long.length).toBeLessThanOrEqual(80);
      expect(long.endsWith('word…')).toBe(true);
    });
    it('puts answers in words', () => {
      const question = (id: string) => KINDS.problem.questions.find((own) => own.id === id)!;
      expect(inWords(question('bad'), { bad: 'around' })).toBe('There is a way around');
      expect(inWords(question('steps'), { steps: ['Open', ' ', 'Press'] })).toBe('1. Open\n2. Press');
    });
  });

  describe('marks', () => {
    const box: Mark = { id: 'a', tone: 'red', type: 'box', x: 10, y: 10, width: 40, height: 20 };
    it('makes a box of two corners in any order, and keeps it in the picture', () => {
      expect(boxOf({ x: 50, y: 5 }, { x: 10, y: 25 })).toEqual({ x: 10, y: 5, width: 40, height: 20 });
      expect(inside({ x: -10, y: 80, width: 50, height: 50 }, 200, 100)).toEqual({ x: 0, y: 80, width: 40, height: 20 });
    });
    it('moves a mark and changes its size from any corner, also past the other side', () => {
      expect(moved(box, { x: 5, y: -5 })).toMatchObject({ x: 15, y: 5, width: 40 });
      expect(resized(box, 2, { x: 0, y: 0 })).toMatchObject({ x: 0, y: 0, width: 10, height: 10 });
      expect(boundsOf({ id: 'b', tone: 'red', type: 'pen', points: [{ x: 4, y: 9 }, { x: 1, y: 2 }] }, 2)).toEqual({ x: 1, y: 2, width: 3, height: 7 });
    });
    it('counts the numbers anew when one is gone', () => {
      const number = (id: string): Mark => ({ id, tone: 'red', type: 'number', at: { x: 0, y: 0 } });
      expect(numberOf([number('1'), box, number('2'), number('3')], '3')).toBe(3);
      expect(numberOf([box, number('2'), number('3')], '3')).toBe(2);
    });
    it('goes back and forth, and does not count what is too small', () => {
      const drawing = new Drawing();
      drawing.begin(pictureWith([]));
      drawing.place('box');
      drawing.place('arrow');
      expect(drawing.marks()).toHaveLength(2);
      drawing.undo();
      expect(drawing.marks()).toHaveLength(1);
      drawing.redo();
      expect(drawing.marks()).toHaveLength(2);
      drawing.making.set(drawing.start('box', { x: 5, y: 5 }));
      drawing.finish();
      expect(drawing.marks()).toHaveLength(2);
    });
    it('gives a chosen mark another colour, and never one that hides', () => {
      const drawing = new Drawing();
      drawing.begin(pictureWith([]));
      drawing.place('box');
      drawing.paint('blue');
      expect(drawing.mark()?.tone).toBe('blue');
      drawing.place('hide');
      drawing.paint('green');
      expect(drawing.mark()?.tone).toBe('blue');
    });
  });

  describe('a picture of the page', () => {
    it('takes out what is hidden for good, cuts, and moves the other marks along', async () => {
      const result = await finished(pictureWith([{ id: 'h', tone: 'red', type: 'hide', x: 60, y: 20, width: 40, height: 40 }, { id: 'n', tone: 'red', type: 'number', at: { x: 120, y: 50 } }], { cut: { x: 50, y: 10, width: 100, height: 80 } }));
      expect([result.width, result.height]).toEqual([100, 80]);
      expect(result.marks).toEqual([{ id: 'n', tone: 'red', type: 'number', at: { x: 70, y: 40 } }]);
      expect(result.cut).toBeUndefined();
      expect(Math.max(...(await colourAt(result, 25, 25)))).toBeLessThan(90);
      expect(Math.min(...(await colourAt(result, 80, 70)))).toBeGreaterThan(240);
    });
    it('has what is typed, and neither the button nor what is private', async () => {
      const { host, stable } = await open();
      const field = host.querySelector<HTMLInputElement>('ox-feedback-bookings input')!;
      field.value = 'Fuut';
      field.dispatchEvent(new Event('input'));
      await stable();
      const svg = await pageAsSvg();
      expect(svg).toContain('value="Fuut"');
      expect(svg).not.toContain('Family Roos');
      expect(svg).not.toContain('<ox-feedback-widget');
    });
    it('draws it', async () => {
      await open();
      const picture = await pictureOfPage('Picture 1');
      expect(picture.src).toMatch(/^data:image\/(webp|png)/);
      expect(picture.width).toBeGreaterThanOrEqual(window.innerWidth);
    });
  });

  describe('pointing', () => {
    it('names a part as somebody would, and finds the button around its icon', async () => {
      const { host } = await open();
      const button = [...host.querySelectorAll('button')].find(({ textContent }) => textContent?.trim() === 'Export')!;
      expect(nameOf(button)).toBe('Button “Export”');
      const { left, top, width, height } = button.getBoundingClientRect();
      expect(partAt(left + width / 2, top + height / 2)).toBe(button);
      expect(document.body.querySelector(pathOf(button))).not.toBeNull();
    });
    it('takes a part with the keyboard and comes back to the form', async () => {
      const { button, draft, stable, inPanel, key, panel } = await open();
      button.start('problem');
      await stable();
      await inPanel('Point at it');
      expect(panel()).toBeNull();
      await key('Tab');
      await key('Enter');
      expect(draft.part()).not.toBeNull();
      expect(panel()?.textContent).toContain(draft.part()!.name);
    });
  });

  describe('the form', () => {
    it('opens and closes with the shortcut', async () => {
      const { panel, key } = await open();
      await key('F', { ctrlKey: true, shiftKey: true });
      expect(panel()?.textContent).toContain('What is on your mind?');
      await key('Escape');
      expect(panel()).toBeNull();
    });
    it('says what is missing and does not go on', async () => {
      const { button, stable, inPanel, panel, draft } = await open();
      button.start('problem');
      await stable();
      expect(panel()?.textContent).not.toContain('Fill this in');
      await inPanel('Next');
      expect(panel()?.textContent).toContain('Fill this in');
      expect(panel()?.textContent).toContain('Choose one');
      expect(draft.view()).toBe('form');
    });
    it('keeps the draft when the page is loaded again', async () => {
      const first = await open();
      first.button.start('idea');
      await first.stable();
      await first.write('want', 'A list of the lost umbrellas');
      first.draft.pictures.set([pictureWith([])]);
      await first.stable();
      first.fixture.destroy();
      TestBed.resetTestingModule();
      const { draft, button, stable, panel } = await open();
      expect(draft.kindId()).toBe('idea');
      expect(draft.pictures()).toHaveLength(1);
      button.start();
      await stable();
      expect(panel()?.querySelector('textarea')?.value).toBe('A list of the lost umbrellas');
    });
    it('sends it with what comes along, but for what was left out', async () => {
      const { problem, send, reports, inPanel, draft, panel } = await open();
      await problem();
      await inPanel('Browser');
      await send();
      expect(draft.view()).toBe('done');
      const sent = reports.all().at(-1)!;
      expect(panel()?.textContent).toContain(`number ${sent.number}`);
      expect(sent).toMatchObject({ title: 'The clock stands still', kind: 'problem', by: 'noor', state: 'new', unread: true });
      expect(sent.facts.map(({ id }) => id)).toContain('page');
      expect(sent.facts.map(({ id }) => id)).not.toContain('browser');
      expect(draft.begun()).toBe(false);
      expect(localStorage.getItem('feedback-draft')).toBeNull();
    });
    it('keeps everything when it does not arrive, and sends it the second time', async () => {
      const { problem, send, desk, draft, panel, inPanel, until, reports } = await open();
      const before = reports.all().length;
      desk.failing.set(true);
      await problem();
      await send();
      expect(panel()?.textContent).toContain('The server does not answer. Everything is still here.');
      expect(draft.title()).toBe('The clock stands still');
      desk.failing.set(false);
      await inPanel('Try again');
      await until(() => draft.view() === 'done');
      expect(reports.all()).toHaveLength(before + 1);
    });
    it('offers ideas of others to vote for, and takes a vote back', async () => {
      const { button, stable, write, reports, inPanel, panel } = await open();
      button.start('idea');
      await stable();
      await write('want', 'I want to see the weather');
      expect(panel()?.textContent).toContain('See the weather next to the bookings');
      const idea = reports.all().find(({ title }) => title.startsWith('See the weather'))!;
      await inPanel('Vote for See the weather');
      expect(reports.one(idea.id)!.votes).toContain('noor');
      await inPanel('Take back your vote');
      expect(reports.one(idea.id)!.votes).not.toContain('noor');
    });
    it('answers a question from the help, and then nothing is sent', async () => {
      const { button, stable, write, inPanel, panel, reports, draft } = await open();
      const before = reports.all().length;
      button.start('question');
      await stable();
      await write('ask', 'How do I give a deposit back');
      await inPanel('Give a deposit back');
      await inPanel('Yes, thank you');
      expect(panel()).toBeNull();
      expect(draft.begun()).toBe(false);
      expect(reports.all()).toHaveLength(before);
    });
    it('begins with what happened after an export that failed', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const { press, until, host, draft } = await open();
      await press('Export');
      await until(() => host.querySelector('[role=alert]')?.textContent?.includes('The export did not work'));
      await press('Tell us');
      expect(draft.answers()).toMatchObject({ happened: 'I pressed Export and it did not work' });
    });
  });

  describe('the team', () => {
    it('answers, and the visitor hears of it', async () => {
      const { reports, button, stable, panel, problem, send } = await open();
      await problem();
      await send();
      const { id } = reports.all().at(-1)!;
      reports.say(id, 'Is it the clock at the top?', false);
      reports.say(id, 'Looks like the old bug', true);
      expect(reports.one(id)).toMatchObject({ state: 'looking', who: 'jip', news: true });
      button.follow(id);
      await stable();
      expect(panel()?.textContent).toContain('Is it the clock at the top?');
      expect(panel()?.textContent).not.toContain('Looks like the old bug');
      expect(reports.one(id)?.news).toBe(false);
    });
    it('puts doubles together: the votes count once, and both hear the state', () => {
      const { reports } = setup();
      const [one, two] = ['I press Export', 'The export of the bookings'].map((title) => reports.all().find((own) => own.title.startsWith(title))!);
      expect(reports.alike(one).map(({ id }) => id)).toContain(two.id);
      reports.merge(two.id, one.id);
      expect(reports.shown().map(({ id }) => id)).not.toContain(two.id);
      expect(reports.wanted(one)).toEqual(['karel', 'lotte', 'ines']);
      reports.move(one.id, 'done');
      expect(reports.one(two.id)).toMatchObject({ state: 'done', news: true });
      reports.split(two.id);
      expect(reports.shown().map(({ id }) => id)).toContain(two.id);
    });
    it('takes a change of state back with Undo', async () => {
      const { reports, desk, stable, press } = await open();
      const one = reports.all().find(({ state }) => state === 'planned')!;
      reports.move(one.id, 'no');
      await stable();
      expect(desk.message()?.action?.label).toBe('Undo');
      await press('Undo');
      expect(reports.one(one.id)?.state).toBe('planned');
    });
    it('moves a report on the board', async () => {
      const { reports, desk, stable, fixture } = await open();
      reports.view.set('board');
      desk.show('reports');
      await stable();
      const one = reports.shown().find(({ state }) => state === 'new')!;
      fixture.debugElement.query(By.directive(OxKanban)).triggerEventHandler('onMove', { cardId: one.id, fromColumn: 'new', toColumn: 'busy' satisfies StateId, fromIndex: 0, toIndex: 0 });
      expect(reports.one(one.id)?.state).toBe('busy');
    });
    it('finds a report by a word, a name or its number, also when it is done', () => {
      const { reports } = setup();
      expect(reports.listed().some(({ state }) => state === 'done')).toBe(false);
      for (const words of ['midnight', 'oskar midnight', String(reports.all().find(({ title }) => title.includes('midnight'))!.number)]) {
        reports.words.set(words);
        expect(reports.listed().map(({ title }) => title), words).toEqual(['The price is wrong when a booking goes past midnight']);
      }
    });
  });

  describe('setting it up', () => {
    it('writes only what differs', () => {
      expect(codeFor(SETUP, SETUP)).not.toContain('SETUP');
      const code = codeFor({ ...SETUP, label: `What's up?`, kinds: ['idea'] }, SETUP);
      expect(code).toContain(`label: 'What\\'s up?',`);
      expect(code).toContain(`kinds: ['idea'],`);
      expect(code).not.toContain('colour:');
    });
    it('shows the change on the button at once', async () => {
      const { desk, stable, host } = await open();
      desk.setup.update((own) => ({ ...own, label: 'Help us', kinds: ['idea', 'question'] }));
      await stable();
      expect(host.querySelector('ox-feedback-widget .button')?.textContent).toContain('Help us');
      desk.setup.update((own) => ({ ...own, place: 'none' }));
      await stable();
      expect(host.querySelector('ox-feedback-widget .button')).toBeNull();
    });
  });

  it('finds texts about the same thing', () => {
    expect(likeness('Show the weather', 'See the weather beside bookings')).toBeGreaterThan(0.4);
    expect(likeness('Print a list', 'A dark page')).toBe(0);
    expect(mostLike('close for a day', ['Move a booking', 'Closed days'], (own) => own)).toEqual(['Closed days']);
  });
  it('reads which browser it is', () => {
    expect(browserOf('Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0')).toBe('Firefox 145 on Linux');
    expect(browserOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0')).toBe('Edge 143 on Windows');
    expect(browserOf('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1')).toBe('Safari 26 on iOS');
  });
});

/** The stores without a page around them. */
function setup() {
  TestBed.configureTestingModule({ providers: [Desk, Reports] });
  return { reports: TestBed.inject(Reports), desk: TestBed.inject(Desk) };
}
