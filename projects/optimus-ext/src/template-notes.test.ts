import { NotesPage } from '../templates/notes';
import { Bookmarks } from '../templates/notes/bookmarks';
import { canvasFacts, readCanvas, renameInCanvas, writeCanvas } from '../templates/notes/canvas-file';
import { addCard, carried, moveCards, removeAll, resizeCard } from '../templates/notes/canvas-model';
import { Commands } from '../templates/notes/commands';
import { Daily } from '../templates/notes/daily';
import { FILES, FOLDERS } from '../templates/notes/data';
import { Desk } from '../templates/notes/desk';
import { readFacts, tickTask } from '../templates/notes/facts';
import { FOLDER, Filing } from '../templates/notes/filing';
import { Finder } from '../templates/notes/finder';
import { FORCES, settle, startBodies } from '../templates/notes/force';
import { around, graphOf } from '../templates/notes/graph-model';
import { takenBack } from '../templates/notes/keep';
import { KeptText } from '../templates/notes/kept-text';
import { chordOf, isFree } from '../templates/notes/keys';
import { newManager, newSchema } from '../templates/notes/language';
import { linkLabel, readLink, tagsIn, writeLink } from '../templates/notes/link-text';
import { Links } from '../templates/notes/links';
import type { Layout, VaultFile } from '../templates/notes/model';
import { Options } from '../templates/notes/options';
import { addTab, back, closeTab, forward, moveTab, newPane, newTab, panesOf, placeAll, splitOff, tabOf, visit, without } from '../templates/notes/panes';
import { freeName, titleOf, wrongName } from '../templates/notes/paths';
import { asKind, readProperties, removeProperty, renameProperty, setProperty, splitNote } from '../templates/notes/properties';
import { changeLinks, linkMention, mentionsIn } from '../templates/notes/relink';
import { matcher, pieces, search } from '../templates/notes/search';
import { fill, mergeTemplate } from '../templates/notes/templates';
import { Stencils } from '../templates/notes/stencils';
import { Vault } from '../templates/notes/vault';
import { dayFromNow, formatDate, isDay, toDate, today } from '../templates/notes/words';
import { openPage } from '../testing/page';

const manager = newManager({ exists: () => true });
const facts = (text: string) => readFacts(text, (markdown) => manager.instance.lexer(markdown) as never);
const note = (name: string, text = '', folder = ''): VaultFile => ({ id: name, kind: 'note', name, folder, text, made: '', changed: '' });
const searched = (...files: readonly VaultFile[]) => files.map((file) => ({ file, facts: facts(file.text) }));
const names = (query: string, ...files: readonly VaultFile[]) => search(query, searched(...files)).map(({ file }) => file.name);

async function open() {
  const own = await openPage(NotesPage);
  const { injector } = own.fixture.debugElement;
  const stores = { vault: injector.get(Vault), links: injector.get(Links), desk: injector.get(Desk), filing: injector.get(Filing), finder: injector.get(Finder), daily: injector.get(Daily), stencils: injector.get(Stencils), options: injector.get(Options), commands: injector.get(Commands), bookmarks: injector.get(Bookmarks) };
  const { vault, desk } = stores;
  const stable = () => own.fixture.whenStable();
  const file = (name: string) => vault.files().find((one) => one.name === name)!;
  const text = (name: string) => file(name).text;
  const go = async (name: string) => { desk.openFile(file(name).id); await stable(); };
  const editor = async () => { await vi.waitFor(() => expect(desk.writer()?.editor()).toBeTruthy()); return desk.writer()!.editor()!; };
  const undo = async () => { await stable(); await own.press('Undo'); };
  const key = async (name: string, more: KeyboardEventInit = {}) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more })); await stable(); };
  const shown = () => titleOf(desk.shown()!);
  return { ...own, ...stores, stable, file, text, go, editor, undo, key, shown };
}

describe('notes template', () => {
  describe('the text of a note', () => {
    it('reads headings, links, tasks and tags, and leaves code alone', () => {
      const own = facts('---\ntags: [boats]\naliases:\n  - the boat\n---\n\n## To do\n\n- [ ] Ask [[Wim|the old man]] #wood\n- [x] Done\n\n```\n# no heading [[no link]] #notag\n```\n\nAnd `[[not this]]`.\n');
      expect(own.headings.map(({ text, level, line }) => [text, level, line])).toEqual([['To do', 2, 6]]);
      expect(own.links.map(({ target, alias, line }) => [target, alias, line])).toEqual([['Wim', 'the old man', 8]]);
      expect(own.tasks.map(({ done, line }) => [done, line])).toEqual([[false, 8], [true, 9]]);
      expect(own.tags.map(({ name }) => name).sort()).toEqual(['boats', 'wood']);
      expect(own.aliases).toEqual(['the boat']);
    });
    it('ticks only the box of that line', () => {
      expect(tickTask('- [ ] one\n- [ ] two', 1, true)).toBe('- [ ] one\n- [x] two');
      expect(tickTask('- [x] one [ ]', 0, false)).toBe('- [ ] one [ ]');
    });
    it('takes a link apart and puts it together again', () => {
      const link = readLink('![[Zwaluw#Numbers|her size]]')!;
      expect([link.target, link.heading, link.alias, link.embed]).toEqual(['Zwaluw', 'Numbers', 'her size', true]);
      expect(writeLink(link)).toBe('![[Zwaluw#Numbers|her size]]');
      expect(linkLabel({ target: 'Zwaluw', heading: 'Numbers', alias: '', embed: false })).toBe('Zwaluw › Numbers');
    });
    it('knows a tag from a number and from a colour in a word', () => {
      expect(tagsIn('#boats/juno, #2027 and a#b but (#wood)').map(({ name }) => name)).toEqual(['boats/juno', 'wood']);
    });
    it('gives back every note letter by letter when nobody touched it', () => {
      const schema = newSchema({ exists: () => true });
      for (const { name, text } of FILES.filter(({ kind }) => kind === 'note')) {
        const kept = new KeptText(manager);
        const { body } = splitNote(text);
        const doc = schema.nodeFromJSON(kept.parse(body));
        kept.remember(doc);
        expect(kept.write(doc).trimEnd(), name).toBe(body.trimEnd());
      }
    });
  });

  describe('properties', () => {
    const text = '---\ntags:\n  - boats\nbuilt: 1964\nstatus: "in: the shed"\nlaunch: 2027-03-30\nsold: false\n---\n\nText\n';
    it('reads each kind from how it is written', () => {
      expect(readProperties(splitNote(text).front).map(({ name, kind, value }) => [name, kind, value])).toEqual([['tags', 'list', ['boats']], ['built', 'number', 1964], ['status', 'text', 'in: the shed'], ['launch', 'date', '2027-03-30'], ['sold', 'checkbox', false]]);
    });
    it('changes one and leaves the others as they were written', () => {
      expect(setProperty(text, 'built', 1965)).toBe(text.replace('1964', '1965'));
      expect(renameProperty(text, 'built', 'year')).toBe(text.replace('built', 'year'));
      expect(setProperty('Text\n', 'tags', ['a'])).toBe('---\ntags:\n  - a\n---\n\nText\n');
    });
    it('takes the lines away with the last property', () => {
      expect(removeProperty('---\nbuilt: 1964\n---\n\nText\n', 'built')).toBe('Text\n');
    });
    it('puts text between quotes when it would mean something else', () => {
      const next = setProperty('', 'title', 'Boats: a list');
      expect(next).toContain('title: "Boats: a list"');
      expect(readProperties(splitNote(next).front)[0].value).toBe('Boats: a list');
    });
    it('makes a value fit another kind', () => {
      expect(asKind('a, b', 'list')).toEqual(['a', 'b']);
      expect(asKind(['a', 'b'], 'text')).toBe('a, b');
      expect(asKind('7.68 m', 'number')).toBe(7.68);
    });
  });

  describe('links and mentions', () => {
    it('changes only the links it is asked to, and keeps their words', () => {
      const text = 'See [[Wim|the old man]], [[wim#Tools]] and [[Farid]].';
      expect(changeLinks(text, facts(text).links, ({ target }) => (target.toLowerCase() === 'wim' ? { target: 'Willem' } : null))).toBe('See [[Willem|the old man]], [[Willem#Tools]] and [[Farid]].');
    });
    it('finds a name that is not a link yet, whole words only', () => {
      const text = 'Wim says so. [[Wim]] too. Wimpel does not, `Wim` is code.';
      const found = mentionsIn(text, ['Wim'], 0);
      expect(found.map(({ at }) => at)).toEqual([0]);
      expect(linkMention(text, found[0], 'Wim')).toMatch(/^\[\[Wim\]\] says so/);
    });
    it('keeps the words of a mention when they are written another way', () => {
      const text = 'The folkboat leaks.';
      expect(linkMention(text, mentionsIn(text, ['the folkboat'], 0)[0], 'Zwaluw')).toBe('[[Zwaluw|The folkboat]] leaks.');
    });
  });

  describe('search', () => {
    const all = [note('Oak', '# Oak\n\nGreen oak bends. #wood\n\n- [ ] Buy oak\n', 'Shed'), note('Larch', '---\nrating: 4\n---\n\nLarch for planks, not oak. #wood/soft\n', 'Shed'), note('Soup', 'Peas and a bone.\n\n- [x] Buy peas\n', 'Kitchen')];
    it.each([
      ['oak', ['Oak', 'Larch']], ['oak -larch', ['Oak']], ['larch OR peas', ['Larch', 'Soup']], ['"green oak"', ['Oak']], ['tag:#wood', ['Oak', 'Larch']], ['tag:#wood/soft', ['Larch']], ['path:Kitchen', ['Soup']], ['file:soup', ['Soup']],
      ['task-todo:oak', ['Oak']], ['task-done:peas', ['Soup']], ['line:(larch oak)', ['Larch']], ['line:(green buy)', []], ['[rating:>=4]', ['Larch']], ['/pea(s|nut)/', ['Soup']],
    ])('finds the notes for %s', (query, expected) => expect(names(query, ...all)).toEqual(expected));
    it('says on which lines, and marks the words there', () => {
      const [hit] = search('oak', searched(all[0]));
      expect(hit.lines.map(({ line }) => line)).toEqual([0, 2, 4]);
      expect(pieces(hit.lines[1]).filter(({ found }) => found).map(({ text }) => text)).toEqual(['oak']);
    });
    it('does not stumble over a query that is half typed', () => {
      for (const query of ['"', 'tag:', '(', '/oak(/', '[rating', 'OR', '-']) expect(() => matcher(query)(searched(all[0])[0])).not.toThrow();
    });
  });

  describe('templates and dates', () => {
    const filling = { title: 'Juno', at: new Date(2026, 9, 5, 8, 3), dateForm: 'YYYY-MM-DD', timeForm: 'HH:mm' };
    it('fills in the title, the date and the time', () => {
      expect(fill('{{title}} {{date}} {{time}} {{date:D MMMM}} {{other}}', filling)).toBe('Juno 2026-10-05 08:03 5 October {{other}}');
      expect(formatDate(filling.at, 'dddd D MMM YY')).toBe('Monday 5 Oct 26');
    });
    it('adds the properties of a template and keeps what the note says already', () => {
      const { note: next, body } = mergeTemplate('---\ntags:\n  - old\nstatus: sold\n---\n\nText\n', '---\ntags:\n  - boats\nstatus: in the shed\nowner:\n---\nFirst seen\n');
      const own = new Map(readProperties(splitNote(next).front).map(({ name, value }) => [name, value]));
      expect([own.get('tags'), own.get('status'), own.has('owner')]).toEqual([['old', 'boats'], 'sold', true]);
      expect(body.trim()).toBe('First seen');
    });
    it('does not take 30 February for a day', () => {
      expect([isDay('2026-02-30'), toDate('2026-02-30'), isDay('2026-02-28')]).toEqual([false, null, true]);
    });
  });

  describe('tabs and panes', () => {
    const [a, b, c] = ['a', 'b', 'c'].map((file) => newTab({ kind: 'file', file }));
    it('goes back and forward in one tab, and a new step ends the way forward', () => {
      const walked = visit(visit(a, { kind: 'graph' }), { kind: 'file', file: 'z' });
      const once = back(walked);
      expect(once.view).toEqual({ kind: 'graph' });
      expect(forward(once).view).toEqual({ kind: 'file', file: 'z' });
      expect(visit(once, { kind: 'empty' }).next).toEqual([]);
    });
    it('splits, moves a tab across, and drops a pane that is empty', () => {
      const pane = newPane([a, b]);
      const split: Layout = splitOff(closeTab(pane, b.id), pane.id, b, 'right');
      expect(placeAll(split).panes.map(({ box }) => [box.x, box.width])).toEqual([[0, 0.5], [0.5, 0.5]]);
      const [left] = panesOf(split);
      const joined = moveTab(split, b.id, left.id, 0);
      expect(panesOf(joined).map(({ tabs }) => tabs.map(({ id }) => id))).toEqual([[b.id, a.id]]);
    });
    it('shows the neighbour when the open tab closes, and an empty tab at the last', () => {
      let pane: Layout = newPane([a, b, c]);
      pane = closeTab({ ...pane, active: b.id }, b.id);
      expect([a.id, c.id]).toContain(tabOf(panesOf(pane)[0]).id);
      pane = closeTab(closeTab(pane, a.id), c.id);
      expect(tabOf(panesOf(pane)[0]).view).toEqual({ kind: 'empty' });
    });
    it('forgets deleted files, also on the way back', () => {
      const pane = addTab(newPane([visit(a, { kind: 'graph' })]), '', b);
      const left = without(pane, new Set(['a', 'b']));
      expect(JSON.stringify(left)).not.toMatch(/"file":"(a|b)"/);
    });
  });

  describe('files', () => {
    it('refuses names that a link could not say', () => {
      expect(wrongName('Oak [green]')).toBeTruthy();
      expect(wrongName('  ')).toBeTruthy();
      expect(wrongName('Oak, green')).toBe('');
      expect(freeName('Oak', (name) => ['Oak', 'Oak 2'].includes(name))).toBe('Oak 3');
    });
    it('takes back only what was done, and keeps what was written since', () => {
      const [one, two] = [note('One', '[[Two]]'), note('Two', 'text')];
      const did = [{ ...one, text: '[[Three]]' }, { ...two, name: 'Three' }];
      const now = [did[0], { ...did[1], text: 'more text' }, note('New')];
      expect(takenBack([one, two], did, now).map(({ name, text }) => [name, text])).toEqual([['One', '[[Two]]'], ['Two', 'more text'], ['New', '']]);
    });
  });

  describe('graph', () => {
    const files = [note('A'), note('B'), note('C'), note('D')].map((file) => ({ file, targets: { A: ['B', 'Nowhere'], B: ['A', 'C'] }[file.name] ?? [], tags: file.name === 'C' ? ['wood'] : [] }));
    const source = { files, find: (target: string) => files.find(({ file }) => file.name === target)?.file.id ?? null, title: titleOf };
    const show = { tags: false, pictures: false, missing: true, loose: true };
    it('draws one line between two notes that link to each other', () => {
      const { dots, lines } = graphOf(source, show);
      expect(lines).toHaveLength(3);
      expect(dots.find(({ id }) => id === 'A')!.links).toBe(2);
      expect(dots.filter(({ kind }) => kind === 'missing').map(({ label }) => label)).toEqual(['Nowhere']);
    });
    it('leaves out what is switched off, and shows a note with its neighbours', () => {
      expect(graphOf(source, { ...show, missing: false, loose: false }).dots.map(({ id }) => id)).toEqual(['A', 'B', 'C']);
      expect(graphOf(source, { ...show, tags: true }).dots.map(({ label }) => label)).toContain('#wood');
      const whole = graphOf(source, show);
      expect(around(whole, 'C', 1).dots.map(({ id }) => id).sort()).toEqual(['B', 'C']);
      expect(around(whole, 'C', 2).dots.map(({ id }) => id).sort()).toEqual(['A', 'B', 'C']);
    });
    it('comes to rest with every note in a place of its own', () => {
      const bodies = startBodies(['a', 'b', 'c', 'd'].map((id) => ({ id, radius: 5 })), new Map());
      settle(bodies, [[0, 1], [1, 2]], FORCES);
      for (const one of bodies) for (const other of bodies) if (one !== other) expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(10);
    });
  });

  describe('canvas', () => {
    const card = (id: string, x: number, y: number, size = 100) => ({ id, type: 'text' as const, text: `[[${id}]]`, x, y, width: size, height: size });
    const canvas = { nodes: [{ id: 'g', type: 'group' as const, x: 0, y: 0, width: 400, height: 400 }, card('in', 20, 20), card('out', 600, 0)], edges: [{ id: 'e', fromNode: 'in', fromSide: 'right' as const, toNode: 'out', toSide: 'left' as const }] };
    it('moves what lies in a group along with it', () => {
      const ids = carried(canvas, new Set(['g']));
      expect([...ids].sort()).toEqual(['g', 'in']);
      expect(moveCards(canvas, ids, 40, 20).nodes.map(({ x }) => x)).toEqual([40, 60, 600]);
    });
    it('takes the arrows of a card away with it, and puts a new group behind the cards', () => {
      expect(removeAll(canvas, new Set(['out']))).toEqual({ nodes: canvas.nodes.slice(0, 2), edges: [] });
      expect(addCard(canvas, { ...canvas.nodes[0], id: 'g2' } as never).nodes[0].id).toBe('g2');
      expect(resizeCard(canvas, 'in', 'se', -900, -900).nodes[1].width).toBeGreaterThan(0);
    });
    it('reads the open format, a broken file too, and follows a new name', () => {
      expect(readCanvas('{ no')).toEqual({ nodes: [], edges: [] });
      const text = writeCanvas({ nodes: [{ id: 'f', type: 'file', file: 'Boats/Juno.md', x: 0, y: 0, width: 1, height: 1 }, card('Wim', 0, 0)], edges: [] });
      expect(canvasFacts(text).links.map(({ target }) => target)).toEqual(['Boats/Juno', 'Wim']);
      expect(renameInCanvas(text, 'Boats/Juno.md', 'Shed/June.md')).toContain('Shed/June.md');
    });
  });

  it('reads the keys of a shortcut the same on every keyboard', () => {
    expect(chordOf(new KeyboardEvent('keydown', { key: 'F', ctrlKey: true, shiftKey: true }))).toBe('Mod+Shift+F');
    expect([isFree('Mod+K'), isFree('F2'), isFree('K'), isFree('Shift+K')]).toEqual([true, true, false, false]);
  });

  it('comes with notes that belong together', () => {
    const paths = new Set(FILES.map(({ folder, name }) => `${folder}/${name}`));
    expect(paths.size).toBe(FILES.length);
    expect(FILES.filter(({ kind }) => kind === 'note').length).toBeGreaterThan(40);
    expect(FILES.every(({ folder }) => !folder || FOLDERS.includes(folder))).toBe(true);
    // Every picture is drawn here: nothing comes from the internet.
    expect(FILES.filter(({ kind }) => kind === 'picture').every(({ text }) => text.startsWith('data:image/svg+xml'))).toBe(true);
  });

  describe('the page', () => {
    it('opens on a full note with its links, its tabs and the files', async () => {
      const { host, shown, desk, stable } = await open();
      expect(shown()).toBe('Zwaluw');
      expect(host.querySelectorAll('ox-notes-pane p-tab').length).toBeGreaterThan(2);
      // On a narrow window the files are in a drawer.
      if (desk.phone()) desk.panel('left', 'files');
      await stable();
      await vi.waitFor(() => expect(document.querySelectorAll('ox-notes-files [role=treeitem]').length).toBeGreaterThan(8));
      expect(desk.message()).toBeNull();
    });
    it('leaves the text of a note alone when it is only opened', async () => {
      const { go, editor, stable, vault, text } = await open();
      const before = vault.files();
      for (const name of ['Scarf joint', 'Home', 'Exam questions', 'Shopping list']) {
        await go(name);
        const own = await editor();
        own.commands.focus('end');
        await stable();
      }
      expect(vault.files()).toBe(before);
      expect(text('Home')).toBe(before.find(({ name }) => name === 'Home')!.text);
    });
    it('writes only the block that changed', async () => {
      const { go, editor, text, stable } = await open();
      await go('Refit plan');
      const before = text('Refit plan');
      (await editor()).chain().focus('end').insertContent([{ type: 'paragraph', content: [{ type: 'text', text: 'snake_case & more' }] }]).run();
      await stable();
      expect(text('Refit plan').startsWith(before.trimEnd())).toBe(true);
      expect(text('Refit plan').trimEnd().endsWith('snake_case & more')).toBe(true);
    });
    it('ticks a task under a sentence and leaves the empty line between them', async () => {
      const { go, editor, text, stable } = await open();
      await go('Ilse');
      const own = await editor();
      let at = -1;
      own.state.doc.descendants((node, pos) => void (at < 0 && node.type.name === 'taskItem' && (at = pos)));
      own.chain().setNodeSelection(at).updateAttributes('taskItem', { checked: true }).run();
      await stable();
      expect(text('Ilse')).toContain('new corners.\n\n- [x] Bring her the old jib');
    });
    it('changes the links to a note that gets another name, and back', async () => {
      const { filing, file, text, links, undo } = await open();
      const { id } = file('Wim');
      const before = text('Zwaluw');
      expect(before).toContain('[[Wim');
      const many = links.to(id).length;
      expect(filing.rename(id, 'Willem')).toBe('');
      expect(text('Zwaluw')).toContain('[[Willem');
      expect(links.to(id)).toHaveLength(many);
      await undo();
      expect(text('Zwaluw')).toBe(before);
      expect(file('Wim').id).toBe(id);
    });
    it('does not give a note a name that is taken or cannot be', async () => {
      const { filing, file } = await open();
      expect(filing.rename(file('Juno').id, 'Folkboat')).toBeTruthy();
      expect(filing.rename(file('Juno').id, 'A [link]')).toBeTruthy();
      expect(file('Juno')).toBeDefined();
    });
    it('moves notes and folders, but no folder into itself', async () => {
      const { filing, file, vault, undo } = await open();
      filing.move([file('Wim').id], 'Shed');
      expect(file('Wim').folder).toBe('Shed');
      await undo();
      expect(file('Wim').folder).toBe('People');
      filing.move([`${FOLDER}Shed`], 'Boats');
      expect(vault.folders()).toContain('Boats/Shed');
      expect(file('Varnish').folder).toBe('Boats/Shed');
      filing.move([`${FOLDER}Boats`], 'Boats/Shed');
      expect(vault.folders()).toContain('Boats');
    });
    it('deletes a folder with its files and its tabs, and brings all of it back', async () => {
      const { filing, file, vault, desk, undo } = await open();
      const [files, layout] = [vault.files().length, desk.layout()];
      filing.remove([`${FOLDER}Boats`]);
      expect(file('Zwaluw')).toBeUndefined();
      expect(vault.folders()).not.toContain('Boats');
      expect(desk.shown()?.name).not.toBe('Zwaluw');
      await undo();
      expect(vault.files()).toHaveLength(files);
      expect(desk.layout()).toBe(layout);
    });
    it('says nothing when there is nothing left to delete', async () => {
      const { filing, file, desk } = await open();
      const { id } = file('Wim');
      filing.remove([id]);
      desk.message.set(null);
      filing.remove([id]);
      expect(desk.message()).toBeNull();
    });
    it('makes the note of a day once, from its template', async () => {
      const { daily, vault, shown, text } = await open();
      const day = dayFromNow(40);
      daily.open(day);
      expect(shown()).toBe(day);
      expect(text(day)).toContain('daily');
      expect(text(day)).not.toContain('{{');
      const many = vault.files().length;
      daily.open(day);
      expect(vault.files()).toHaveLength(many);
      daily.open(today());
      expect(shown()).toBe(today());
    });
    it('renames a tag in every note, and what is under it', async () => {
      const { filing, links, undo } = await open();
      const before = [...links.tags().keys()];
      expect(before).toContain('boats/zwaluw');
      filing.renameTag('boats', 'ships');
      expect([...links.tags().keys()]).toEqual(expect.arrayContaining(['ships', 'ships/zwaluw']));
      expect(links.tags().has('boats')).toBe(false);
      await undo();
      expect([...links.tags().keys()]).toEqual(before);
    });
    it('goes to a note, a day and the graph with the keys, and back', async () => {
      const { key, shown, desk } = await open();
      await key('d', { altKey: true });
      expect(shown()).toBe(today());
      await key('g', { ctrlKey: true });
      expect(desk.tab().view.kind).toBe('graph');
      await key('o', { ctrlKey: true });
      expect(desk.asking()).toBe('switcher');
    });
    it('gives a command other keys, and takes them from the one that had them', async () => {
      const { options, commands, key, desk } = await open();
      options.keys.set({ graph: ['Mod+O'], open: [] });
      expect(commands.withKeys('Mod+O')?.id).toBe('graph');
      await key('o', { ctrlKey: true });
      expect(desk.tab().view.kind).toBe('graph');
    });
    it('searches while you type and keeps what was asked', async () => {
      const { finder, stable, host } = await open();
      finder.ask('tag:#boats/zwaluw');
      await stable();
      expect(finder.hits().map(({ file }) => file.name)).toContain('Zwaluw');
      await vi.waitFor(() => expect(host.querySelectorAll('ox-notes-search button.found').length).toBeGreaterThan(0));
    });
    it('keeps a bookmark on a note that is deleted out of sight', async () => {
      const { bookmarks, filing, file } = await open();
      const { id } = file('Wim');
      bookmarks.toggle({ kind: 'file', file: id });
      expect(bookmarks.shown().some(({ title }) => title === 'Wim')).toBe(true);
      filing.remove([id]);
      expect(bookmarks.shown().some(({ title }) => title === 'Wim')).toBe(false);
    });
    it('shows a note to read and as Markdown', async () => {
      const { desk, stable, host, text } = await open();
      desk.setMode('source');
      await stable();
      expect(host.querySelector<HTMLTextAreaElement>('ox-notes-source textarea')!.value).toBe(text('Zwaluw'));
      desk.setMode('read');
      await stable();
      expect(host.querySelector('ox-notes-note [contenteditable=true]')).toBeNull();
      expect(host.querySelector('ox-notes-note h2')?.textContent).toBe('What is wrong with her');
    });
  });
});
