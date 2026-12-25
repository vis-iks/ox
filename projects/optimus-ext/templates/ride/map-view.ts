import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { type LngLat, indexPath, pathStateAt } from 'optimus-ext/geo';
import { type MapPick, OxMap } from 'optimus-ext/map';
import { OxMapControls } from 'optimus-ext/map-controls';
import { type MapMarkerItem, OxMapMarker, OxMapMarkers } from 'optimus-ext/map-markers';
import { type MapRouteItem, OxMapRoute } from 'optimus-ext/map-route';
import { OxMapToolBar } from 'optimus-ext/map-tool-bar';
import { addressAt } from './account';
import { Booking } from './booking';
import { Notices } from './notice';
import { HERE } from './data';
import { Rides } from './rides';
import { STREETS } from './streets';

/** Cars that drive around while you look: each up and down a street. */
const AROUND = STREETS.filter((street) => street.kind < 3 && street.metres > 350).filter((_, index) => index % 7 === 0).slice(0, 8).map((street) => ({ id: street.name, line: indexPath(street.path) }));

/** The map: the way you will go, the cars around you, and the one that comes for you. */
@Component({
  selector: 'ox-ride-map',
  imports: [ContextMenu, OxMap, OxMapControls, OxMapMarker, OxMapMarkers, OxMapRoute, OxMapToolBar],
  template: `
    <ox-map [basemap]="basemap()" [camera]="{ center: [4.889, 52.3705], zoom: 13.4 }" (onMapContext)="menuAt($event)">
      <ox-map-route [routes]="routes()" [arrows]="false" />
      @if (!booking.aiming()) { <ox-map-markers [cluster]="false" [items]="ends()" /> }
      @if (!rides.live()) {
        @for (car of around(); track car.id) { <div><ox-map-marker [position]="car.position" label="A free car"><span class="car small" [style.rotate.deg]="car.bearing"></span></ox-map-marker></div> }
      }
      @if (rides.carAt(); as at) {
        <ox-map-marker [position]="at.position" [label]="rides.live()?.driver?.car ?? 'Your car'"><span class="car" [style.rotate.deg]="at.bearing"></span></ox-map-marker>
      }
      @if (!booking.aiming()) {
        <ox-map-controls oxCorner="top-right" (onLocateError)="notices.say('Your browser does not say where you are')" />
      } @else {
        <ox-map-tool-bar oxCorner="top" icon="pi-map-marker" [title]="address()" hint="Move the map under the pin" cancelable (onCancel)="stopAiming()" (onDone)="place()" />
      }
    </ox-map>
    @if (booking.aiming()) { <span class="pin" aria-hidden="true"><i class="pi pi-map-marker"></i></span> }
    <p-contextmenu #menu appendTo="body" [model]="actions()" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; }
    ox-map { display: block; height: 100%; }
    .car { position: relative; display: block; width: 1.125rem; height: 2.125rem; border: 2px solid #fff; border-radius: 0.5rem 0.5rem 0.375rem 0.375rem; background: var(--p-surface-900); box-shadow: 0 2px 6px rgb(0 0 0 / 35%); }
    .car::before, .car::after { position: absolute; right: 0.125rem; left: 0.125rem; border-radius: 2px; background: rgb(255 255 255 / 75%); content: ''; }
    .car::before { top: 0.4375rem; height: 0.3125rem; }
    .car::after { bottom: 0.25rem; height: 0.1875rem; }
    .small { scale: 0.7; background: var(--p-surface-600); }
    .pin i { font-size: inherit; }
    .pin { position: absolute; top: 50%; left: 50%; z-index: 2; color: var(--p-primary-color); font-size: 2.75rem; line-height: 1; translate: -50% -100%; pointer-events: none; filter: drop-shadow(0 2px 3px rgb(0 0 0 / 35%)); }
  `,
})
export class RideMap {
  protected readonly booking = inject(Booking);
  protected readonly rides = inject(Rides);
  protected readonly notices = inject(Notices);
  /** The street map: a style's address, or `null` for an empty ground. */
  readonly basemap = input<string | null>(null);
  private readonly map = viewChild.required(OxMap);
  private readonly menu = viewChild.required<ContextMenu>('menu');
  private readonly aim = signal<LngLat | null>(null);
  private readonly clock = signal(0);

  protected readonly path = computed<readonly LngLat[]>(() => {
    const ride = this.rides.live();
    if (!ride) return this.booking.step() === 'options' || this.booking.step() === 'where' ? (this.booking.way()?.path ?? []) : [];
    if (this.rides.phase() === 'finding' || this.rides.phase() === 'done') return ride.way.path;
    return this.rides.rest() ?? [];
  });
  protected readonly routes = computed<readonly MapRouteItem[]>(() => (this.path().length > 1 ? [{ id: 'way', path: this.path(), color: this.rides.phase() === 'coming' && this.rides.live() ? 'var(--p-surface-500)' : undefined }] : []));
  protected readonly ends = computed<readonly MapMarkerItem[]>(() => {
    const live = this.rides.live();
    const stops = live ? live.stops : this.booking.stops();
    return stops.flatMap((stop, index) => (stop.position ? [{ id: stop.id, label: stop.name, position: stop.position, icon: index ? (index === stops.length - 1 ? 'pi-flag' : 'pi-map-marker') : 'pi-user', color: index ? 'var(--p-primary-color)' : 'var(--p-surface-700)' }] : []));
  });
  protected readonly around = computed(() => AROUND.map(({ id, line }, index) => {
    const turn = (this.clock() / (60 + index * 9) + index * 0.37) % 2;
    const state = pathStateAt(line, turn < 1 ? turn : 2 - turn)!;
    return { id, position: state.position, bearing: turn < 1 ? state.bearing : state.bearing + 180 };
  }));
  private readonly center = computed(() => this.map().controller.camera()?.center ?? null);
  protected readonly address = computed(() => (this.center() ? addressAt(this.center()!) : ''));
  protected readonly actions = computed<MenuItem[]>(() => {
    const at = this.aim();
    if (!at) return [];
    const name = addressAt(at);
    return [
      { label: 'Pick me up here', icon: 'pi pi-user', command: () => this.go('from', name, at) },
      { label: 'Take me here', icon: 'pi pi-flag', command: () => this.go('to', name, at) },
    ];
  });

  constructor() {
    effect(() => this.booking.map.set(this.map()));
    const timer = setInterval(() => !this.rides.live() && this.clock.update((time) => time + 1), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    // The map shows the part it is about.
    let was = false;
    effect(() => {
      const [phase, live] = [this.rides.phase(), this.rides.live()?.way];
      if (!live) {
        // After a ride: back to where you are.
        if (was) untracked(() => this.booking.show([this.booking.stops()[0].position ?? HERE.position]));
        was = false;
        return;
      }
      was = true;
      untracked(() => this.booking.show(phase === 'coming' ? this.rides.approach()?.path : phase === 'here' ? [this.rides.live()!.stops[0].position] : live.path));
    });
  }

  protected stopAiming(): void {
    this.booking.aiming.set(null);
    this.booking.shell()?.folded.set(false);
  }

  protected place(): void {
    const [stop, center] = [this.booking.aiming(), this.center()];
    this.booking.shell()?.folded.set(false);
    if (stop && center) this.booking.put(stop, { name: this.address(), position: center });
  }

  protected menuAt(pick: MapPick): void {
    if (this.rides.live()) return;
    pick.originalEvent.preventDefault();
    this.aim.set(pick.position);
    this.menu().show(pick.originalEvent);
  }

  private go(stop: string, name: string, position: LngLat): void {
    if (this.booking.step() === 'home') this.booking.begin('ride');
    this.booking.put(this.booking.stops()[stop === 'from' ? 0 : this.booking.stops().length - 1].id, { name, position });
  }
}
