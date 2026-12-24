import { Injectable, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { Alarms } from './alarms';
import { VEHICLES } from './data';
import { Fleet } from './fleet-store';
import { dayKey, placeAt, speedAt, stopsOf, tripsOf } from './history';

/** A day of one vehicle, played back by the minute. */
@Injectable()
export class Playback {
  private readonly alarms = inject(Alarms);
  private readonly fleet = inject(Fleet);
  readonly today = dayKey(new Date());
  readonly vehicleId = signal('van-1');
  readonly day = signal(this.today);
  readonly vehicle = computed(() => this.fleet.vehicles().find((it) => it.id === this.vehicleId()) ?? this.fleet.vehicles()[0] ?? VEHICLES[0]);
  readonly trips = computed(() => tripsOf(this.vehicle(), this.day()));
  readonly stops = computed(() => stopsOf(this.trips()));
  readonly span = computed<readonly [number, number]>(() => (this.trips().length ? [Math.max(0, this.trips()[0].start - 5), Math.min(1440, this.trips().at(-1)!.end + 5)] : [0, 1440]));
  readonly minute = linkedSignal(() => this.trips()[0]?.start ?? 0);
  readonly playing = linkedSignal({ source: this.trips, computation: () => false });
  /** Minutes of the day in a second. */
  readonly pace = signal(4);
  readonly here = computed(() => placeAt(this.trips(), this.minute()));
  readonly metres = computed(() => this.trips().reduce((sum, trip) => sum + trip.metres, 0));
  /** Km/h over the day, evenly spaced over `span`. */
  readonly speeds = computed(() => {
    const [from, until] = this.span();
    return Array.from({ length: 220 }, (_, index) => {
      const minute = from + ((until - from) * index) / 219;
      const trip = this.trips().find((own) => own.start < minute && own.end > minute);
      return trip ? speedAt(trip, (minute - trip.start) / (trip.end - trip.start)) : 0;
    });
  });
  /** What happened with this vehicle on this day. */
  readonly events = computed(() => this.alarms.all().filter((own) => own.vehicle === this.vehicleId() && dayKey(new Date(own.at)) === this.day()).map((own) => ({ ...own, minute: new Date(own.at).getHours() * 60 + new Date(own.at).getMinutes() })).sort((a, b) => a.minute - b.minute));

  constructor() {
    effect((onCleanup) => {
      if (!this.playing()) return;
      const step = this.pace() / 20;
      const timer = setInterval(() => {
        const next = Math.min(this.minute() + step, this.span()[1]);
        this.minute.set(next);
        if (next >= this.span()[1]) this.playing.set(false);
      }, 50);
      onCleanup(() => clearInterval(timer));
    });
  }

  /** Opens a day, at a minute of it. */
  show(vehicle: string, day = this.today, minute?: number): void {
    this.vehicleId.set(vehicle);
    this.day.set(day);
    this.fleet.panel.set('history');
    if (minute !== undefined) this.minute.set(Math.max(this.span()[0], Math.min(this.span()[1], minute)));
  }

  toggle(): void {
    if (!this.playing() && this.minute() >= this.span()[1]) this.minute.set(this.span()[0]);
    this.playing.update((playing) => !playing);
  }
}
