import { Injectable, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import { Boards } from './boards';
import { type Change, changesBetween } from './changes';
import { Clock } from './clock';
import { MARKS } from './data';
import { Desk } from './desk';
import { bottomOf, put, roomFor, settle } from './grid';
import { panel as makePanel, panelsOf, query, section, spot } from './make';
import type { Board, Mark, MarkKind, Panel, PanelKind, Place, Section, Spot, Variable } from './model';
import type { Values } from './reckon';
import { ALL, allValues } from './variables';
import { newId } from './words';

const SIZES: Readonly<Record<PanelKind, readonly [w: number, h: number]>> = { lines: [12, 8], number: [6, 4], gauge: [6, 7], bars: [8, 6], table: [12, 8], heat: [12, 8], states: [12, 8], logs: [12, 9], text: [8, 5], alerts: [9, 8] };

const ALL_KINDS: readonly MarkKind[] = ['deploy', 'incident', 'note'];

/** The dashboard on the screen: a copy that you change, until you save it or throw the changes away. */
@Injectable()
export class Current {
  private readonly boards = inject(Boards);
  private readonly clock = inject(Clock);
  private readonly desk = inject(Desk);
  readonly id = computed(() => this.desk.place().board ?? null);
  /** As it was saved last. */
  readonly saved = computed<Board | null>(() => this.boards.get(this.id()) ?? null);
  readonly board = linkedSignal<Board | null>(() => this.saved());
  readonly editing = linkedSignal<string | null, boolean>({ source: this.id, computation: () => false });
  /** What is picked at the top, by variable. */
  readonly picked = linkedSignal<string | null, Values>({ source: this.id, computation: () => ({}) });
  /** What every variable stands for now. */
  readonly values = computed<Values>(() => (this.board() ? allValues(this.board()!, this.picked()) : {}), { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  readonly changes = computed<readonly Change[]>(() => (this.board() && this.saved() && this.board() !== this.saved() ? changesBetween(this.saved()!, this.board()!) : []));
  readonly dirty = computed(() => this.changes().length > 0);
  /** Rows that were folded or opened while looking: that changes nothing for the others. */
  private readonly folds = linkedSignal<string | null, Readonly<Record<string, boolean>>>({ source: this.id, computation: () => ({}) });
  readonly allMarks = signal<readonly Mark[]>(MARKS);
  /** The kinds of marks that are drawn. Somebody who only looks can switch them off for themselves. */
  readonly kinds = linkedSignal<readonly MarkKind[]>(() => this.board()?.marks ?? ALL_KINDS);
  readonly marks = computed(() => this.allMarks().filter(({ kind, board }) => this.kinds().includes(kind) && (!board || board === this.id())));

  readonly saving = signal(false);
  readonly setting = signal<'general' | 'variables' | 'file' | null>(null);
  readonly history = signal(false);
  /** The panel, or `''` for the whole dashboard, that is about to be shared. */
  readonly sharing = signal<string | null>(null);
  /** The panel whose numbers are shown in a table. */
  readonly behind = signal<string | null>(null);
  /** The moment that gets a mark. */
  readonly marking = signal<Partial<Mark> | null>(null);

  constructor() {
    this.desk.holds = (to: Place) => untracked(() => this.dirty() && to.board !== this.id());
  }

  panel(id: string | null | undefined): Panel | undefined {
    return this.board() ? panelsOf(this.board()!).find((own) => own.id === id) : undefined;
  }
  isFolded({ id, folded, title }: Section): boolean {
    return !!title && (this.folds()[id] ?? folded);
  }
  /** While you change the dashboard this is saved with it, otherwise only you see it. */
  fold(id: string, folded: boolean): void {
    this.folds.update((all) => ({ ...all, [id]: folded }));
    if (this.editing()) this.section(id, { folded });
  }
  pick(name: string, values: readonly string[]): void {
    this.picked.update((all) => ({ ...all, [name]: values }));
  }

  change(patch: Partial<Board>): void {
    this.board.update((own) => own && { ...own, ...patch });
  }
  private sections(change: (all: readonly Section[]) => readonly Section[]): void {
    this.board.update((own) => own && { ...own, sections: change(own.sections) });
  }
  section(id: string, patch: Partial<Section>): void {
    this.sections((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** Puts a changed panel back in its place. */
  setPanel(panel: Panel): void {
    this.sections((all) => all.map((own) => ({ ...own, panels: own.panels.map((one) => (one.id === panel.id ? panel : one)) })));
  }
  rowOf(panel: string): Section | undefined {
    return this.board()?.sections.find(({ panels }) => panels.some(({ id }) => id === panel));
  }
  /** Moves or resizes a panel, within its row or to another one. */
  place(id: string, row: string, to: Spot): void {
    const own = this.panel(id);
    if (!own) return;
    this.sections((all) => all.map((section) => {
      if (section.id === row) return { ...section, panels: put(section.panels.some((one) => one.id === id) ? section.panels : [...section.panels, own], id, to) };
      return section.panels.some((one) => one.id === id) ? { ...section, panels: settle(section.panels.filter((one) => one.id !== id)) } : section;
    }));
  }
  toRow(id: string, row: string): void {
    const { w, h } = this.panel(id)!.spot;
    this.place(id, row, spot(0, bottomOf(this.board()!.sections.find((own) => own.id === row)!.panels), w, h));
  }

  /** Adds a panel at the end of the last row that is open, and gives back which one it is. */
  addPanel(kind: PanelKind, row?: string): string {
    const id = newId('panel');
    const { sections, variables } = this.board()!;
    const into = sections.find((own) => own.id === row) ?? sections.filter((own) => !this.isFolded(own)).at(-1) ?? sections[0];
    const [w, h] = SIZES[kind];
    const service = variables.some(({ name }) => name === 'service') ? '{service=~"$service"}' : '';
    const own = makePanel(id, kind, 'New panel', roomFor(into?.panels ?? [], w, h), ['text', 'alerts'].includes(kind) ? [] : [query(kind === 'logs' ? service || '{level=~"warn|error"}' : kind === 'heat' ? `sum by (le) (increase(http_request_duration_seconds_bucket${service}[$__interval]))` : kind === 'states' ? 'service_health' : `sum by (service) (rate(http_requests_total${service}[$__interval]))`, kind === 'logs' || kind === 'heat' ? '' : '{{service}}')], { html: kind === 'text' ? '<p>Write something here.</p>' : '', options: { unit: kind === 'heat' ? 'seconds' : kind === 'states' ? 'plain' : 'perSecond' } });
    if (into) this.section(into.id, { panels: [...into.panels, own] });
    else this.change({ sections: [section(newId('row'), '', [own])] });
    return id;
  }
  copyPanel(id: string): string {
    const own = this.panel(id)!;
    const row = this.rowOf(id)!;
    const copy = { ...own, id: newId('panel'), title: own.title, spot: roomFor(row.panels, own.spot.w, own.spot.h) };
    this.section(row.id, { panels: [...row.panels, copy] });
    return copy.id;
  }
  removePanel(id: string): void {
    const before = this.board();
    const own = this.panel(id)!;
    this.sections((all) => all.map((one) => (one.panels.some((panel) => panel.id === id) ? { ...one, panels: settle(one.panels.filter((panel) => panel.id !== id)) } : one)));
    this.desk.undoable(`${own.title || 'The panel'} is gone`, () => this.board.set(before));
  }
  addRow(): string {
    const id = newId('row');
    this.sections((all) => [...all, section(id, 'New row', [])]);
    return id;
  }
  moveRow(id: string, by: number): void {
    this.sections((all) => {
      const from = all.findIndex((own) => own.id === id);
      const to = Math.min(all.length - 1, Math.max(0, from + by));
      const rest = all.filter((own) => own.id !== id);
      return [...rest.slice(0, to), all[from], ...rest.slice(to)];
    });
  }
  /** Takes a row away, with its panels or without: then they go to the row above. */
  removeRow(id: string, panels: boolean): void {
    const before = this.board();
    const all = before!.sections;
    const at = all.findIndex((own) => own.id === id);
    const own = all[at];
    const next = all.filter((one) => one.id !== id);
    if (!panels && own.panels.length) {
      const to = at ? all[at - 1] : all[1];
      const lower = to ? bottomOf(to.panels) : 0;
      const moved = own.panels.map((panel) => ({ ...panel, spot: { ...panel.spot, y: panel.spot.y + lower } }));
      this.change({ sections: to ? next.map((one) => (one.id === to.id ? { ...one, panels: settle([...one.panels, ...moved]) } : one)) : [{ ...own, title: '' }] });
    } else this.change({ sections: next });
    this.desk.undoable(`${own.title || 'The row'} is gone`, () => this.board.set(before));
  }

  setVariable(before: string | null, own: Variable): void {
    const { variables } = this.board()!;
    this.change({ variables: before === null ? [...variables, own] : variables.map((one) => (one.name === before ? own : one)) });
    if (before) this.picked.update(({ [before]: _, ...rest }) => rest);
  }
  toggleMarks(kind: MarkKind): void {
    const next = ALL_KINDS.filter((own) => this.kinds().includes(own) !== (own === kind));
    if (this.editing()) this.change({ marks: next });
    else this.kinds.set(next);
  }
  addMark(own: Omit<Mark, 'id' | 'by'>): void {
    const undo = this.allMarks();
    this.allMarks.update((all) => [...all, { ...own, id: newId('mark'), by: this.desk.viewer() }]);
    this.desk.undoable('The mark is on every chart', () => this.allMarks.set(undo));
  }
  removeMark(id: string): void {
    const undo = this.allMarks();
    this.allMarks.update((all) => all.filter((own) => own.id !== id));
    this.desk.undoable('The mark is gone', () => this.allMarks.set(undo));
  }

  /** Keeps the changes, if wanted with the time and the values that are on the screen now. */
  save(note: string, { time = false, values = false } = {}): void {
    const own = this.board()!;
    const { from, to } = this.clock.range();
    const [range, refresh, picked] = [this.clock.range(), this.clock.refresh(), this.picked()];
    this.boards.save({
      ...own,
      ...(time ? { from, to, refresh } : {}),
      ...(values ? { variables: own.variables.map((one) => ({ ...one, value: picked[one.name] ?? one.value })) } : {}),
    }, note.trim());
    this.clock.range.set(range);
    this.saving.set(false);
    this.editing.set(false);
    this.desk.say(`${own.title} is saved`);
  }
  /** Back to what was saved. */
  discard(): void {
    const before = this.board();
    const had = this.dirty();
    this.board.set(this.saved());
    this.editing.set(false);
    if (had) this.desk.undoable('Your changes are thrown away', () => { this.board.set(before); this.editing.set(true); });
  }
  /** Whether a variable shows everything there is. */
  isAll({ name, value }: Variable): boolean {
    return (this.picked()[name] ?? value).includes(ALL);
  }
}
