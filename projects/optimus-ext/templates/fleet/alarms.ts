import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import type { LngLat } from 'optimus-ext/geo';
import { Areas, isInside } from './areas';
import { DRIVERS, SPOTS } from './data';
import { Fleet } from './fleet-store';
import { Notices } from './notice';

export type AlarmKind = 'speed' | 'area' | 'stop' | 'silent' | 'level' | 'care' | 'warm';
export const ALARM_KINDS: Readonly<Record<AlarmKind, { readonly label: string; readonly icon: string; readonly unit: string; readonly color: string }>> = {
  speed: { label: 'Too fast', icon: 'pi pi-gauge', unit: 'km/h', color: 'var(--p-red-500)' },
  area: { label: 'In or out of an area', icon: 'pi pi-map', unit: '', color: 'var(--p-violet-500)' },
  stop: { label: 'Long stop', icon: 'pi pi-hourglass', unit: 'minutes', color: 'var(--p-sky-500)' },
  silent: { label: 'No contact', icon: 'pi pi-wifi', unit: 'minutes', color: 'var(--p-orange-500)' },
  level: { label: 'Fuel or battery low', icon: 'pi pi-bolt', unit: '%', color: 'var(--p-amber-500)' },
  warm: { label: 'Too warm inside', icon: 'pi pi-sun', unit: '°C', color: 'var(--p-red-500)' },
  care: { label: 'Service is due', icon: 'pi pi-wrench', unit: 'km ahead', color: 'var(--p-teal-500)' },
};
export interface Alarm {
  readonly id: string;
  readonly kind: AlarmKind;
  readonly vehicle: string;
  readonly at: number;
  readonly text: string;
  readonly position: LngLat;
  readonly seen: boolean;
  /** Dealt with: by whom is you, with what you wrote. */
  readonly done: boolean;
  readonly note: string;
}
export interface Rule {
  readonly id: string;
  readonly kind: AlarmKind;
  /** Above, below or after this; not for areas. */
  readonly value: number;
  readonly on: boolean;
  readonly who: readonly string[];
}
const TELL = ['You', 'Planning desk', ...DRIVERS.slice(0, 2).map((own) => own.name)];
export const PEOPLE = TELL;

const MINUTE = 60_000;
const EARLIER: readonly (readonly [kind: AlarmKind, vehicle: string, minutes: number, text: string, spot: number, state: 'new' | 'seen' | 'done', note?: string])[] = [
  ['speed', 'van-2', 14, '47 km/h where 30 is allowed', 4, 'new'], ['warm', 'cool-2', 41, '7.9 °C, at most 7 is allowed', 6, 'new'], ['silent', 'truck-3', 185, 'Not heard for an hour', 5, 'new'], ['level', 'van-5', 62, 'The battery is at 12%', 9, 'seen'],
  ['area', 'truck-1', 126, 'Into Quiet centre, no trucks', 8, 'seen'], ['area', 'van-1', 215, 'Left Depot', 0, 'done', ''], ['stop', 'van-3', 290, 'Stood still for 48 minutes', 3, 'done', 'Waited for the lift at the customer'],
  ['speed', 'car-1', 1510, '61 km/h where 50 is allowed', 7, 'done', 'Talked about it'], ['care', 'truck-2', 1600, 'Oil and filters in 400 km', 0, 'done', 'Booked for Tuesday'], ['speed', 'van-4', 2950, '44 km/h where 30 is allowed', 2, 'seen'], ['area', 'truck-2', 3105, 'Into Quiet centre, no trucks', 8, 'done', 'Road works, no other way'],
];
const RULES: readonly Rule[] = [
  { id: 'speed', kind: 'speed', value: 10, on: true, who: ['You', 'Planning desk'] }, { id: 'area', kind: 'area', value: 0, on: true, who: ['You'] }, { id: 'stop', kind: 'stop', value: 45, on: true, who: ['Planning desk'] }, { id: 'silent', kind: 'silent', value: 60, on: true, who: ['You'] },
  { id: 'level', kind: 'level', value: 15, on: true, who: ['You'] }, { id: 'warm', kind: 'warm', value: 7, on: true, who: ['You', 'Planning desk'] }, { id: 'care', kind: 'care', value: 1000, on: false, who: ['Planning desk'] },
];
/** Not the same alarm of a vehicle again within this many seconds. */
const QUIET = 120;

/** What went wrong, and the rules that say when something is wrong. It watches the live positions. */
@Injectable()
export class Alarms {
  private readonly areas = inject(Areas);
  private readonly fleet = inject(Fleet);
  private readonly notices = inject(Notices);
  readonly all = signal<readonly Alarm[]>(EARLIER.map(([kind, vehicle, minutes, text, spot, state, note], index) => ({ id: `a${index}`, kind, vehicle, at: Date.now() - minutes * MINUTE, text, position: SPOTS[spot].position, seen: state !== 'new', done: state === 'done', note: note ?? '' })));
  readonly rules = signal<readonly Rule[]>(RULES);
  readonly openId = signal<string | null>(null);
  readonly open = computed(() => this.all().find((own) => own.id === this.openId()) ?? null);
  readonly unseen = computed(() => this.all().filter((own) => !own.seen).length);
  private readonly within = new Map<string, boolean>();
  private readonly last = new Map<string, number>();

  constructor() {
    effect(() => {
      const second = this.fleet.clock();
      untracked(() => this.watch(second));
    });
  }

  /** Compares every vehicle with the rules. On your server this happens there. */
  private watch(second: number): void {
    const rule = (kind: AlarmKind): Rule | undefined => this.rules().find((own) => own.kind === kind && own.on);
    for (const live of this.fleet.lives().values()) {
      const speed = rule('speed');
      if (second > 8 && speed && live.speed > live.limit + speed.value) this.raise('speed', live.id, `${live.speed} km/h where ${live.limit} is allowed`, live.position, second);
      for (const area of this.areas.all()) {
        const key = `${area.id} ${live.id}`;
        const [was, is] = [this.within.get(key), isInside(area, live.position)];
        this.within.set(key, is);
        if (was === undefined || was === is || !rule('area') || (area.vehicles.length && !area.vehicles.includes(live.id))) continue;
        if (is ? area.enter : area.leave) this.raise('area', live.id, is ? `Into ${area.name}` : `Left ${area.name}`, live.position, second);
      }
    }
  }

  private raise(kind: AlarmKind, vehicle: string, text: string, position: LngLat, second: number): void {
    const key = `${kind} ${vehicle}`;
    if (second - (this.last.get(key) ?? -Infinity) < QUIET) return;
    this.last.set(key, second);
    const id = `live-${kind}-${vehicle}-${second}`;
    this.all.update((all) => [{ id, kind, vehicle, at: Date.now(), text, position, seen: false, done: false, note: '' }, ...all]);
  }

  /** An alarm that says nothing is wrong, to see who gets it. */
  test(): void {
    const it = this.fleet.vehicles()[0];
    const who = [...new Set(this.rules().filter((own) => own.on).flatMap((own) => own.who))];
    this.notices.say(who.length ? `Test sent to ${who.join(', ')}` : 'Nobody would hear an alarm now');
    if (it && who.includes('You')) this.all.update((all) => [{ id: `test-${Date.now()}`, kind: 'silent' as const, vehicle: it.id, at: Date.now(), text: 'A test, nothing is wrong', position: this.fleet.lives().get(it.id)!.position, seen: false, done: false, note: '' }, ...all]);
  }

  look(id: string): void {
    this.openId.set(id);
    this.patch(id, { seen: true });
    const alarm = this.open();
    if (alarm) this.fleet.fly(alarm.position, 15.5);
  }

  patch(id: string, change: Partial<Alarm>): void {
    this.all.update((all) => all.map((own) => (own.id === id ? { ...own, ...change } : own)));
  }

  /** Deals with some alarms at once. */
  finish(ids: readonly string[], note = ''): void {
    const before = this.all();
    this.all.set(before.map((own) => (ids.includes(own.id) ? { ...own, seen: true, done: true, note: note || own.note } : own)));
    this.openId.set(null);
    this.notices.say(ids.length === 1 ? 'Dealt with' : `${ids.length} dealt with`, () => this.all.set(before));
  }

  change(id: string, patch: Partial<Rule>): void {
    this.rules.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
}
