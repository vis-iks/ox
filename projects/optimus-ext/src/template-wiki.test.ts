import { By } from '@angular/platform-browser';
import { OxCommandPalette } from 'optimus-ext/command-palette';
import { WikiPage } from '../templates/wiki';
import { changesIn, compare } from '../templates/wiki/compare';
import { DOCS } from '../templates/wiki/data';
import { Desk } from '../templates/wiki/desk';
import { contentOf, markdownOf, webPage } from '../templates/wiki/export';
import { asked, find } from '../templates/wiki/finding';
import { fresh, linksOf, mark, marksOf, outline, todosOf, unmark } from '../templates/wiki/html';
import type { Route } from '../templates/wiki/model';
import { PageMenu } from '../templates/wiki/page-menu';
import { Pages } from '../templates/wiki/pages';
import { Shelf } from '../templates/wiki/shelf';
import { Talk } from '../templates/wiki/talk';
import { dayFromNow } from '../templates/wiki/words';
import { Writing } from '../templates/wiki/writing';
import { openPage } from '../testing/page';

type Viewer = 'idris' | 'femke' | 'sara' | 'kofi' | 'marit';

async function open(viewer: Viewer = 'idris', page?: string) {
  const own = await openPage(WikiPage);
  const { injector } = own.fixture.debugElement;
  const stores = { desk: injector.get(Desk), pages: injector.get(Pages), shelf: injector.get(Shelf), talk: injector.get(Talk), writing: injector.get(Writing), menu: injector.get(PageMenu) };
  const { desk, pages } = stores;
  const stable = () => own.fixture.whenStable();
  const show = async (route: Route) => { desk.show(route); await stable(); };
  const read = async (id: string, more = {}) => { desk.page(id, more); await stable(); };
  const become = async (id: Viewer) => { desk.become(id); await stable(); };
  const undo = async () => { await stable(); expect(desk.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  const key = async (name: string) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await stable(); };
  const answer = async (name: string) => { [...document.querySelectorAll<HTMLElement>('[role=dialog] button')].find((button) => button.textContent!.trim() === name)!.click(); await stable(); };
  const text = (selector: string) => own.host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const texts = (selector: string) => [...own.host.querySelectorAll(selector)].map((one) => one.textContent!.replace(/\s+/g, ' ').trim());
  const type = async (selector: string, words: string) => { const field = document.querySelector<HTMLInputElement>(selector)!; field.value = words; field.dispatchEvent(new Event('input')); await stable(); };
  const doc = (id: string) => pages.doc(id)!;
  become(viewer);
  if (page) desk.page(page);
  await stable();
  return { ...own, ...stores, stable, show, read, become, undo, key, answer, text, texts, type, doc };
}

describe('wiki template', () => {
  afterEach(() => vi.restoreAllMocks());

  describe('the text of a page', () => {
    const html = '<h2>Rise</h2><p>Let it rise for <strong>two hours</strong>, see <a class="to-page" href="#/page/rye">Old name</a>.</p><h2>Rise</h2>';

    it('gives headings with the same words an anchor of their own', () => {
      expect(outline(html).map(({ id }) => id)).toEqual(['rise', 'rise-2']);
    });

    it('marks the words of a remark, also across bold text and links, and takes the mark out again', () => {
      const from = 'RiseLet it rise for '.length;
      const marked = mark(html, 'x', from, from + 'two hours, see Old'.length);
      expect(marksOf(marked)).toEqual(['x']);
      const body = new DOMParser().parseFromString(marked, 'text/html').body;
      expect([...body.querySelectorAll('.r-x')].map((own) => own.textContent).join('')).toBe('two hours, see Old name');
      expect(unmark(marked, ['x'])).toBe(html);
    });

    it('shows the title a linked page has now, and hides one you may not see', () => {
      expect(fresh(html, () => 'Rye with seeds')).toContain('>Rye with seeds</a>');
      expect(fresh(html, () => null)).toContain('A page you cannot open');
      expect(linksOf(html)).toEqual(['rye']);
    });

    it('reads who a task is for and when', () => {
      const [first] = todosOf(DOCS.find(({ id }) => id === 'rye')!.html);
      expect(first).toMatchObject({ at: 0, text: 'Try it with 10% malt', done: false, who: 'idris', due: dayFromNow(6) });
    });

    it('shows what changed word by word, with numbers whole', () => {
      const both = compare('<p>Bake at 3.6 bar for an hour.</p>', '<p>Bake at 3.8 bar for an hour.</p>');
      expect(both).toMatch(/<del[^>]*>3\.6<\/del>/);
      expect(both).toMatch(/<ins[^>]*>3\.8<\/ins>/);
      expect(changesIn(both)).toBeGreaterThan(0);
      expect(changesIn(compare(html, html))).toBe(0);
    });

    it('goes to Markdown and back with its tasks, panels and tables', () => {
      const rye = DOCS.find(({ id }) => id === 'rye')!;
      const markdown = markdownOf(rye);
      expect(markdown).toContain('## For ten loaves');
      expect(markdown).toContain('| Rye flour, whole');
      expect(markdown).toContain('- [ ] Try it with 10% malt');
      expect(JSON.stringify(contentOf(markdown))).toContain('"taskItem"');
    });
  });

  it('gives a page on its own with nothing folded, and a title is only text', () => {
    const own = webPage({ title: 'A <b> page', html: '<details class="fold"><summary>More</summary></details>' });
    expect(own).toContain('<h1>A &lt;b> page</h1>');
    expect(own).toContain('<details open class="fold">');
  });

  describe('search', () => {
    it('reads phrases and labels', () => {
      expect(asked('rye "four hours" label:recipe')).toEqual({ words: ['rye', 'four hours'], label: 'recipe' });
      expect(asked('')).toEqual({ words: [], label: null });
    });

    it('puts a page with the word in its title first, and shows the words where they stand', async () => {
      const { desk, stable, texts, host } = await open();
      desk.go({ route: 'search', words: 'oven' });
      await stable();
      expect(texts('article h2 a')[0]).toBe('The ovens');
      expect(host.querySelector('article mark')?.textContent?.toLowerCase()).toBe('oven');
    });

    it('finds nothing in pages you may not read', async () => {
      const { pages, become } = await open('sara');
      expect(find(pages.live(), asked('')).some(({ doc }) => doc.space === 'board')).toBe(false);
      await become('femke');
      expect(find(pages.live(), asked('')).some(({ doc }) => doc.space === 'board')).toBe(true);
    });

    it('offers to write what is missing', async () => {
      const { show, type, press, desk } = await open();
      await show('search');
      await type('ox-wiki-search input[type=search]', 'gluten free');
      await press('Write a page about gluten free');
      expect(desk.making()).toEqual({ title: 'gluten free' });
    });
  });

  describe('who may do what', () => {
    it('lets a reader read, not edit, and hides closed spaces', async () => {
      const { pages, doc, host, texts, show } = await open('sara', 'rye');
      expect(pages.may(doc('rye'))).toBe(true);
      expect(pages.may(doc('rye'), 'write')).toBe(false);
      expect(host.querySelector('ox-wiki-page-actions [aria-label=Edit]')).toBeNull();
      await show('home');
      expect(texts('a.space .strong')).not.toContain('Direction');
    });

    it('closes what is under a closed page, too', async () => {
      const { pages, doc } = await open('kofi');
      pages.change('sourdough', { only: { read: ['idris'], write: null } });
      expect(pages.may(doc('starter'))).toBe(false);
      expect(pages.live().some(({ id }) => id === 'rye')).toBe(false);
    });

    it('says so when you come to a page that is not for you', async () => {
      const { read, host, texts } = await open('sara');
      await read('plan-2027');
      expect(host.textContent).not.toContain('2027');
      expect(texts('h1')).not.toContain('Plan for 2027');
    });

    it('closes a page for all but some, and keeps yourself on the list', async () => {
      const { desk, doc, stable, fixture } = await open('idris', 'rye');
      desk.sharing.set('rye');
      await stable();
      const select = fixture.debugElement.query(By.css('ox-wiki-share p-select'));
      select.triggerEventHandler('ngModelChange', 'read');
      await stable();
      expect(doc('rye').only.read).toEqual(['idris']);
    });
  });

  describe('writing', () => {
    it('begins a page from a template and publishes it', async () => {
      const { desk, pages, key, answer, type, stable, fixture, doc, text } = await open();
      await key('n');
      await type('#new-title', 'Spelt loaf');
      [...document.querySelectorAll<HTMLElement>('[role=dialog] .forms button')].find((own) => own.textContent!.includes('Recipe'))!.click();
      await answer('Begin to write');
      expect(desk.place()).toMatchObject({ page: 'spelt-loaf', mode: 'write' });
      expect(doc('spelt-loaf')).toMatchObject({ state: 'new', space: 'bakery', under: 'bakery-home' });
      await vi.waitFor(async () => { await fixture.whenStable(); expect(document.querySelector('ox-wiki-write [contenteditable=true]')).not.toBeNull(); });
      [...document.querySelectorAll<HTMLElement>('ox-wiki-write header button')].find((own) => own.textContent!.includes('Publish'))!.click();
      await stable();
      await answer('Publish');
      expect(doc('spelt-loaf').state).toBe('live');
      expect(pages.versionsOf('spelt-loaf')).toHaveLength(1);
      expect(text('ox-wiki-page-view h1')).toContain('Spelt loaf');
    });

    it('keeps changes to yourself until you publish, and then tells who follows', async () => {
      const { doc, writing, desk, become, pages } = await open('idris', 'stollen');
      const were = doc('stollen');
      writing.save(were, { title: were.title, icon: were.icon, cover: were.cover, html: `${were.html}<p>And one for you.</p>` });
      expect(doc('stollen').html).toBe(were.html);
      expect(pages.unfinished().map(({ id }) => id)).toContain('stollen');
      const before = pages.versionsOf('stollen').length;
      writing.publish('stollen', 'One more line', true);
      expect(doc('stollen').html).toContain('And one for you.');
      expect(pages.versionsOf('stollen')).toHaveLength(before + 1);
      await become('femke');
      expect(desk.news()[0]).toMatchObject({ title: 'Idris changed Christmas stollen 2026', body: 'One more line' });
    });

    it('does not keep a draft that is the same as the page', async () => {
      const { doc, writing } = await open();
      const { title, icon, cover, html } = doc('stollen');
      writing.save(doc('stollen'), { title, icon, cover, html });
      expect(doc('stollen').draft).toBeNull();
    });

    it('asks before two people change one page', async () => {
      const { doc, writing, become, read, text, press } = await open('idris');
      const own = doc('croissants');
      writing.save(own, { title: own.title, icon: own.icon, cover: own.cover, html: `${own.html}<p>More.</p>` });
      await become('femke');
      await read('croissants', { mode: 'write' });
      expect(text('ox-wiki-busy h1')).toBe('Idris is changing this page');
      await press('Go on with this draft');
      expect(doc('croissants').draft).toMatchObject({ by: 'femke' });
    });

    it('goes back to an old version as a new one', async () => {
      const { pages, doc, press, undo, read, host, stable } = await open();
      const now = doc('rye').html;
      await read('rye', { mode: 'history' });
      host.querySelector<HTMLElement>('ox-wiki-history li:last-child button')!.click();
      await stable();
      await press('Go back to this version');
      expect(pages.versionsOf('rye')[0]).toMatchObject({ number: 5, note: 'Back to version 1' });
      expect(doc('rye').draft).not.toBeNull();
      await undo();
      expect(doc('rye').html).toBe(now);
      expect(pages.versionsOf('rye')).toHaveLength(4);
    });

    it('makes a template of a page, without its remarks', async () => {
      const { writing, doc } = await open();
      writing.asForm(doc('rye'), 'Dark bread', 'For anything with seeds');
      const made = writing.forms().at(-1)!;
      expect(made).toMatchObject({ name: 'Dark bread', group: 'Our own', by: 'idris' });
      expect(marksOf(made.html)).toEqual([]);
    });
  });

  describe('keeping order', () => {
    it('moves a page with what is under it, and never under itself', async () => {
      const { shelf, doc, undo } = await open('femke');
      expect(shelf.takes(['sourdough'], 'bakery', 'rye')).toBe(false);
      shelf.move(['sourdough'], 'shops', 'shops-home');
      expect(doc('sourdough')).toMatchObject({ space: 'shops', under: 'shops-home' });
      expect(doc('rye')).toMatchObject({ space: 'shops', under: 'sourdough' });
      await undo();
      expect(doc('rye').space).toBe('bakery');
    });

    it('asks before links would go nowhere, and archives instead', async () => {
      const { menu, stable, answer, doc } = await open('idris', 'starter');
      menu.remove(['starter']);
      await stable();
      expect(menu.leaving()?.from.length).toBeGreaterThan(0);
      await answer('Archive');
      expect(doc('starter').state).toBe('archived');
    });

    it('takes what is under a page along to the bin, and brings it back', async () => {
      const { shelf, doc, undo, desk } = await open('idris', 'ovens');
      shelf.remove(['ovens']);
      expect(doc('oven-2').state).toBe('gone');
      expect(desk.place()).toMatchObject({ route: 'space', space: 'bakery' });
      await undo();
      expect(doc('oven-2').state).toBe('live');
      expect(desk.place()).toMatchObject({ route: 'page', page: 'ovens' });
    });

    it('changes several pages of a space at once', async () => {
      const { desk, stable, host, doc } = await open();
      desk.space('bakery');
      await stable();
      for (const name of ['Croissants', 'The ovens']) host.querySelector<HTMLElement>(`[aria-label="Select ${name}"]`)!.click();
      await stable();
      expect(host.querySelector('ox-selection-bar')?.textContent).toContain('2');
      [...host.querySelectorAll<HTMLElement>('ox-selection-bar button')].find((own) => own.textContent!.trim() === 'Archive')!.click();
      await stable();
      expect([doc('croissants').state, doc('ovens').state]).toEqual(['archived', 'archived']);
    });

    it('makes a space with a page to open with', async () => {
      const { shelf, pages, doc } = await open('femke');
      const id = shelf.saveSpace(null, { name: 'Van', icon: '🚐', text: 'Routes', open: 'read' });
      expect(pages.space(id).members).toEqual({ femke: 'manage' });
      expect(doc(pages.space(id).front).title).toBe('Van');
    });
  });

  describe('tasks', () => {
    it('ticks a task in the list and on its page at once', async () => {
      const { show, host, stable, doc, pages } = await open();
      await show('tasks');
      const many = pages.mine().length;
      host.querySelector<HTMLElement>('ox-wiki-tasks ox-wiki-todo input')!.click();
      await stable();
      expect(pages.mine()).toHaveLength(many - 1);
      expect(todosOf(doc('new-breads').html).concat(todosOf(doc('rye').html)).filter(({ who, done }) => who === 'idris' && done).length).toBeGreaterThan(0);
    });

    it('lets a reader tick what is theirs only', async () => {
      const { pages, doc } = await open('sara');
      expect(pages.mayTick(doc('rye'), 'kofi')).toBe(false);
      expect(pages.mayTick(doc('new-breads'), 'sara')).toBe(true);
    });
  });

  describe('talking', () => {
    it('says something about words on the page, tells the owner, and solves it', async () => {
      const { talk, doc, become, desk, undo } = await open('kofi');
      const id = talk.say(doc('new-breads'), '<p>Is this so?</p>', { words: { from: 0, to: 5, text: 'Three' } });
      expect(marksOf(doc('new-breads').html)).toContain(id);
      await become('idris');
      expect(desk.news()[0]).toMatchObject({ title: 'Kofi said something about your page', body: 'Is this so?' });
      const remark = talk.beside(doc('new-breads')).find((own) => own.id === id)!;
      talk.solve(remark);
      expect(talk.beside(doc('new-breads')).some((own) => own.id === id)).toBe(false);
      await undo();
      expect(talk.beside(doc('new-breads')).some((own) => own.id === id)).toBe(true);
    });

    it('opens the comment a notice is about', async () => {
      const { page: wiki, desk, stable, text } = await open();
      (wiki as unknown as { openNotice(id: string): void }).openNotice('n-2');
      await stable();
      expect(desk.side()).toBe('talk');
      expect(text('aside')).toContain('Four hours is not enough');
      expect(desk.unread()).toBe(1);
    });
  });

  it('goes to a page by its name, and lists the ones you had open once', async () => {
    const { key, desk, fixture, stable } = await open();
    desk.searching.set(true);
    await stable();
    const palette = fixture.debugElement.query(By.directive(OxCommandPalette)).componentInstance as OxCommandPalette;
    const ids = palette.groups().flatMap(({ items }) => items.map(({ label }) => label));
    expect(ids.filter((own) => own.includes('Rye with seeds'))).toHaveLength(1);
    palette.onPick.emit({ item: { id: 'page:night', label: '' }, newTab: false, originalEvent: new Event('x') });
    desk.searching.set(false);
    await stable();
    expect(desk.place()).toMatchObject({ route: 'page', page: 'night' });
    await key('g');
    await key('r');
    expect(desk.place().route).toBe('reports');
  });

  it('shows in the reports what grows old, and asks who looks after it', async () => {
    const { show, press, become, desk } = await open();
    await show('reports');
    await press('Ask Kofi');
    await become('kofi');
    expect(desk.news()[0]).toMatchObject({ body: 'Is it still right?', place: { page: 'night' } });
  });

  it('puts a second page beside the one you read, where there is room for it', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((media) => Object.assign(new EventTarget(), { matches: false, media, onchange: null, addListener: () => undefined, removeListener: () => undefined }));
    const { desk, texts, stable, key } = await open('idris', 'rye');
    desk.beside('croissants');
    await stable();
    expect(texts('ox-wiki-page-view h1')).toEqual(expect.arrayContaining([expect.stringContaining('Rye with seeds'), expect.stringContaining('Croissants')]));
    await key('Escape');
    expect(texts('ox-wiki-page-view h1')).toHaveLength(1);
  });
});
