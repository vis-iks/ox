import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { OX_CONTEXT_MENU_IMPORTS } from 'optimus-ext/context-menu';
import { formatDistance } from 'optimus-ext/geo';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { type PickerItem, OxItemPicker } from 'optimus-ext/item-picker';
import type { Spot } from './data';
import { openState } from './hours';
import { LOOK } from './look';
import { type SavedList, scoreOf } from './model';
import { Places } from './places';
import { Trip } from './trip';

/** Places as rows: a picture, the stars, whether it is open and how far it is. Right click for more. */
@Component({
  selector: 'ox-explore-spots',
  imports: [OX_CONTEXT_MENU_IMPORTS, OxInlineEdit, OxItemPicker],
  template: `
    <ul class="rows">
      @for (it of rows(); track it.id) {
        <li class="row" [class.on]="places.hovered() === it.id" [oxContextMenuTrigger]="menu" (contextmenu)="aim.set(it.spot)" (mouseenter)="places.hovered.set(it.id)" (mouseleave)="places.hovered.set(null)">
          <img [src]="it.photo" alt="" />
          <span class="text">
            <button type="button" class="main" [attr.data-ox-return-focus]="it.id" (click)="places.show(it.id)">{{ it.title }}</button>
            <span class="muted short">@if (it.count) {<i class="pi pi-star-fill star" aria-hidden="true"></i> {{ it.mean }} ({{ it.count }})} @else {No reviews yet}{{ it.euros }}</span>
            <span class="muted short"><span [class]="it.state.soon ? 'soon' : it.state.open ? 'open' : 'shut'">{{ it.state.text }}</span> · {{ it.distance }} · {{ it.kind }}</span>
            @if (list(); as list) {
              <ox-inline-edit class="over note" size="small" [ariaLabel]="'Note on ' + it.title" [value]="it.note" [class.muted]="!it.note" [display]="it.note || 'Add a note'" (onCommit)="note(list, it.id, $event)" />
            }
          </span>
          <ox-item-picker iconOnly multiple creatable [label]="'Save ' + it.title" [icon]="it.saved.length ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [items]="items()" [selected]="it.saved" (selectedChange)="places.keep(it.id, $event)" (onCreate)="places.keep(it.id, [...it.saved, places.addList($event)])" />
        </li>
      }
    </ul>
    <p-contextmenu #menu appendTo="body" [model]="actions()" (onHide)="aim.set(null)" />
  `,
  styles: [LOOK, `
    .row { align-items: flex-start; gap: 0.75rem; }
    img { width: 4.5rem; height: 4.5rem; border-radius: var(--p-content-border-radius); object-fit: cover; }
    .note { justify-self: start; max-width: 100%; margin-top: 0.125rem; font-size: 0.875rem; }
    ox-item-picker { margin: -0.25rem -0.25rem 0 0; }
  `],
})
export class SpotList {
  protected readonly places = inject(Places);
  private readonly trip = inject(Trip);
  readonly spots = input.required<readonly Spot[]>();
  /** The list they are in: rows then show your notes. */
  readonly list = input<SavedList | null>(null);
  protected readonly menu = viewChild.required(ContextMenu);
  /** The row the menu is of. */
  protected readonly aim = signal<Spot | null>(null);
  protected readonly items = computed<readonly PickerItem[]>(() => this.places.lists().map(({ id, name, icon }) => ({ id, label: name, icon })));
  protected readonly rows = computed(() => {
    const now = this.places.now();
    return this.spots().map((spot) => {
      const { mean, count } = scoreOf(spot.data);
      return {
        id: spot.id, spot, title: spot.title, kind: spot.data.kind, photo: spot.data.photos[0]?.src ?? '', mean: mean.toFixed(1), count: count ? count.toLocaleString('en') : '',
        euros: spot.data.price ? ` · ${'€'.repeat(spot.data.price)}` : '', state: openState(spot.data.hours, now), distance: formatDistance(this.places.away(spot)),
        note: this.list()?.places.find((own) => own.id === spot.id)?.note ?? '', saved: this.places.lists().filter((list) => list.places.some((own) => own.id === spot.id)).map((list) => list.id),
      };
    });
  });
  protected readonly actions = computed<MenuItem[]>(() => {
    const spot = this.aim();
    if (!spot) return [];
    const list = this.list();
    return [
      { label: 'Open', icon: 'pi pi-info-circle', command: () => this.places.show(spot.id) },
      { label: 'Directions to here', icon: 'pi pi-directions', command: () => this.trip.to(spot.title, spot.position) },
      { label: 'Add as a stop', icon: 'pi pi-plus', command: () => this.trip.via(spot.title, spot.position) },
      { label: 'Share', icon: 'pi pi-share-alt', command: () => this.places.share(spot.title, spot.address ?? '', `place/${spot.id}`) },
      ...(list ? [{ separator: true }, { label: `Take out of ${list.name}`, icon: 'pi pi-times', command: () => this.places.keep(spot.id, this.places.lists().filter((own) => own.id !== list.id && own.places.some((one) => one.id === spot.id)).map((own) => own.id)) }] : []),
    ];
  });

  protected note(list: SavedList, id: string, note: unknown): void {
    this.places.changeList(list.id, { places: list.places.map((own) => (own.id === id ? { ...own, note: String(note).trim() } : own)) });
  }
}
