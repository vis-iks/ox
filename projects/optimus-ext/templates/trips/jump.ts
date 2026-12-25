import { Component, computed, inject } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { Atlas } from './atlas';
import { Desk } from './desk';
import { placeKind } from './kinds';
import type { TripPage } from './model';
import { Plan } from './plan';
import { type Phase, Trips } from './trips';
import { span } from './words';

/** The pages of a trip, and for which trips there is one. */
export const TABS: readonly { readonly id: TripPage; readonly name: string; readonly icon: string; readonly key: string; readonly for?: readonly Phase[] }[] = [
  { id: 'today', name: 'Today', icon: 'pi pi-sun', key: 't', for: ['now'] },
  { id: 'plan', name: 'Plan', icon: 'pi pi-map', key: 'p' },
  { id: 'bookings', name: 'Bookings', icon: 'pi pi-ticket', key: 'b' },
  { id: 'costs', name: 'Costs', icon: 'pi pi-wallet', key: 'c' },
  { id: 'lists', name: 'Lists', icon: 'pi pi-check-square', key: 'l' },
  { id: 'journal', name: 'Journal', icon: 'pi pi-book', key: 'j', for: ['now', 'past'] },
];
/** What the keyboard can do here; press `?` to see them. */
export const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Everywhere', keys: ['Mod', 'K'], label: 'Search or go to' },
  { group: 'Everywhere', keys: ['N'], label: 'New trip' },
  { group: 'Go to', keys: ['G', 'H'], label: 'Your trips' },
  { group: 'Go to', keys: ['G', 'G'], label: 'Guides' },
  ...TABS.map(({ name, key }) => ({ group: 'Go to', keys: ['G', key.toUpperCase()], label: name })),
  { group: 'In the plan', keys: ['←', '→'], label: 'The day before or after on the map' },
  { group: 'In the plan', keys: ['Alt', '↑ ↓'], label: 'Move the stop in focus, also to another day' },
  { group: 'In the plan', keys: ['/'], label: 'Add a place' },
  { group: 'In the plan', keys: ['Esc'], label: 'Close the card, then show the whole trip' },
];

/** The search over trips, places in the plan, pages and what you can do. */
@Component({
  selector: 'ox-trips-jump',
  imports: [OxCommandPalette],
  template: `<ox-command-palette placeholder="Search or go to" [(visible)]="desk.searching" [groups]="groups()" (onPick)="run($event.item.id)" />`,
})
export class JumpPalette {
  private readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.desk.searching()) return [];
    const trip = this.trips.current();
    const edit = this.trips.mayEdit();
    return [
      {
        id: 'do', label: 'Do', items: [
          ...(trip && edit ? [{ id: 'do:booking', label: 'Add a booking', icon: 'pi pi-ticket' }, { id: 'do:cost', label: 'Add a cost', icon: 'pi pi-wallet' }] : []),
          { id: 'do:trip', label: 'New trip', icon: 'pi pi-plus' },
          ...(trip ? [{ id: 'do:share', label: `Share ${trip.name}`, icon: 'pi pi-share-alt' }, { id: 'do:copy', label: `Copy ${trip.name}`, icon: 'pi pi-copy' }, { id: 'do:print', label: `Print ${trip.name}`, icon: 'pi pi-print' }] : []),
        ],
      },
      ...(trip ? [{ id: 'tabs', label: trip.name, items: TABS.filter((own) => !own.for || own.for.includes(this.trips.phase(trip))).map(({ id, name, icon }) => ({ id: `tab:${id}`, label: name, icon })) }] : []),
      { id: 'trips', label: 'Trips', items: [{ id: 'page:home', label: 'Your trips', icon: 'pi pi-home' }, { id: 'page:guides', label: 'Guides', icon: 'pi pi-compass' }, ...this.trips.all().map((own) => ({ id: `trip:${own.id}`, label: own.name, detail: own.from && own.to ? span(own.from, own.to) : 'An idea', icon: 'pi pi-map' }))] },
      ...(trip ? [{ id: 'stops', label: 'In the plan', items: this.plan.of(trip.id).map((stop) => ({ id: `stop:${stop.id}`, label: this.plan.titleOf(stop), detail: this.plan.whereWords(trip, stop.where), icon: stop.place ? placeKind(this.atlas.place(stop.place)?.kind ?? 'sight').icon : 'pi pi-pencil' })) }] : []),
    ];
  });

  protected run(id: string): void {
    const [way, value] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    const trip = this.trips.current();
    if (way === 'page') this.desk.place.set({ page: value as 'home' | 'guides' });
    else if (way === 'trip') this.desk.open(value);
    else if (value === 'trip') this.desk.trip.set({});
    else if (!trip) return;
    else if (way === 'tab') this.desk.open(trip.id, value as TripPage);
    else if (way === 'stop') {
      this.desk.open(trip.id);
      this.atlas.focus.set(this.plan.get(value)?.where ?? null);
      this.atlas.selected.set(value);
    } else if (value === 'booking') this.desk.booking.set({});
    else if (value === 'cost') this.desk.cost.set({});
    else if (value === 'share') this.desk.sharing.set(trip.id);
    else if (value === 'copy') this.desk.copying.set(trip.id);
    else this.desk.open(trip.id, 'paper');
  }
}

/** Whether a key is for the page, and not for a field, a list or a dialog. */
export function isForPage(event: KeyboardEvent): boolean {
  return !event.ctrlKey && !event.metaKey && !event.altKey && !event.defaultPrevented && !document.querySelector('.p-dialog-mask') && !isTypingTarget(event.target) && !(event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu], .maplibregl-map');
}
