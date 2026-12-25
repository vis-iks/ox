import { Component, ElementRef, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxPanZoom, PanZoomController } from 'optimus-ext/pan-zoom';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { CanvasCard } from './canvas-card';
import { type Arrow, type CanvasFile, type Card, type CardColor, type CardSide, readCanvas, targetOf, writeCanvas } from './canvas-file';
import { CARD_COLORS, type Point, SIDES, across, addCard, boundsOf, cardAt, carried, changeArrow, changeCard, curve, freePlace, hueOf, moveCards, nearestSide, onGrid, pointAt, removeAll, resizeCard } from './canvas-model';
import { Desk } from './desk';
import { Follow } from './follow';
import { Links } from './links';
import type { VaultFile } from './model';
import { newId } from './panes';
import { iconOf, pathOf, titleOf } from './paths';
import { Vault } from './vault';
import { count } from './words';

/**
 * A canvas: cards with words, notes and pictures, with arrows between them, as large as you like. Drag a card to move
 * it, drag from a side to draw an arrow, and press twice on an empty place to write. It is kept as JSON Canvas.
 */
@Component({
  selector: 'ox-notes-canvas',
  imports: [Button, CanvasCard, Follow, OxCommandPalette, OxEmptyState, OxFocusBack, OxPanZoom, OxPanZoomMinimap, Popover, Tooltip],
  template: `
    <ox-pan-zoom #surface [panZoom]="view" [minZoom]="0.15" [maxZoom]="2" [readableZoom]="0.35" panIgnore=".card, .arrow, .label, input" [ariaLabel]="'Canvas ' + title()" focusable (onSurfaceClick)="pick(null)" (dblclick)="writeAt($event)" (keydown)="keys($event)" [oxNotesFollow]="file().id">
      <svg class="arrows" width="1" height="1" aria-hidden="true">
        <defs><marker id="ox-notes-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="context-stroke" /></marker></defs>
        @for (own of arrows(); track own.arrow.id) {
          <g class="arrow" [class.picked]="picked().has(own.arrow.id)" [style.--hue]="own.hue" (pointerdown)="$event.stopPropagation(); pick(own.arrow.id, $event.shiftKey)">
            <path class="wide" [attr.d]="own.path" /><path class="thin" [attr.d]="own.path" [attr.marker-end]="own.arrow.toEnd === 'none' ? null : 'url(#ox-notes-arrow)'" />
          </g>
        }
        @if (drawing(); as path) { <path class="thin new" [attr.d]="path" marker-end="url(#ox-notes-arrow)" /> }
      </svg>
      @for (card of canvas().nodes; track card.id) {
        <div class="card {{ card.type }}" tabindex="0" role="group" [attr.aria-label]="named(card)" [class.picked]="picked().has(card.id)" [style.--hue]="hueOf(card.color)" [class.colored]="!!card.color" [style.left.px]="card.x" [style.top.px]="card.y" [style.width.px]="card.width" [style.height.px]="card.height" (pointerdown)="grab($event, card)" (focus)="picked().has(card.id) || pick(card.id)" (dblclick)="$event.stopPropagation(); edit(card)">
          <ox-notes-card [card]="card" [editing]="editing() === card.id" (onText)="say(card, $event)" />
          @for (side of sides; track side) { <span class="knob {{ side }}" (pointerdown)="draw($event, card, side)"></span> }
          <span class="size" (pointerdown)="resize($event, card)"></span>
        </div>
      }
      @for (own of arrows(); track own.arrow.id) {
        @if (naming() === own.arrow.id) { <input #name class="label" [style.left.px]="own.middle.x" [style.top.px]="own.middle.y" [value]="own.arrow.label ?? ''" aria-label="Words on the arrow" (blur)="label(own.arrow, name.value)" (keydown.enter)="name.blur()" (keydown.escape)="name.blur(); $event.stopPropagation()" /> }
        @else if (own.arrow.label) { <span class="label" [style.left.px]="own.middle.x" [style.top.px]="own.middle.y" (pointerdown)="$event.stopPropagation(); pick(own.arrow.id)" (dblclick)="$event.stopPropagation(); rename(own.arrow)">{{ own.arrow.label }}</span> }
      }
      @if (!canvas().nodes.length) { <div oxPanZoomFixed class="empty"><ox-empty-state title="An empty canvas" text="Press twice anywhere to write a card, or put notes and pictures on it with the buttons below." icon="pi pi-objects-column" /></div> }
      @if (view.size().width > 736) { <ox-pan-zoom-minimap [items]="canvas().nodes" /> }
    </ox-pan-zoom>

    <div class="tools" role="toolbar" aria-label="Canvas">
      @if (picked().size) {
        @if (one(); as card) { @if (card.type !== 'file') { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [ariaLabel]="card.type === 'group' ? 'Rename the group' : 'Write'" pTooltip="Write, Enter" tooltipPosition="top" (onClick)="edit(card)" /> } @else { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-external-link" ariaLabel="Open the file" pTooltip="Open, Enter" tooltipPosition="top" (onClick)="edit(card)" /> } }
        @if (arrow(); as own) {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" ariaLabel="Words on the arrow" pTooltip="Words, Enter" tooltipPosition="top" (onClick)="rename(own)" />
          <p-button size="small" severity="secondary" [text]="true" [icon]="own.toEnd === 'none' ? 'pi pi-arrow-right' : 'pi pi-minus'" [ariaLabel]="own.toEnd === 'none' ? 'Give it a point' : 'A line without a point'" (onClick)="change(changeArrow(canvas(), own.id, { toEnd: own.toEnd === 'none' ? 'arrow' : 'none' }))" />
        }
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-palette" ariaLabel="Colour" pTooltip="Colour" tooltipPosition="top" (onClick)="palette.toggle($event)" />
        <p-popover #palette appendTo="body"><div class="colors" role="group" aria-label="Colour" style="display: flex; gap: 0.5rem">
          @for (color of colors; track color.value) { <button type="button" [attr.aria-label]="color.label" [style.background]="hueOf(color.value)" style="width: 1.5rem; height: 1.5rem; border: 0 none; border-radius: 50%; cursor: pointer" (click)="paint(color.value); palette.hide()"></button> }
          <button type="button" aria-label="No colour" style="display: grid; place-items: center; width: 1.5rem; height: 1.5rem; padding: 0; border: 1px solid var(--p-content-border-color); border-radius: 50%; background: transparent; color: var(--p-text-muted-color); cursor: pointer" (click)="paint(); palette.hide()"><i class="pi pi-times" style="font-size: 0.75rem" aria-hidden="true"></i></button>
        </div></p-popover>
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" pTooltip="Delete" tooltipPosition="top" (onClick)="remove()" />
        <span class="rule" aria-hidden="true"></span>
      }
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-align-left" ariaLabel="New card" pTooltip="New card" tooltipPosition="top" (onClick)="write()" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-file" ariaLabel="A note or picture" pTooltip="A note or picture" tooltipPosition="top" (onClick)="choosing.set(true)" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-stop" [ariaLabel]="picked().size > 1 ? 'Group what is selected' : 'New group'" [pTooltip]="picked().size > 1 ? 'Group what is selected' : 'New group'" tooltipPosition="top" (onClick)="group()" />
      <span class="rule" aria-hidden="true"></span>
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" ariaLabel="Undo" pTooltip="Undo" tooltipPosition="top" [disabled]="!past().length" (onClick)="undo()" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-refresh" ariaLabel="Redo" pTooltip="Redo" tooltipPosition="top" [disabled]="!next().length" (onClick)="redo()" />
    </div>
    <ox-command-palette placeholder="Which note or picture" [(visible)]="choosing" [groups]="files()" (onPick)="put($event.item.id)" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: hidden; }
    p-popover { display: contents; }
    ox-pan-zoom { width: 100%; height: 100%; background-image: radial-gradient(color-mix(in srgb, var(--p-text-muted-color), transparent 72%) 1px, transparent 1px); background-size: 1.25rem 1.25rem; }
    .arrows { position: absolute; overflow: visible; }
    path { fill: none; stroke: var(--hue, var(--p-text-muted-color)); stroke-width: 2; }
    marker path { fill: context-stroke; stroke: none; }
    .arrow { cursor: pointer; }
    .wide { stroke: transparent; stroke-width: 16; }
    .arrow:hover .thin { stroke-width: 3; }
    .arrow.picked .thin, .new { stroke: var(--p-primary-color); stroke-width: 3; }
    .card { position: absolute; box-sizing: border-box; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: 0 1px 2px color-mix(in srgb, var(--p-surface-950), transparent 92%); cursor: grab; touch-action: none; }
    .card.colored { border-color: color-mix(in srgb, var(--hue), transparent 35%); background: color-mix(in srgb, var(--hue) 7%, var(--p-content-background)); }
    .card.group { z-index: -1; border-style: dashed; background: color-mix(in srgb, var(--hue, var(--p-text-muted-color)), transparent 94%); box-shadow: none; }
    .card ox-notes-card { overflow: clip; border-radius: inherit; }
    .card.group ox-notes-card { overflow: visible; }
    .card.picked { border-color: var(--p-primary-color); box-shadow: 0 0 0 1px var(--p-primary-color); }
    .card:focus { outline: 0 none; }
    .card:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 3px; }
    .knob { position: absolute; z-index: 1; width: 0.75rem; height: 0.75rem; border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-primary-color); opacity: 0; cursor: crosshair; touch-action: none; }
    .knob::after { position: absolute; inset: -0.5rem; content: ''; }
    .card:is(:hover, .picked) > .knob { opacity: 1; }
    .knob.top { inset: -0.375rem auto auto calc(50% - 0.375rem); } .knob.bottom { inset: auto auto -0.375rem calc(50% - 0.375rem); }
    .knob.left { inset: calc(50% - 0.375rem) auto auto -0.375rem; } .knob.right { inset: calc(50% - 0.375rem) -0.375rem auto auto; }
    .size { position: absolute; inset: auto -0.375rem -0.375rem auto; width: 1.125rem; height: 1.125rem; cursor: nwse-resize; touch-action: none; }
    .label { position: absolute; z-index: 1; box-sizing: border-box; width: max-content; max-width: 12rem; padding: 0.0625rem 0.5rem; border-radius: var(--p-content-border-radius); background: var(--p-content-background); color: var(--p-text-color); font: inherit; font-size: 0.8125rem; line-height: 1.5; translate: -50% -50%; cursor: pointer; }
    input.label { width: 9rem; border: 1px solid var(--p-primary-color); outline: 0 none; text-align: center; cursor: text; }
    .empty { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
    .tools { position: absolute; inset-block-end: 0.75rem; inset-inline-start: 50%; z-index: 2; display: flex; align-items: center; gap: 0.125rem; max-width: calc(100% - 1.5rem); padding: 0.25rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); translate: -50%; overflow: auto; }
    .rule { flex: none; width: 1px; height: 1.25rem; margin-inline: 0.25rem; background: var(--p-content-border-color); }
    @container pane (max-width: 46rem) { .tools { inset-block-end: 4rem; } }
  `,
})
export class CanvasPage {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly desk = inject(Desk);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly file = input.required<VaultFile>();
  readonly active = input(true);

  protected readonly view = new PanZoomController();
  private readonly surface = viewChild.required('surface', { read: ElementRef<HTMLElement> });
  /** What is drawn: the file, or while you drag what it becomes. */
  protected readonly canvas = linkedSignal<CanvasFile>(() => readCanvas(this.file().text));
  protected readonly picked = signal<ReadonlySet<string>>(new Set());
  protected readonly editing = signal<string | null>(null);
  protected readonly naming = signal<string | null>(null);
  protected readonly choosing = signal(false);
  protected readonly drawing = signal('');
  /** The texts of the file before each change, for Undo, and those that were undone. */
  protected readonly past = signal<readonly string[]>([]);
  protected readonly next = signal<readonly string[]>([]);
  protected readonly sides = SIDES;
  protected readonly colors = CARD_COLORS;
  protected readonly hueOf = hueOf;
  protected readonly changeArrow = changeArrow;
  protected readonly title = computed(() => titleOf(this.file()));

  protected readonly arrows = computed(() => {
    const { nodes, edges } = this.canvas();
    const cards = new Map(nodes.map((card) => [card.id, card]));
    return edges.flatMap((arrow) => {
      const [from, to] = [cards.get(arrow.fromNode), cards.get(arrow.toNode)];
      return from && to ? [{ arrow, hue: hueOf(arrow.color), ...curve(pointAt(from, arrow.fromSide), arrow.fromSide, pointAt(to, arrow.toSide), arrow.toSide) }] : [];
    });
  });
  protected readonly one = computed(() => (this.picked().size === 1 ? this.canvas().nodes.find(({ id }) => this.picked().has(id)) : undefined));
  protected readonly arrow = computed(() => (this.picked().size === 1 ? this.canvas().edges.find(({ id }) => this.picked().has(id)) : undefined));
  protected readonly files = computed<readonly PaletteGroup[]>(() =>
    this.choosing() ? [{ id: 'files', label: 'Files', items: [...this.vault.files()].filter(({ id }) => id !== this.file().id).sort((a, b) => b.changed.localeCompare(a.changed)).map((file) => ({ id: file.id, label: file.name, detail: file.folder, icon: iconOf(file) })) }] : [],
  );

  constructor() {
    let fitted = '';
    effect(() => {
      const id = this.file().id;
      const { nodes } = this.canvas();
      if (fitted === id) return;
      fitted = id;
      untracked(() => this.view.setContent(boundsOf(nodes, 30), true));
    });
    effect(() => {
      // A card that is gone is not picked any more.
      const { nodes, edges } = this.canvas();
      const here = new Set([...nodes, ...edges].map(({ id }) => id));
      if ([...untracked(this.picked)].some((id) => !here.has(id))) this.picked.update((all) => new Set([...all].filter((id) => here.has(id))));
    });
  }

  protected named(card: Card): string {
    const arrows = this.canvas().edges.filter(({ fromNode, toNode }) => fromNode === card.id || toNode === card.id).length;
    const what = card.type === 'group' ? `Group ${card.label ?? ''}` : card.type === 'file' ? `Card with ${targetOf(card.file)}` : card.type === 'link' ? `Card with ${card.url}` : `Card: ${card.text.replace(/[*#[\]=`]/g, '').slice(0, 80)}`;
    return arrows ? `${what}, ${count(arrows, 'arrow')}` : what;
  }
  /** Keeps a change: it goes to the file, and Undo brings back what was there. */
  protected change(canvas: CanvasFile, before = this.file().text): void {
    const text = writeCanvas(canvas);
    this.canvas.set(canvas);
    if (text === before) return;
    this.past.update((all) => [...all.slice(-99), before]);
    this.next.set([]);
    this.vault.write(this.file().id, text);
  }
  protected undo(): void {
    this.swap(this.past, this.next);
  }
  protected redo(): void {
    this.swap(this.next, this.past);
  }
  private swap(from: typeof this.past, to: typeof this.past): void {
    const text = from().at(-1);
    if (text === undefined) return;
    to.update((all) => [...all, this.file().text]);
    from.update((all) => all.slice(0, -1));
    this.vault.write(this.file().id, text);
  }

  protected pick(id: string | null, more = false): void {
    if (!id) return this.picked.set(new Set());
    this.picked.update((all) => (!more ? new Set([id]) : all.has(id) ? new Set([...all].filter((own) => own !== id)) : new Set([...all, id])));
  }
  /** Where a pointer is on the canvas. */
  private at(event: { readonly clientX: number; readonly clientY: number }): Point {
    const box = this.surface().nativeElement.getBoundingClientRect();
    const { x, y, k } = this.view.view();
    return { x: (event.clientX - box.left - x) / k, y: (event.clientY - box.top - y) / k };
  }
  /** Follows the pointer from here until it is let go. */
  private drag(event: PointerEvent, move: (dx: number, dy: number, now: PointerEvent) => void, end: (moved: boolean, now: PointerEvent) => void): void {
    event.stopPropagation();
    const { k } = this.view.view();
    let moved = false;
    const stop = new AbortController();
    const go = (now: PointerEvent) => {
      const [dx, dy] = [now.clientX - event.clientX, now.clientY - event.clientY];
      moved ||= Math.hypot(dx, dy) > 3;
      if (moved) move(dx / k, dy / k, now);
    };
    document.addEventListener('pointermove', go, { signal: stop.signal });
    for (const kind of ['pointerup', 'pointercancel'] as const) document.addEventListener(kind, (now) => (stop.abort(), end(moved && kind === 'pointerup', now)), { signal: stop.signal });
  }

  protected grab(event: PointerEvent, card: Card): void {
    if (event.button || this.editing() === card.id || (event.target as Element).closest('a, button, .ox-rich-text-box')) return;
    if (event.shiftKey) {
      event.stopPropagation();
      event.preventDefault();
      return this.pick(card.id, true);
    }
    if (!this.picked().has(card.id)) this.pick(card.id);
    const before = this.canvas();
    const ids = carried(before, this.picked());
    this.drag(event, (dx, dy) => this.canvas.set(moveCards(before, ids, dx, dy)), (moved) => (moved ? this.change(this.canvas()) : this.canvas.set(before)));
  }
  protected resize(event: PointerEvent, card: Card): void {
    const before = this.canvas();
    this.drag(event, (dx, dy) => this.canvas.set(resizeCard(before, card.id, 'bottom right', dx, dy)), (moved) => (moved ? this.change(this.canvas()) : this.canvas.set(before)));
  }
  /** An arrow from a side to another card; let go on an empty place it makes a new card there. */
  protected draw(event: PointerEvent, card: Card, side: CardSide): void {
    const from = pointAt(card, side);
    const goal = (now: PointerEvent) => {
      const point = this.at(now);
      const over = cardAt(this.canvas(), point);
      return { point, over: over && over.id !== card.id && (over.type !== 'group' || card.type === 'group') ? over : undefined };
    };
    this.drag(event, (_x, _y, now) => {
      const { point, over } = goal(now);
      const to = over ? nearestSide(over, point) : across(side);
      this.drawing.set(curve(from, side, over ? pointAt(over, to) : point, to).path);
    }, (moved, now) => {
      this.drawing.set('');
      if (!moved) return;
      const { point, over } = goal(now);
      if (over) return this.change({ ...this.canvas(), edges: [...this.canvas().edges, { id: newId('arrow'), fromNode: card.id, fromSide: side, toNode: over.id, toSide: nearestSide(over, point) }] });
      const size = { width: 260, height: 100 };
      const place = { top: { x: point.x - size.width / 2, y: point.y - size.height }, bottom: { x: point.x - size.width / 2, y: point.y }, left: { x: point.x - size.width, y: point.y - size.height / 2 }, right: { x: point.x, y: point.y - size.height / 2 } }[side];
      const added: Card = { id: newId('card'), type: 'text', text: '', x: onGrid(place.x), y: onGrid(place.y), ...size };
      this.change({ nodes: [...this.canvas().nodes, added], edges: [...this.canvas().edges, { id: newId('arrow'), fromNode: card.id, fromSide: side, toNode: added.id, toSide: across(side) }] });
      this.pick(added.id);
      this.editing.set(added.id);
    });
  }

  protected writeAt(event: MouseEvent): void {
    if ((event.target as Element).closest('.card, .arrow, .label, button, ox-pan-zoom-minimap')) return;
    const { x, y } = this.at(event);
    this.write({ x: onGrid(x - 130), y: onGrid(y - 50) });
  }
  private middle(): Point {
    const { width, height } = this.surface().nativeElement.getBoundingClientRect();
    const { x, y, k } = this.view.view();
    return { x: (width / 2 - x) / k, y: (height / 2 - y) / k };
  }
  private add(card: Card): void {
    this.change(addCard(this.canvas(), card));
    this.pick(card.id);
    this.view.reveal(card);
  }
  protected write(place?: Point): void {
    const size = { width: 260, height: 100 };
    const card: Card = { id: newId('card'), type: 'text', text: '', ...size, ...(place ?? freePlace(this.canvas(), this.middle(), size)) };
    this.add(card);
    this.editing.set(card.id);
  }
  protected put(id: string): void {
    const file = this.vault.file(id)!;
    const size = file.kind === 'picture' ? { width: 400, height: 220 } : { width: 300, height: 260 };
    this.add({ id: newId('card'), type: 'file', file: pathOf(file) + (file.kind === 'note' ? '.md' : ''), ...size, ...freePlace(this.canvas(), this.middle(), size) });
  }
  /** Around what is selected, or an empty one. */
  protected group(): void {
    const cards = this.canvas().nodes.filter(({ id }) => this.picked().has(id));
    const size = { width: 400, height: 300 };
    const card: Card = { id: newId('card'), type: 'group', label: 'Group', ...(cards.length > 1 ? boundsOf(cards, 30) : { ...size, ...freePlace(this.canvas(), this.middle(), size) }) };
    this.add(card);
    this.editing.set(card.id);
  }
  protected edit(card: Card): void {
    if (card.type !== 'file') return this.editing.set(card.id);
    const id = this.links.find(targetOf(card.file));
    if (id) this.desk.openFile(id, 'tab');
  }
  protected say(card: Card, text: string): void {
    if (this.editing() !== card.id) return;
    this.editing.set(null);
    this.change(changeCard(this.canvas(), card.id, (own) => {
      if (own.type === 'group') return { ...own, label: text };
      if (own.type === 'link' || own.type === 'text') return /^https?:\/\/\S+$/.test(text) ? { ...own, type: 'link', url: text } as Card : ({ ...own, type: 'text', text } as Card);
      return own;
    }));
    this.focus(card.id);
  }
  protected rename(arrow: Arrow): void {
    this.naming.set(arrow.id);
    setTimeout(() => this.element.querySelector<HTMLInputElement>('input.label')?.select());
  }
  protected label(arrow: Arrow, label: string): void {
    if (this.naming() !== arrow.id) return;
    this.naming.set(null);
    this.change(changeArrow(this.canvas(), arrow.id, { label: label.trim() || undefined }));
  }
  protected paint(color?: CardColor): void {
    const { nodes, edges } = this.canvas();
    const ids = this.picked();
    this.change({ nodes: nodes.map((card) => (ids.has(card.id) ? { ...card, color } : card)), edges: edges.map((arrow) => (ids.has(arrow.id) ? { ...arrow, color } : arrow)) });
  }
  protected remove(): void {
    const before = this.file().text;
    const many = this.picked().size;
    this.change(removeAll(this.canvas(), this.picked()));
    this.pick(null);
    this.surface().nativeElement.focus({ preventScroll: true });
    this.desk.undoable(`${many > 1 ? `${many} are` : 'It is'} taken off the canvas`, () => this.change(readCanvas(before)));
  }
  private focus(id: string): void {
    const at = this.canvas().nodes.findIndex((card) => card.id === id);
    setTimeout(() => this.element.querySelectorAll<HTMLElement>('.card')[at]?.focus({ preventScroll: true }));
  }

  protected keys(event: KeyboardEvent): void {
    if (isTypingTarget(event.target)) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    const way = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key];
    if (mod && key === 'z') event.shiftKey ? this.redo() : this.undo();
    else if (mod && key === 'y') this.redo();
    else if (mod && key === 'a') this.picked.set(new Set(this.canvas().nodes.map(({ id }) => id)));
    else if (mod || event.altKey) return;
    else if ((key === 'delete' || key === 'backspace') && this.picked().size) this.remove();
    else if (key === 'enter' && this.one()) this.edit(this.one()!);
    else if (key === 'enter' && this.arrow()) this.rename(this.arrow()!);
    else if (key === 'escape' && this.picked().size) this.pick(null);
    else if (way && this.picked().size) this.change(moveCards(this.canvas(), carried(this.canvas(), this.picked()), way[0] * (event.shiftKey ? 50 : 10), way[1] * (event.shiftKey ? 50 : 10)));
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
}
