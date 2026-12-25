import { Injectable, computed, inject } from '@angular/core';
import { BLOCKS } from './blocks';
import { Bookmarks } from './bookmarks';
import { Daily } from './daily';
import { Desk } from './desk';
import { Filing } from './filing';
import { Finder } from './finder';
import { type Chord, capsOf, chordOf } from './keys';
import { Links } from './links';
import { Options } from './options';
import { setProperty } from './properties';
import { Vault } from './vault';

/** Something the page can do, for the palette, the keyboard and the settings alike. */
export interface Command {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly group: string;
  /** The keys it has by itself. */
  readonly own?: readonly Chord[];
  /** Whether it makes sense now; always, when there is none. */
  when?(): boolean;
  run(): void;
}
/** A command with its keys as they are set now, ready for key caps. */
export interface ShownCommand extends Command {
  readonly chords: readonly Chord[];
  readonly keys: readonly (readonly string[])[];
}

/** All commands in one list. Another one here is in the palette, and can get a key in the settings. */
@Injectable()
export class Commands {
  private readonly desk = inject(Desk);
  private readonly filing = inject(Filing);
  private readonly finder = inject(Finder);
  private readonly daily = inject(Daily);
  private readonly bookmarks = inject(Bookmarks);
  private readonly links = inject(Links);
  private readonly options = inject(Options);
  private readonly vault = inject(Vault);

  private readonly inNote = () => this.desk.shown()?.kind === 'note';
  private readonly inFile = () => !!this.desk.shown();
  private readonly writing = () => this.inNote() && this.desk.tab().mode === 'write' && !!this.desk.writer()?.editor();

  private readonly list: readonly Command[] = [
    { id: 'switcher', group: 'Go to', name: 'Open a note', icon: 'pi pi-file', own: ['Mod+O'], run: () => this.desk.asking.set('switcher') },
    { id: 'commands', group: 'Go to', name: 'All commands', icon: 'pi pi-angle-right', own: ['Mod+P'], run: () => this.desk.asking.set('commands') },
    { id: 'search', group: 'Go to', name: 'Search in all notes', icon: 'pi pi-search', own: ['Mod+Shift+F'], run: () => this.finder.ask() },
    { id: 'heading', group: 'Go to', name: 'Go to a heading', icon: 'pi pi-hashtag', own: ['Mod+Shift+O'], when: this.inNote, run: () => this.desk.asking.set('heading') },
    { id: 'today', group: 'Go to', name: 'Note of today', icon: 'pi pi-calendar', own: ['Alt+D'], run: () => this.daily.open() },
    { id: 'day-before', group: 'Go to', name: 'Daily note before', icon: 'pi pi-angle-left', run: () => this.daily.step(-1) },
    { id: 'day-after', group: 'Go to', name: 'Daily note after', icon: 'pi pi-angle-right', run: () => this.daily.step(1) },
    { id: 'graph', group: 'Go to', name: 'Graph of all notes', icon: 'pi pi-share-alt', own: ['Mod+G'], run: () => this.desk.reach({ kind: 'graph' }) },
    { id: 'graph-here', group: 'Go to', name: 'Graph around this note', icon: 'pi pi-sitemap', when: this.inFile, run: () => this.desk.open({ kind: 'graph', around: this.desk.shown()!.id }, 'beside') },
    { id: 'back', group: 'Go to', name: 'Back', icon: 'pi pi-arrow-left', own: ['Alt+ArrowLeft'], when: () => !!this.desk.tab().past.length, run: () => this.desk.back() },
    { id: 'forward', group: 'Go to', name: 'Forward', icon: 'pi pi-arrow-right', own: ['Alt+ArrowRight'], when: () => !!this.desk.tab().next.length, run: () => this.desk.forward() },

    { id: 'new-note', group: 'Make', name: 'New note', icon: 'pi pi-file-plus', own: ['Alt+N'], run: () => void this.filing.add() },
    { id: 'new-canvas', group: 'Make', name: 'New canvas', icon: 'pi pi-objects-column', run: () => void this.filing.add('canvas') },
    { id: 'template', group: 'Make', name: 'Put in a template', icon: 'pi pi-clone', own: ['Alt+I'], run: () => this.desk.asking.set('templates') },
    { id: 'extract', group: 'Make', name: 'Make a note of what is selected', icon: 'pi pi-file-export', when: () => !!this.desk.writer()?.selected(), run: () => this.extract() },

    { id: 'read', group: 'This note', name: 'Read or write', icon: 'pi pi-book', own: ['Mod+E'], when: this.inNote, run: () => this.desk.setMode(this.desk.tab().mode === 'read' ? 'write' : 'read') },
    { id: 'source', group: 'This note', name: 'Show the Markdown', icon: 'pi pi-code', own: ['Mod+Shift+E'], when: this.inNote, run: () => this.desk.setMode(this.desk.tab().mode === 'source' ? 'write' : 'source') },
    { id: 'rename', group: 'This note', name: 'Rename', icon: 'pi pi-pencil', own: ['F2'], when: this.inFile, run: () => this.rename() },
    { id: 'move', group: 'This note', name: 'Move to a folder', icon: 'pi pi-folder', when: this.inFile, run: () => this.desk.moving.set([this.desk.shown()!.id]) },
    { id: 'property', group: 'This note', name: 'Add a property', icon: 'pi pi-list', own: ['Mod+;'], when: this.inNote, run: () => this.property() },
    { id: 'bookmark', group: 'This note', name: 'Bookmark', icon: 'pi pi-bookmark', when: this.inFile, run: () => this.bookmarks.toggle({ kind: 'file', file: this.desk.shown()!.id }) },
    { id: 'copy', group: 'This note', name: 'Make a copy', icon: 'pi pi-copy', when: this.inFile, run: () => this.filing.copy(this.desk.shown()!.id) },
    { id: 'copy-link', group: 'This note', name: 'Copy the link', icon: 'pi pi-link', when: this.inFile, run: () => void this.filing.copyLink(this.desk.shown()!.id) },
    { id: 'download', group: 'This note', name: 'Download', icon: 'pi pi-download', when: this.inFile, run: () => this.filing.download(this.desk.shown()!.id) },
    { id: 'delete', group: 'This note', name: 'Delete', icon: 'pi pi-trash', when: this.inFile, run: () => this.filing.askRemove([this.desk.shown()!.id]) },

    { id: 'new-tab', group: 'Tabs', name: 'New tab', icon: 'pi pi-plus', own: ['Alt+T'], run: () => this.desk.add() },
    { id: 'close-tab', group: 'Tabs', name: 'Close the tab', icon: 'pi pi-times', own: ['Alt+W'], run: () => this.desk.close() },
    { id: 'reopen', group: 'Tabs', name: 'Open the last closed tab again', icon: 'pi pi-undo', own: ['Alt+Shift+T'], when: () => !!this.desk.closed().length, run: () => this.desk.reopen() },
    { id: 'next-tab', group: 'Tabs', name: 'Next tab', icon: 'pi pi-angle-right', own: ['Alt+.'], run: () => this.desk.step(1) },
    { id: 'last-tab', group: 'Tabs', name: 'Tab before', icon: 'pi pi-angle-left', own: ['Alt+,'], run: () => this.desk.step(-1) },
    { id: 'split', group: 'Tabs', name: 'Split to the right', icon: 'pi pi-arrow-right', own: ['Alt+\\'], when: () => !this.desk.phone(), run: () => this.desk.split('right') },
    { id: 'split-down', group: 'Tabs', name: 'Split down', icon: 'pi pi-arrow-down', own: ['Alt+-'], when: () => !this.desk.phone(), run: () => this.desk.split('bottom') },
    { id: 'pin', group: 'Tabs', name: 'Pin the tab, or let it go', icon: 'pi pi-thumbtack', run: () => this.desk.pin(this.desk.tab().id, !this.desk.tab().pinned) },

    ...BLOCKS.map(({ id, name, icon, run }): Command => ({ id: `block-${id}`, group: 'Text', name, icon, when: this.writing, run: () => void run(this.desk.writer()!.editor()!.chain().focus()).run() })),

    { id: 'left', group: 'Screen', name: 'Left panel', icon: 'pi pi-align-left', own: ['Mod+\\'], run: () => this.desk.fold('left') },
    { id: 'right', group: 'Screen', name: 'Right panel', icon: 'pi pi-align-right', own: ['Mod+Shift+\\'], run: () => this.desk.fold('right') },
    { id: 'files', group: 'Screen', name: 'Files', icon: 'pi pi-folder', run: () => this.desk.panel('left', 'files') },
    { id: 'bookmarks', group: 'Screen', name: 'Bookmarks', icon: 'pi pi-bookmark', run: () => this.desk.panel('left', 'bookmarks') },
    { id: 'links', group: 'Screen', name: 'Links to this note', icon: 'pi pi-link', run: () => this.desk.panel('right', 'links') },
    { id: 'outline', group: 'Screen', name: 'Outline', icon: 'pi pi-list', run: () => this.desk.panel('right', 'outline') },
    { id: 'tags', group: 'Screen', name: 'Tags', icon: 'pi pi-tags', run: () => this.desk.panel('right', 'tags') },
    { id: 'days', group: 'Screen', name: 'Calendar', icon: 'pi pi-calendar', run: () => this.desk.panel('right', 'days') },
    { id: 'readable', group: 'Screen', name: 'Short lines, or the whole width', icon: 'pi pi-arrows-h', run: () => this.options.readable.update((on) => !on) },
    { id: 'settings', group: 'Screen', name: 'Settings', icon: 'pi pi-cog', own: ['Mod+,'], run: () => this.desk.settings() },
    { id: 'keys', group: 'Screen', name: 'Shortcuts', icon: 'pi pi-question-circle', own: ['Mod+/'], run: () => this.desk.settings('keys') },
  ];

  readonly all = computed<readonly ShownCommand[]>(() => {
    const chosen = this.options.keys();
    return this.list.map((command) => {
      const chords = chosen[command.id] ?? command.own ?? [];
      return { ...command, chords, keys: chords.map(capsOf) };
    });
  });
  private readonly byId = computed(() => new Map(this.all().map((command) => [command.id, command])));
  private readonly byChord = computed(() => new Map(this.all().flatMap((command) => command.chords.map((chord) => [chord, command] as const))));

  get(id: string): ShownCommand {
    return this.byId().get(id)!;
  }
  /** Which command has these keys now. */
  withKeys(chord: Chord): ShownCommand | undefined {
    return this.byChord().get(chord);
  }
  /** Runs the command that has the keys of this event; whether there was one. */
  press(event: KeyboardEvent): boolean {
    const command = this.byChord().get(chordOf(event));
    if (!command || command.when?.() === false) return false;
    command.run();
    return true;
  }

  private rename(): void {
    const file = this.desk.shown()!;
    const above = file.kind === 'note' && this.options.title();
    if (!above) this.desk.panel('left', 'files', true);
    this.desk.naming.set({ id: file.id, at: above ? 'note' : 'tree' });
  }
  private property(): void {
    const file = this.desk.shown()!;
    const names = this.links.facts(file).properties.map(({ name }) => name);
    let name = 'property';
    for (let next = 2; names.includes(name); next++) name = `property ${next}`;
    this.vault.write(file.id, setProperty(file.text, name, ''));
    setTimeout(() => [...document.querySelectorAll<HTMLInputElement>('ox-notes-property .name')].find(({ value }) => value === name)?.select(), 50);
  }
  /** What is selected goes to a note of its own, and a link stays behind. */
  private extract(): void {
    const writer = this.desk.writer()!;
    const text = writer.selected();
    const first = text.split('\n').find((line) => line.trim()) ?? '';
    const name = first.replace(/^[#>\s*+-]+(\[.\]\s*)?/, '').replace(/[\\/:#^[\]|*_`=]/g, '').trim().split(/\s+/).slice(0, 6).join(' ').replace(/[.,;:]+$/, '') || 'Untitled';
    const file = this.vault.create(this.filing.home(), name, text.replace(/^#+ [^\n]*\n*/, '') + '\n');
    writer.insert(`[[${file.name}]]`);
    this.desk.say(`“${file.name}” is a note now`, { label: 'Open', run: () => this.desk.openFile(file.id, 'tab') });
  }
}
