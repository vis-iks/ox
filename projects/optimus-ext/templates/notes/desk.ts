import { Injectable, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import type { Editor } from '@tiptap/core';
import type { SnackbarMessage } from 'optimus-ext/snackbar';
import { START } from './data';
import type { Layout, LeftPanel, Mode, Pane, RightPanel, Side, Spot, Tab, VaultFile, View } from './model';
import { Options } from './options';
import { addTab, back, change, changePane, changeTab, closeTab, forward, moveTab, newPane, newTab, paneWith, panesOf, sameView, splitOff, tabOf, visit } from './panes';
import { Vault } from './vault';

/** Where something opens: in this tab, in a new one, or in a new pane beside it. */
export type Where = 'here' | 'tab' | 'beside';
/** What asks for an answer in the middle of the screen. */
export type Asking = 'switcher' | 'commands' | 'templates' | 'settings' | 'heading' | null;

/** The text in which somebody writes, for what the commands put in it. */
export interface Writer {
  /** With the layout shown; `null` for the Markdown itself. */
  editor(): Editor | null;
  insert(markdown: string): void;
  /** What is selected, as Markdown. */
  selected(): string;
  focus(): void;
}

/** What is open and where: the panes with their tabs, the panels at the sides, and what the page says. Your router goes here. */
@Injectable()
export class Desk {
  private readonly vault = inject(Vault);
  private readonly options = inject(Options);

  readonly layout = signal<Layout>(START);
  readonly panes = computed(() => panesOf(this.layout()));
  private readonly chosen = signal(panesOf(START)[0].id);
  /** The pane in which somebody works; when it closes, the first one. */
  readonly pane = computed<Pane>(() => this.panes().find(({ id }) => id === this.chosen()) ?? this.panes()[0]);
  readonly tab = computed<Tab>(() => tabOf(this.pane()));
  /** The file that shows, or `undefined` on a graph or an empty tab. */
  readonly shown = computed<VaultFile | undefined>(() => {
    const { view } = this.tab();
    return view.kind === 'file' ? this.vault.file(view.file) : undefined;
  });
  /** What the panels are about. A graph beside a note does not empty them. */
  readonly file = linkedSignal<VaultFile | undefined, VaultFile | undefined>({
    source: this.shown,
    computation: (now, before) => now ?? this.vault.file(before?.value?.id) ?? undefined,
  });
  readonly note = computed(() => (this.file()?.kind === 'note' ? this.file() : undefined));

  /** While a tab is dragged: the pane under it, and where in it the tab would go. */
  readonly zone = signal<{ readonly pane: string; readonly side: Side | 'middle' } | null>(null);
  /** The files that were shown, the last one at the end. */
  readonly trail = signal<readonly string[]>([]);
  /** Closed tabs, the last one at the end. */
  readonly closed = signal<readonly Tab[]>([]);

  readonly left = signal<LeftPanel>('files');
  readonly right = signal<RightPanel>('links');
  readonly folded = signal({ left: false, right: false, bottom: false });
  /** On a phone the panels are drawers. */
  readonly drawer = signal<'left' | 'right' | null>(null);
  readonly phone = signal(false);

  readonly asking = signal<Asking>(null);
  /** The part of the settings that opens. */
  readonly section = signal('writing');
  /** The file whose name is being changed, in the tree or above the note. */
  readonly naming = signal<{ readonly id: string; readonly at: 'tree' | 'note' } | null>(null);
  /** A picture that shows large. */
  readonly picture = signal<string | null>(null);
  /** The files or folders that somebody wants to put elsewhere. */
  readonly moving = signal<readonly string[] | null>(null);
  readonly deleting = signal<readonly string[] | null>(null);
  /** Where in a note to go; the pane that shows it goes there and takes this away. */
  readonly spot = signal<(Spot & { readonly tab: string }) | null>(null);
  /** Where somebody writes, or wrote last. */
  readonly writer = signal<Writer | null>(null);

  readonly message = signal<SnackbarMessage | null>(null);

  constructor() {
    effect(() => {
      const id = this.shown()?.id;
      if (id) this.trail.update((all) => (all.at(-1) === id ? all : [...all.slice(-30), id]));
    });
  }

  /** Shows something, and goes to a heading or a line in it. */
  open(view: View, where: Where = 'here', spot?: Omit<Spot, 'file'>): void {
    this.drawer.set(null);
    const now = this.tab();
    if (where === 'here' && now.pinned && !sameView(now.view, view)) where = 'tab';
    if (where === 'here') this.layout.update((all) => changeTab(all, now.id, (own) => visit(own, view)));
    else {
      const tab = newTab(view, { mode: this.options.mode() });
      this.layout.update((all) => (where === 'tab' ? addTab(all, this.pane().id, tab) : splitOff(all, this.pane().id, tab, 'right')));
      if (where === 'beside') this.chosen.set(paneWith(this.layout(), tab.id)!.id);
    }
    if (view.kind === 'file' && spot && (spot.heading || spot.line !== undefined)) this.spot.set({ ...spot, file: view.file, tab: this.tab().id });
  }
  openFile(id: string, where: Where = 'here', spot?: Omit<Spot, 'file'>): void {
    this.open({ kind: 'file', file: id }, where, spot);
  }

  /** Goes to the tab that has this view already, or opens one. */
  reach(view: View): void {
    const tab = this.panes().flatMap(({ tabs }) => tabs).find((own) => sameView(own.view, view));
    if (tab) this.show(tab.id);
    else this.open(view, 'tab');
  }

  focus(pane: string): void {
    if (this.chosen() !== pane) this.chosen.set(pane);
  }
  show(tab: string): void {
    const pane = paneWith(this.layout(), tab);
    if (!pane) return;
    this.layout.update((all) => changePane(all, pane.id, (own) => ({ ...own, active: tab })));
    this.chosen.set(pane.id);
  }
  /** Goes to the next tab of the pane, or the one before. */
  step(by: 1 | -1): void {
    const { tabs, active } = this.pane();
    this.show(tabs[(tabs.findIndex(({ id }) => id === active) + by + tabs.length) % tabs.length].id);
  }
  add(pane = this.pane().id): void {
    this.layout.update((all) => addTab(all, pane, newTab()));
    this.chosen.set(pane);
  }
  close(tab = this.tab().id): void {
    const own = paneWith(this.layout(), tab)?.tabs.find(({ id }) => id === tab);
    if (own && own.view.kind !== 'empty') this.closed.update((all) => [...all.slice(-9), own]);
    this.layout.update((all) => closeTab(all, tab));
  }
  reopen(): void {
    const tab = this.closed().at(-1);
    if (!tab) return;
    this.closed.update((all) => all.slice(0, -1));
    this.layout.update((all) => addTab(all, this.pane().id, tab));
  }
  closeOthers(tab: string): void {
    this.layout.update((all) => changePane(all, paneWith(all, tab)!.id, (own) => ({ ...own, tabs: own.tabs.filter((one) => one.id === tab || one.pinned), active: tab })));
  }
  /** Puts the same view in a new pane beside or under it. */
  split(side: Side, tab = this.tab()): void {
    const copy = newTab(tab.view, { mode: tab.mode });
    this.layout.update((all) => splitOff(all, paneWith(all, tab.id)!.id, copy, side));
    this.chosen.set(paneWith(this.layout(), copy.id)!.id);
  }
  /** Takes a tab to the edge of a pane, where it gets a pane of its own. */
  tear(id: string, pane: string, side: Side): void {
    const from = paneWith(this.layout(), id);
    const tab = from?.tabs.find((own) => own.id === id);
    if (!from || !tab || (from.id === pane && from.tabs.length === 1)) return;
    this.layout.update((all) => splitOff(closeTab(all, id), pane, tab, side));
    this.chosen.set(paneWith(this.layout(), id)!.id);
  }
  move(tab: string, pane: string, at: number): void {
    this.layout.update((all) => moveTab(all, tab, pane, at));
    this.chosen.set(pane);
  }
  share(split: string, share: number): void {
    this.layout.update((all) => change(all, split, (own) => (own.kind === 'split' ? { ...own, share: Math.min(0.85, Math.max(0.15, share)) } : own)) ?? newPane());
  }
  back(): void {
    this.layout.update((all) => changeTab(all, this.tab().id, back));
  }
  forward(): void {
    this.layout.update((all) => changeTab(all, this.tab().id, forward));
  }
  pin(tab: string, pinned: boolean): void {
    this.layout.update((all) => changeTab(all, tab, (own) => ({ ...own, pinned })));
  }
  setMode(mode: Mode, tab = this.tab().id): void {
    this.layout.update((all) => changeTab(all, tab, (own) => ({ ...own, mode })));
  }

  /** Opens a panel at a side, or folds it when it shows already. */
  panel(side: 'left', id: LeftPanel, stay?: boolean): void;
  panel(side: 'right', id: RightPanel, stay?: boolean): void;
  panel(side: 'left' | 'right', id: LeftPanel | RightPanel, stay = true): void {
    const same = (side === 'left' ? this.left() : this.right()) === id && !this.folded()[side];
    if (side === 'left') this.left.set(id as LeftPanel);
    else this.right.set(id as RightPanel);
    if (this.phone()) this.drawer.set(side);
    else this.folded.update((all) => ({ ...all, [side]: same && !stay }));
  }
  fold(side: 'left' | 'right'): void {
    if (this.phone()) this.drawer.update((now) => (now === side ? null : side));
    else this.folded.update((all) => ({ ...all, [side]: !all[side] }));
  }
  settings(section = 'writing'): void {
    this.section.set(section);
    this.asking.set('settings');
  }

  /** The line at the bottom: what just happened, and what you can do about it. */
  say(text: string, action?: SnackbarMessage['action']): void {
    this.message.set({ text, action });
  }
  undoable(text: string, run: () => void): void {
    this.say(text, { label: 'Undo', run });
  }
}
