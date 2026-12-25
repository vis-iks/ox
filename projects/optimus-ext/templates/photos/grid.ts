import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, type TemplateRef, ViewContainerRef, afterRenderEffect, booleanAttribute, computed, contentChild, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import { OxJustifiedGrid, type JustifiedGrouping, entriesBetween } from 'optimus-ext/justified-grid';
import { Desk } from './desk';
import { Library, type Tile, tileOf } from './library';
import type { Photo } from './model';
import { PhotoTile, labelOf } from './parts';
import { Picked } from './picked';
import { Sweep } from './sweep';
import { count, listed } from './words';

/** Puts a template inside an element that another component drew. It stays part of this page and changes with it. */
function place(view: ViewContainerRef, template: TemplateRef<unknown>, into: HTMLElement, first: boolean): void {
  const nodes = view.createEmbeddedView(template).rootNodes as Node[];
  if (first) into.prepend(...nodes);
  else into.append(...nodes);
}

/**
 * Photos in rows, everywhere on this page: picking one by one, a day, a range or by dragging, opening the viewer, and where
 * a day was. What stands above the photos (`<ng-template #head>`) scrolls along with them.
 */
@Component({
  selector: 'ox-photos-grid',
  imports: [NgTemplateOutlet, OxJustifiedGrid, PhotoTile, Sweep],
  template: `
    <ox-justified-grid #grid [oxPhotosSweep]="grid" [sweepIds]="ids()" [sweepPicked]="own()" [sweepOff]="!selectable()" (swept)="pick($event)"
      [items]="tiles()" [groupBy]="groupBy()" [rowHeight]="rowHeight()" [gap]="gap()" [selectable]="selectable()" [selectedIds]="own()" (selectedIdsChange)="pick($event)"
      [labelFor]="label" [ariaLabel]="name()" (open)="show($event)" [class.bare]="bare()" [class.flow]="flow()">
      <ng-template #tile let-item>
        <ox-photos-tile [photo]="item.photo" [stack]="stacks() ? stack(item.photo) : 0">@if (over(); as more) { <ng-container *ngTemplateOutlet="more; context: { $implicit: item.photo }" /> }</ox-photos-tile>
      </ng-template>
    </ox-justified-grid>
    <ng-template #top><div class="top">@if (head(); as own) { <ng-container *ngTemplateOutlet="own" /> }@if (!photos().length) { <ng-content select="[empty]" /> }</div></ng-template>
    <ng-template #spots><div class="spots">@for (day of days(); track day.key) { <button type="button" [style.transform]="'translateY(' + day.y + 'px)'" [style.height.px]="day.height" [attr.aria-label]="'Search ' + day.first" (click)="desk.search(day.first)"><i class="pi pi-map-marker" aria-hidden="true"></i><span>{{ day.text }}</span></button> }</div></ng-template>
  `,
  styles: `
    :host { position: relative; display: block; min-width: 0; min-height: 0; }
    ox-justified-grid { height: 100%; box-sizing: border-box; padding: 0 1.5rem 5rem; user-select: none; }
    /* A bar of its own runs beside it. */
    ox-justified-grid.bare { padding-inline-end: 0.25rem; scrollbar-width: none; scrollbar-gutter: auto; }
    ox-justified-grid.flow { height: auto; padding: 0; overflow: visible; scrollbar-gutter: auto; }
    .top { user-select: text; }
    .spots { position: absolute; inset: 0; overflow: clip; pointer-events: none; }
    .spots button { position: absolute; inset: 0 0 auto auto; display: inline-flex; align-items: flex-end; gap: 0.25rem; box-sizing: border-box; max-width: calc(100% - 11rem); padding: 0 0.125rem 0.5rem; border: 0; background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; line-height: 1.25rem; cursor: pointer; pointer-events: auto; }
    .spots span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .spots i { font-size: 0.75rem; line-height: 1.25rem; }
    .spots button:hover { color: var(--p-primary-color); }
    .spots button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); }
    @media (max-width: 40rem) { ox-justified-grid:not(.flow) { padding-inline: 0.5rem; } ox-justified-grid.bare { padding-inline-end: 0.125rem; } }
  `,
})
export class PhotoGrid {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  private readonly picked = inject(Picked);
  private readonly view = inject(ViewContainerRef);
  readonly photos = input.required<readonly Photo[]>();
  readonly name = input('Photos');
  readonly groupBy = input<JustifiedGrouping>('day');
  readonly rowHeight = input(190);
  readonly gap = input(4);
  readonly selectable = input(true, { transform: booleanAttribute });
  /** Shows how many are under the top one of a stack. */
  readonly stacks = input(false, { transform: booleanAttribute });
  /** Without a scrollbar, for a page with its own. */
  readonly bare = input(false, { transform: booleanAttribute });
  /** As high as its photos, for a page that scrolls as a whole. Only for a few hundred photos: all of them are drawn. */
  readonly flow = input(false, { transform: booleanAttribute });
  /** What the viewer goes through, when that is more than these. */
  readonly among = input<readonly string[]>();
  /** Says beside each day where it was. */
  readonly where = input(false, { transform: booleanAttribute });
  readonly album = input<string>();
  /** Several grids on one page share what is picked. */
  readonly opened = output<Photo>();
  readonly head = contentChild<TemplateRef<unknown>>('head');
  /** Drawn on top of each photo; gets the photo. */
  readonly over = contentChild<TemplateRef<unknown>>('over');
  readonly grid = viewChild.required<OxJustifiedGrid<Tile>>('grid');
  private readonly element = viewChild.required('grid', { read: ElementRef<HTMLElement> });
  private readonly top = viewChild.required<TemplateRef<unknown>>('top');
  private readonly spots = viewChild.required<TemplateRef<unknown>>('spots');

  protected readonly tiles = computed(() => this.photos().map(tileOf));
  protected readonly ids = computed(() => this.photos().map(({ id }) => id));
  private readonly known = computed(() => new Set(this.ids()));
  protected readonly own = computed(() => this.picked.ids().filter((id) => this.known().has(id)));
  protected readonly label = (tile: Tile): string => labelOf(tile.photo) + (this.stacks() && this.stack(tile.photo) > 1 ? `, ${count(this.stack(tile.photo), 'photo')} in a stack` : '');
  /** The days on screen with the places they were spent. */
  protected readonly days = computed(() => {
    if (!this.where()) return [];
    const grid = this.grid();
    const photos = this.photos();
    const top = grid.scrollTop();
    return entriesBetween(grid.layout().headers, top - 600, top + grid.viewportHeight() + 600).filter(({ kind }) => kind === 'day').flatMap(({ key, y, height, from, to }) => {
      const towns = [...new Set(photos.slice(from, to).flatMap(({ spot }) => spot?.town ?? []))];
      return towns.length ? [{ key, y, height, first: towns[0], text: towns.length > 2 ? `${towns.slice(0, 2).join(', ')} and ${towns.length - 2} more` : listed(towns) }] : [];
    });
  });

  constructor() {
    let placed = false;
    afterRenderEffect(() => {
      const [host, top, spots] = [this.element().nativeElement as HTMLElement, this.top(), this.spots()];
      if (placed) return;
      placed = true;
      untracked(() => {
        place(this.view, top, host, true);
        place(this.view, spots, host.querySelector<HTMLElement>('.ox-justified-grid-content')!, false);
      });
    });
    // After the viewer closes, the photo it ended on is where the keyboard goes on.
    let last: string | undefined;
    let later: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => clearTimeout(later));
    effect(() => {
      const viewing = this.desk.viewing();
      if (viewing) last = this.known().has(viewing.id) ? viewing.id : last;
      else if (last) {
        const id = last;
        last = undefined;
        later = setTimeout(() => { this.grid().reveal(id); if (!this.desk.covered()) this.grid().focusActive(); });
      }
    });
  }

  protected stack(photo: Photo): number {
    return photo.stack ? (this.library.stacks().get(photo.stack)?.length ?? 0) : 0;
  }
  /** Keeps what is picked in another grid on the same page. */
  protected pick(ids: readonly string[]): void {
    this.picked.ids.update((all) => [...all.filter((id) => !this.known().has(id)), ...ids]);
  }
  protected show({ photo }: Tile): void {
    this.opened.emit(photo);
    this.desk.view(this.among() ?? this.ids(), photo.id, this.album());
  }
}
