import { Injectable, computed, inject, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Alerts } from './alerts';
import { Current } from './current';
import { Desk } from './desk';
import { Explorer } from './explorer';
import type { Shown } from './grid';
import type { Board, Panel, PanelKind, Rule } from './model';
import type { Values } from './reckon';
import { titled } from './variables';

const CHARTS: readonly string[] = ['lines', 'number', 'gauge', 'bars', 'table', 'heat', 'states'];

/** What you can do with a panel: in its menu, and with one key while the pointer or the focus is on it. */
@Injectable()
export class PanelActions {
  private readonly alerts = inject(Alerts);
  private readonly current = inject(Current);
  private readonly desk = inject(Desk);
  private readonly explorer = inject(Explorer);
  /** The panel that the pointer or the focus is on. */
  readonly over = signal<Shown | null>(null);
  /** The panel that gets another place by numbers. */
  readonly placing = signal<string | null>(null);

  /** The dashboard as it was before the panel that is being changed. */
  private readonly before = signal<Board | null>(null);

  /** The variables for this panel: one that repeats has only its own value. */
  valuesFor({ of }: Pick<Shown, 'of'>): Values {
    return of ? { ...this.current.values(), [of.variable]: [of.value] } : this.current.values();
  }
  titleOf(shown: Shown): string {
    return titled(shown.panel.title, this.valuesFor(shown)) || 'Panel';
  }

  full(shown: Shown): void {
    const { board, panel, view } = this.desk.place();
    this.desk.place.set(view === 'full' && panel === shown.key ? { page: 'boards', board } : { page: 'boards', board, panel: shown.key, view: 'full' });
  }
  edit(panel: string, before = this.current.board()): void {
    this.before.set(before);
    this.current.editing.set(true);
    this.desk.place.set({ page: 'boards', board: this.desk.place().board, panel, view: 'edit' });
  }
  /** A new panel, straight into the editor. */
  add(kind: PanelKind): void {
    const before = this.current.board();
    this.current.editing.set(true);
    this.edit(this.current.addPanel(kind), before);
  }
  /** Whether anything about the open panel is different from when it was opened. */
  readonly changed = computed(() => this.before() !== this.current.board());
  /** Back to the dashboard, with the panel as it was, or without the new one. */
  forget(): void {
    if (this.before()) this.current.board.set(this.before());
    this.close();
  }
  close(): void {
    this.desk.place.set({ page: 'boards', board: this.desk.place().board });
  }
  explore(shown: Shown): void {
    this.explorer.fromPanel(shown.panel, this.valuesFor(shown));
  }
  copy(id: string): void {
    const before = this.current.board();
    this.current.editing.set(true);
    const copy = this.current.copyPanel(id);
    this.desk.undoable(`${this.current.panel(copy)!.title || 'The panel'} is there twice`, () => this.current.board.set(before));
  }
  remove(id: string): void {
    this.current.editing.set(true);
    if (this.desk.place().panel) this.close();
    this.current.removePanel(id);
  }
  /** Begins a rule with the first question of a panel. */
  watch(shown: Shown): void {
    const { panel } = shown;
    const limit = panel.options.thresholds.at(-1)?.from;
    const query = panel.queries[0].text.replace(/\$__interval/g, '5m').replace(/\$\{?(\w+)\}?/g, (_, name: string) => this.valuesFor(shown)[name]?.join('|') ?? '');
    const rule: Partial<Rule> = { name: this.titleOf(shown), query, unit: panel.options.unit, ...(limit === undefined ? {} : { limit }), board: this.current.id() };
    this.alerts.editing.set(rule);
  }
  asks(panel: Panel): boolean {
    return CHARTS.includes(panel.kind) || panel.kind === 'logs';
  }

  itemsFor(shown: Shown): MenuItem[] {
    const { panel } = shown;
    const { view } = this.desk.place();
    const edits = this.desk.edits();
    const chart = CHARTS.includes(panel.kind);
    return [
      { label: view === 'full' ? 'Back to the dashboard' : 'Full screen', icon: view === 'full' ? 'pi pi-arrow-down-left-and-arrow-up-right-to-center' : 'pi pi-expand', command: () => this.full(shown) },
      ...(chart ? [{ label: 'Show the numbers', icon: 'pi pi-table', command: () => this.current.behind.set(shown.key) }] : []),
      ...(this.asks(panel) && edits ? [{ label: 'Explore', icon: 'pi pi-compass', command: () => this.explore(shown) }] : []),
      { label: 'Share', icon: 'pi pi-share-alt', command: () => this.current.sharing.set(shown.key) },
      ...(edits ? [
        { separator: true },
        { label: 'Edit', icon: 'pi pi-pencil', command: () => this.edit(panel.id) },
        { label: 'Copy', icon: 'pi pi-copy', command: () => this.copy(panel.id) },
        ...(view ? [] : [{ label: 'Place and size', icon: 'pi pi-arrows-alt', command: () => { this.current.editing.set(true); this.placing.set(panel.id); } }]),
        ...(chart ? [{ label: 'New alert rule', icon: 'pi pi-bell', command: () => this.watch(shown) }] : []),
        { separator: true },
        { label: 'Remove', icon: 'pi pi-trash', command: () => this.remove(panel.id) },
      ] : []),
    ];
  }
  /** Gives back whether the key did something. */
  key(key: string): boolean {
    const shown = this.over();
    if (!shown || !this.current.panel(shown.panel.id)) return false;
    const edits = this.desk.edits();
    if (key === 'v') this.full(shown);
    else if (key === 'i' && CHARTS.includes(shown.panel.kind)) this.current.behind.set(shown.key);
    else if (key === 'p') this.current.sharing.set(shown.key);
    else if (key === 'e' && edits) this.edit(shown.panel.id);
    else if (key === 'x' && edits && this.asks(shown.panel)) this.explore(shown);
    else return false;
    return true;
  }
}
