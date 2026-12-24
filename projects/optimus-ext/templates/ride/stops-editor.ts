import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import type { MapPlace } from 'optimus-ext/geo';
import { OxMapSearch } from 'optimus-ext/map-search';
import { OxReorderList, applyReorder } from 'optimus-ext/reorder-list';
import { Account } from './account';
import { type Place, type RideStop } from './data';
import { LOOK } from './look';

const asResult = ({ id, name, address, icon, position }: Place): MapPlace => ({ id, title: name, subtitle: address, icon, position });

/** The stops of a ride, from pick-up to destination: search each, drag them in order, add one or take one out. */
@Component({
  selector: 'ox-ride-stops',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, OxMapSearch, OxReorderList],
  template: `
    <div class="list" cdkDropList [oxReorderList]="ids()" (onReorder)="stops.set(reorder(stops(), $event))">
      @for (stop of stops(); track stop.id; let first = $first; let last = $last) {
        <div class="stop" cdkDrag cdkDragLockAxis="y" [cdkDragDisabled]="first && fixedStart()" [attr.data-reorder-label]="stop.name || label(first, last)">
          <i cdkDragHandle class="mark" [class.last]="last && !first" [class.first]="first" aria-hidden="true"></i>
          <ox-map-search
            [ariaLabel]="label(first, last)" [placeholder]="label(first, last)" [value]="stop.name" [results]="found()" [recent]="known()" [flyOnSelect]="false"
            (onSearch)="search($event)" (onSelect)="pick(stop.id, $event)" (onClear)="clear(stop.id)" [inert]="first && fixedStart()" [class.fixed]="first && fixedStart()"
          />
          @if (stops().length > 2 && !(first && fixedStart())) {
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-minus-circle" [ariaLabel]="'Remove ' + (stop.name || label(first, last))" (onClick)="remove(stop.id)" />
          } @else if (!fixedStart() && first && stops().length === 2) {
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-sort-alt" ariaLabel="The other way around" (onClick)="stops.set([stops()[1], stops()[0]])" />
          } @else if (stops().length > 1) {
            <span class="gap"></span>
          }
        </div>
      }
    </div>
    @if (stops().length < most()) {
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a stop" (onClick)="add()" />
    }
  `,
  styles: [LOOK, `
    :host { gap: 0.25rem; }
    .list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .stop { display: flex; align-items: center; gap: 0.25rem; background: var(--p-content-background); }
    ox-map-search { flex: 1; min-width: 0; }
    .fixed { opacity: 0.7; }
    .mark { flex: none; display: grid; width: 1.75rem; height: 2.5rem; place-items: center; cursor: grab; }
    .mark::before { width: 0.625rem; height: 0.625rem; box-sizing: border-box; border: 2px solid var(--p-text-color); border-radius: 50%; content: ''; }
    .mark.last::before { border-color: var(--p-primary-color); border-radius: 2px; background: var(--p-primary-color); }
    .gap { flex: none; width: 2rem; }
    ::ng-deep .cdk-drag-preview { border-radius: var(--p-content-border-radius); box-shadow: var(--p-overlay-popover-shadow); }
    ::ng-deep .cdk-drag-placeholder { opacity: 0.4; }
  `],
})
export class StopsEditor {
  private readonly account = inject(Account);
  readonly stops = model.required<readonly RideStop[]>();
  readonly most = input(5);
  /** On the way: the first stop stays as it is. */
  readonly fixedStart = input(false);
  readonly onPick = output<{ readonly id: string; readonly place: Pick<Place, 'name' | 'position'> }>();
  protected readonly reorder = applyReorder;
  protected readonly ids = computed(() => this.stops().map((stop) => stop.id));
  protected readonly found = signal<readonly MapPlace[]>([]);
  protected readonly known = computed(() => [...this.account.saved(), ...this.account.recent()].slice(0, 7).map(asResult));

  protected label(first: boolean, last: boolean): string {
    return first ? 'Pick-up' : last ? 'Where to?' : 'Stop on the way';
  }

  protected search(text: string): void {
    this.found.set(this.account.matches(text).map(asResult));
  }

  protected pick(id: string, place: MapPlace): void {
    const own = { name: place.title, position: place.position };
    this.stops.update((stops) => stops.map((stop) => (stop.id === id ? { ...stop, ...own } : stop)));
    this.onPick.emit({ id, place: own });
  }

  protected clear(id: string): void {
    this.stops.update((stops) => stops.map((stop) => (stop.id === id ? { ...stop, name: '', position: null } : stop)));
  }

  protected remove(id: string): void {
    this.stops.update((stops) => stops.filter((stop) => stop.id !== id));
  }

  protected add(): void {
    this.stops.update((stops) => [...stops.slice(0, -1), { id: `via-${Date.now()}`, name: '', position: null }, stops.at(-1)!]);
  }
}
