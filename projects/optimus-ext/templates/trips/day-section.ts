import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { type ItineraryStop, OxItinerary, OxItineraryStop, OxItineraryWay } from 'optimus-ext/itinerary';
import { TransitModeIcon } from 'optimus-ext/transit-line';
import { Atlas } from './atlas';
import { MEANS, type Slot, planDay } from './day';
import { Desk } from './desk';
import { LIST_COLOR, placeKind } from './kinds';
import { LOOK } from './look';
import type { Trip } from './model';
import { Faces, modeOf } from './parts';
import { type Pick, PlaceField } from './place-field';
import { Plan } from './plan';
import { wayBetween } from './routes';
import { StopRow } from './stop-row';
import { Trips } from './trips';
import { MEANS_NAMES, clock, count, dayName, distance, isDay, lasting, timeOf } from './words';

/**
 * One day of the plan, or a list of places without a day: what comes after what, how to get there, where you
 * sleep, and a field to put in more. A press on its head folds it.
 */
@Component({
  selector: 'ox-trips-day',
  imports: [Button, Faces, FormsModule, Menu, OxInlineEdit, OxItinerary, OxItineraryStop, OxItineraryWay, PlaceField, StopRow, TransitModeIcon],
  template: `
    @let own = head();
    <header>
      <button type="button" class="plain fold" [attr.aria-expanded]="!folded()" [attr.aria-label]="own.title + (own.name ? ', ' + own.name : '')" (click)="atlas.fold(where(), !folded())"><i class="pi" [class.pi-chevron-down]="!folded()" [class.pi-chevron-right]="folded()" aria-hidden="true"></i><span class="dot" [style.background]="own.color"></span><h3>{{ own.title }}</h3></button>
      @if (mayEdit()) { <ox-inline-edit class="name grow" size="small" [value]="own.name" [display]="own.name || (day() ? 'Give this day a name' : '')" [class.unnamed]="!own.name" [ariaLabel]="'Name of ' + own.title" (onCommit)="rename('' + $event)" /> } @else { <span class="name grow cut">{{ own.name }}</span> }
      @if (lookers().length) { <ox-trips-faces [ids]="lookers()" [attr.title]="'Looking at this now'" /> }
      @if (mayEdit() || day()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for ' + own.title" title="More" (onClick)="more.toggle($event)" /><p-menu #more appendTo="body" [popup]="true" [model]="actions()" /> }
    </header>
    @if (own.sum) { <p class="muted small sum number">{{ own.sum }}</p> }
    @if (!folded()) {
      <ox-itinerary
        [listId]="where()" [ariaLabel]="own.title" [color]="own.color" [stops]="stops()" [movable]="mayEdit()" [timed]="!!day()" [activeId]="atlas.hovered()" (activeIdChange)="atlas.hovered.set($event)"
        (onMove)="plan.move($event)" (onLeave)="plan.step($event)" (onSelect)="open($event.id)"
      >
        <ng-template oxItineraryStop let-stop let-active="active"><ox-trips-stop-row [slot]="slotOf(stop.id)" [problem]="stop.problem ?? null" [active]="active || atlas.selected() === stop.id" [dayless]="!day()" (onOpen)="open(stop.id)" /></ng-template>
        <ng-template oxItineraryWay let-stop let-text="text">
          @if (text && slotOf(stop.id).way; as way) {
            @if (mayEdit()) { <button type="button" class="plain way" [attr.aria-label]="'From ' + stop.title + ': ' + names[way.means] + ', ' + text + '. Change'" (click)="choose($event, stop.id)"><svg data-p-icon="ox-transit-mode" [mode]="mode(way.means)" />{{ text }}<i class="pi pi-chevron-down" aria-hidden="true"></i></button> }
            @else { <span class="way"><svg data-p-icon="ox-transit-mode" [mode]="mode(way.means)" />{{ text }}</span> }
            @if (waits(stop.id); as wait) { <span class="wait">{{ wait }}</span> }
          }
        </ng-template>
        <p oxItineraryEmpty class="muted small empty">{{ mayEdit() ? 'Nothing yet. Drag something here, or add it below.' : 'Nothing yet.' }}</p>
      </ox-itinerary>
      <p-menu #ways appendTo="body" [popup]="true" [model]="means()"><ng-template #item let-item><span class="p-menu-item-link mode"><svg data-p-icon="ox-transit-mode" [mode]="item.mode" /><span class="p-menu-item-label">{{ item.label }}</span><small>{{ item.detail }}</small>@if (item.on) { <i class="pi pi-check" aria-label="Chosen"></i> }</span></ng-template></p-menu>
      @if (mayEdit()) { <ox-trips-place-field class="add" size="small" [label]="'Add to ' + own.title" [near]="last()" (onPick)="add($event)" /> }
      @if (bed(); as bed) {
        <p class="bed small">
          <i class="pi pi-moon" aria-hidden="true"></i>
          @if (bed.name) { <span class="cut">{{ bed.name }}</span>@if (bed.note) { <span class="muted cut">{{ bed.note }}</span> } }
          @else { <span class="warn">No bed yet</span>@if (mayEdit()) { <button type="button" class="plain link strong" (click)="desk.booking.set({ kind: 'hotel', from: where() })">Add one</button> } }
        </p>
      }
    }
  `,
  styles: [LOOK, `
    :host { display: block; }
    header { display: flex; align-items: center; gap: 0.5rem; min-height: 2.5rem; }
    .fold { display: flex; flex: none; align-items: center; gap: 0.5rem; }
    .fold .pi { width: 0.875rem; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .dot { width: 0.75rem; height: 0.75rem; }
    .name { color: var(--p-text-muted-color); }
    .unnamed:not(:hover, :focus-within) { opacity: 0; }
    .sum { padding-inline-start: 2.625rem; margin-top: -0.375rem; }
    ox-itinerary { margin-top: 0.5rem; padding-inline: 0.5rem; }
    .way { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.125rem 0.375rem; margin-inline-start: -0.375rem; border-radius: var(--p-content-border-radius); }
    button.way:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    .way .pi { font-size: 0.625rem; }
    .wait::before { content: '· '; }
    .empty { padding: 0.5rem 0 0.75rem 1.5rem; }
    .add { margin: 0.5rem 0 0 0; }
    .bed { display: flex; align-items: center; gap: 0.625rem; margin-top: 0.75rem; padding: 0.5rem 0.75rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); }
    .mode { cursor: pointer; }
    .mode small { margin-inline-start: auto; padding-inline-start: 1rem; color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `],
  host: { '[attr.data-where]': 'where()' },
})
export class DaySection {
  protected readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  protected readonly plan = inject(Plan);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  /** A day, or the id of a list. */
  readonly where = input.required<string>();
  protected readonly mayEdit = this.trips.mayEdit;
  protected readonly names = MEANS_NAMES;
  protected readonly mode = modeOf;
  private readonly ways = viewChild<Menu>('ways');
  private readonly from = signal<string | null>(null);

  protected readonly day = computed(() => this.plan.days().find((own) => own.day === this.where()) ?? null);
  protected readonly folded = computed(() => this.atlas.isFolded(this.where()));
  private readonly slots = computed<readonly Slot[]>(() => this.day()?.slots ?? planDay(this.plan.byWhere().get(this.where()) ?? [], '09:00', this.trip().means));
  protected readonly lookers = computed(() => (this.trips.looking()[this.trip().id] ?? []).filter(({ where, person }) => where === this.where() && person !== this.desk.viewer()).map(({ person }) => person));

  protected readonly head = computed(() => {
    const [day, slots] = [this.day(), this.slots()];
    if (!day) return { title: this.plan.whereWords(this.trip(), this.where()), name: '', color: LIST_COLOR, sum: slots.length ? count(slots.length, 'place') : '' };
    const { metres, walked } = day.totals;
    const parts = [count(slots.length, 'stop'), metres ? (walked && walked < metres ? `${distance(metres)}, ${distance(walked)} on foot` : `${distance(metres)}${walked ? ' on foot' : ''}`) : '', this.hours()];
    return { title: dayName(day.day), name: day.name, color: day.color, sum: slots.length ? parts.filter(Boolean).join(' · ') : 'Free' };
  });

  /** From the first stop to the end of the last one. */
  private readonly hours = computed<string>(() => {
    const [first, end] = [this.slots()[0], this.day()?.totals.end];
    if (!first || !end) return '';
    return end > first.start ? `${timeOf(first.start)} to ${timeOf(end)}` : `from ${timeOf(first.start)}`;
  });

  protected readonly stops = computed<readonly ItineraryStop[]>(() => {
    const day = this.day();
    const [past, today, minute] = [!!day && day.day < this.desk.today(), day?.day === this.desk.today(), this.desk.minute()];
    const problems = new Map(this.plan.warnings().filter(({ stop, kind }) => stop && kind !== 'hold').map(({ stop, short }) => [stop, short]));
    return this.slots().map(({ stop, title, booking, place, start, end, fixed, way }): ItineraryStop => {
      const moving = !!booking && booking.kind !== 'table' && booking.kind !== 'ticket';
      return {
        id: stop.id, title, fixed: fixed !== null, time: day ? timeOf(start) : null, until: day && end > start && end < 1440 ? timeOf(end) : null,
        icon: moving ? (booking.kind === 'hotel' ? 'pi pi-moon' : booking.kind === 'plane' ? 'pi pi-send' : booking.kind === 'car' ? 'pi pi-car' : 'pi pi-directions') : !place ? 'pi pi-pencil' : day ? null : placeKind(place.kind).icon,
        problem: problems.get(stop.id) ?? null, state: past || (today && end <= minute) ? 'done' : today && start <= minute && end > minute ? 'now' : null,
        way: day && way && way.metres > 0 ? { mode: modeOf(way.means), minutes: way.minutes, detail: distance(way.metres) } : null,
      };
    });
  });
  protected readonly last = computed(() => this.slots().filter(({ place }) => place).at(-1)?.place ?? null);
  /** Where you sleep that night, as a line under the day. */
  protected readonly bed = computed(() => {
    const day = this.day();
    if (!day?.night) return null;
    const riding = day.slots.some(({ booking, stop }) => stop.part === 'from' && booking?.to && booking.kind !== 'hotel' && booking.kind !== 'car');
    if (riding) return { name: 'On the way', note: '' };
    if (!day.bed) return this.desk.today() > day.day ? null : { name: '', note: '' };
    const out = day.bed.to?.at.slice(0, 10);
    return { name: day.bed.title, note: out && this.plan.days()[day.number]?.day === out ? `out by ${day.bed.to!.at.slice(11, 16)}` : '' };
  });

  protected readonly actions = computed<MenuItem[]>(() => {
    const [trip, where, day] = [this.trip(), this.where(), this.day()];
    const look: MenuItem = { label: 'Show on the map', icon: 'pi pi-map', command: () => this.atlas.focus.set(where) };
    if (!day) {
      return [look, { label: 'Another name', icon: 'pi pi-pencil', command: () => this.atlas.renaming.set(where) }, { separator: true }, { label: 'Remove the list', icon: 'pi pi-trash', command: () => this.plan.removeList(trip, where) }];
    }
    if (!this.mayEdit()) return [look];
    return [
      look,
      { label: 'Put in the shortest order', icon: 'pi pi-sort-alt', disabled: this.slots().length < 3, command: () => this.plan.sort(trip, where) },
      { label: 'Begin at another time', icon: 'pi pi-clock', items: undefined, command: () => this.atlas.beginning.set(where) },
      { separator: true },
      { label: 'Empty this day', icon: 'pi pi-eraser', disabled: !this.slots().some(({ booking }) => !booking), command: () => this.plan.clear(trip, where) },
    ];
  });

  /** The ways to get from the stop to the next one, with how long each takes. */
  protected readonly means = computed<MenuItem[]>(() => {
    const at = this.slots().findIndex(({ stop }) => stop.id === this.from());
    const [slot, next] = [this.slots()[at], this.slots()[at + 1]];
    if (!slot?.exit || !next?.enter) return [];
    const own = MEANS.map((means) => ({ means, way: wayBetween(slot.exit!, next.enter!, means) })).filter(({ means, way }) => means !== 'walk' || way.minutes < 240);
    return own.map(({ means, way }) => ({ label: MEANS_NAMES[means], mode: modeOf(means), detail: `${lasting(way.minutes)}, ${distance(way.metres)}`, on: slot.way?.means === means, command: () => this.plan.update(slot.stop.id, { means }) }));
  });

  protected slotOf(id: string): Slot {
    return this.slots().find(({ stop }) => stop.id === id)!;
  }
  /** Time to spare before what is agreed. */
  protected waits(id: string): string {
    const next = this.slots()[this.slots().findIndex(({ stop }) => stop.id === id) + 1];
    return next && next.wait >= 20 ? `${lasting(next.wait)} to spare` : '';
  }
  protected choose(event: Event, id: string): void {
    this.from.set(id);
    this.ways()?.toggle(event);
  }
  protected open(id: string): void {
    const again = this.atlas.selected() === id;
    this.atlas.selected.set(again ? null : id);
  }
  protected rename(name: string): void {
    if (this.day()) this.trips.nameDay(this.trip(), this.where(), name);
  }
  protected add(pick: Pick): void {
    if (pick.kind === 'place') this.plan.add(this.trip(), this.where(), pick.place);
    else if (pick.kind === 'note') this.plan.addNote(this.trip(), this.where(), pick.text);
    else this.desk.newPlace.set({ name: pick.text, where: this.where() });
  }
  protected readonly isDay = isDay;
  protected readonly clock = clock;
}
