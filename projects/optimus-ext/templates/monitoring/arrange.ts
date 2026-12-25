import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Current } from './current';
import { COLUMNS, GAP, ROW, bounded, put, settle } from './grid';
import type { Panel, Section, Spot } from './model';

/** A panel that is being dragged or made larger. */
export interface Moving {
  readonly id: string;
  readonly way: 'move' | 'size';
  readonly panel: Panel;
  /** The row it came from and the one it is over. */
  readonly home: string;
  readonly row: string;
  readonly spot: Spot;
  /** How far the pointer is from the corner of the panel. */
  readonly grip: { readonly x: number; readonly y: number };
  /** Where the panel floats, from the place where it would land. */
  readonly float: { readonly x: number; readonly y: number };
}

/** Moving panels over the grid with the pointer. What is in the way makes room while you drag. */
@Injectable()
export class Arrange {
  private readonly current = inject(Current);
  readonly moving = signal<Moving | null>(null);
  /** The grids on the page, by the row they are of. */
  private readonly grids = new Map<string, HTMLElement>();
  private readonly last = signal<PointerEvent | null>(null);
  private readonly stop = signal<(() => void) | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop()?.());
  }

  add(row: string, grid: HTMLElement): () => void {
    this.grids.set(row, grid);
    return () => void this.grids.delete(row);
  }
  /** The panels of a row as they lie while you drag. */
  panelsOf({ id, panels }: Section): readonly Panel[] {
    const own = this.moving();
    if (!own || (own.row !== id && own.home !== id)) return panels;
    const others = panels.filter((panel) => panel.id !== own.id);
    return own.row === id ? put([...others, own.panel], own.id, own.spot) : settle(others);
  }

  start(event: PointerEvent, panel: Panel, row: string, way: Moving['way']): void {
    if (event.button !== 0 || this.moving()) return;
    const cell = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-panel]')!.getBoundingClientRect();
    event.preventDefault();
    const begin = { x: event.clientX, y: event.clientY };
    const move = (now: PointerEvent): void => {
      this.last.set(now);
      // A press that hardly moves is not a drag.
      if (!this.moving() && Math.hypot(now.clientX - begin.x, now.clientY - begin.y) < 4) return;
      if (!this.moving()) this.moving.set({ id: panel.id, way, panel, home: row, row, spot: panel.spot, grip: way === 'move' ? { x: begin.x - cell.left, y: begin.y - cell.top } : { x: cell.right - begin.x, y: cell.bottom - begin.y }, float: { x: 0, y: 0 } });
      this.follow(now.clientX, now.clientY);
    };
    const keys = (now: KeyboardEvent): void => { if (now.key === 'Escape') { now.preventDefault(); now.stopPropagation(); this.moving.set(null); this.stop()?.(); } };
    const up = (): void => {
      const own = this.moving();
      this.stop()?.();
      this.moving.set(null);
      if (own) this.current.place(own.id, own.row, own.spot);
    };
    // Near the edge the page scrolls along.
    const scroller = this.grids.get(row)!.closest<HTMLElement>('.page');
    const timer = setInterval(() => {
      const last = this.last();
      if (!scroller || !last || !this.moving()) return;
      const { top, bottom } = scroller.getBoundingClientRect();
      const by = last.clientY > bottom - 40 ? 14 : last.clientY < top + 40 ? -14 : 0;
      if (by) { scroller.scrollTop += by; this.follow(last.clientX, last.clientY); }
    }, 16);
    this.stop.set(() => {
      clearInterval(timer);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      removeEventListener('keydown', keys, true);
      this.stop.set(null);
      this.last.set(null);
    });
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    addEventListener('keydown', keys, true);
  }

  private follow(x: number, y: number): void {
    const own = this.moving()!;
    const [left, top] = own.way === 'move' ? [x - own.grip.x, y - own.grip.y] : [x + own.grip.x, y + own.grip.y];
    const row = own.way === 'size' ? own.row : ([...this.grids].find(([, grid]) => { const box = grid.getBoundingClientRect(); return y >= box.top - 24 && y <= box.bottom + 8; })?.[0] ?? own.row);
    const box = this.grids.get(row)!.getBoundingClientRect();
    const column = (box.width + GAP) / COLUMNS;
    const [atX, atY] = [(left - box.left) / column, (top - box.top) / (ROW + GAP)];
    const spot = bounded(own.way === 'move' ? { ...own.panel.spot, x: atX, y: atY } : { ...own.panel.spot, w: atX - own.panel.spot.x, h: atY - own.panel.spot.y });
    this.moving.set({ ...own, row, spot: own.way === 'size' ? { ...spot, x: own.panel.spot.x, w: Math.min(spot.w, COLUMNS - own.panel.spot.x) } : spot, float: own.way === 'move' ? { x: left - box.left - spot.x * column, y: top - box.top - this.landing(own, row, spot) * (ROW + GAP) } : { x: 0, y: 0 } });
  }
  /** The height at which it lands, once everything has settled. */
  private landing({ id, panel }: Moving, row: string, spot: Spot): number {
    const section = this.current.board()!.sections.find((own) => own.id === row)!;
    return put([...section.panels.filter((own) => own.id !== id), panel], id, spot).find((own) => own.id === id)!.spot.y;
  }

  /** The same with the keyboard: arrows move, with Shift they make it larger or smaller. */
  key(event: KeyboardEvent, panel: Panel, row: string): void {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    const [dx, dy] = step;
    const { x, y, w, h } = panel.spot;
    if (event.shiftKey) return this.current.place(panel.id, row, { x, y, w: Math.min(COLUMNS - x, w + dx), h: h + dy });
    const { sections } = this.current.board()!;
    const at = sections.findIndex(({ id }) => id === row);
    if (dy < 0 && y === 0) return at > 0 ? this.current.toRow(panel.id, sections[at - 1].id) : undefined;
    // Down is past what lies under it, because everything goes up as far as it can.
    const { panels } = sections[at];
    const next = panels.filter((own) => own.id !== panel.id && own.spot.x < x + w && x < own.spot.x + own.spot.w && (dy > 0 ? own.spot.y >= y + h : own.spot.y + own.spot.h <= y)).map((own) => own.spot);
    if (dy > 0 && !next.length) return sections[at + 1] ? this.current.place(panel.id, sections[at + 1].id, { x, y: 0, w, h }) : undefined;
    const to = dy > 0 ? Math.min(...next.map((own) => own.y + own.h)) : dy < 0 ? Math.max(0, ...next.map((own) => own.y)) : y;
    this.current.place(panel.id, row, { x: x + dx, y: dy ? to : y, w, h });
  }
}
