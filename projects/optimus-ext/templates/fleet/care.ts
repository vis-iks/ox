import { Injectable, computed, inject, signal } from '@angular/core';
import { Fleet } from './fleet-store';
import { dayKey } from './history';
import { Notices } from './notice';

/** Work on a vehicle that comes back, by kilometres, by months, or both. */
export interface Job {
  readonly id: string;
  readonly vehicle: string;
  readonly what: string;
  readonly everyKm: number | null;
  readonly everyMonths: number | null;
  /** When it was done last. */
  readonly lastKm: number;
  readonly lastDay: string;
  readonly history: readonly { readonly day: string; readonly km: number; readonly cost: number }[];
}
const ago = (days: number): string => dayKey(new Date(Date.now() - days * 86_400_000));
const job = (id: string, vehicle: string, what: string, everyKm: number | null, everyMonths: number | null, lastKm: number, days: number): Job => ({ id, vehicle, what, everyKm, everyMonths, lastKm, lastDay: ago(days), history: [{ day: ago(days), km: lastKm, cost: 80 + ((lastKm * 7) % 240) }] });
const JOBS: readonly Job[] = [
  job('j1', 'truck-1', 'Oil and filters', 20_000, 12, 182_900, 320), job('j2', 'truck-2', 'Oil and filters', 20_000, 12, 135_270, 200), job('j3', 'van-1', 'Yearly check', null, 12, 41_300, 358), job('j4', 'van-2', 'Brakes', 30_000, null, 35_100, 400),
  job('j5', 'cool-1', 'Cooling system', null, 6, 60_020, 192), job('j6', 'van-3', 'Tyres to winter', null, 12, 9800, 350), job('j7', 'car-1', 'Yearly check', 30_000, 24, 2100, 300), job('j8', 'bike-1', 'Chain and brakes', 1500, 6, 3300, 60), job('j9', 'truck-3', 'Tail lift check', null, 12, 240_100, 372),
];
export interface Due {
  readonly job: Job;
  readonly km: number | null;
  readonly days: number | null;
  readonly state: 'late' | 'soon' | 'fine';
  readonly text: string;
}

/** The work each vehicle needs, and when. */
@Injectable()
export class Care {
  private readonly fleet = inject(Fleet);
  private readonly notices = inject(Notices);
  readonly jobs = signal<readonly Job[]>(JOBS);
  readonly due = computed<readonly Due[]>(() =>
    this.jobs().flatMap((own) => {
      const it = this.fleet.vehicles().find((vehicle) => vehicle.id === own.vehicle);
      return it ? [dueOf(own, it.odometer)] : [];
    }).sort((a, b) => rank(a) - rank(b)),
  );
  readonly late = computed(() => this.due().filter((own) => own.state === 'late').length);

  save(own: Job): void {
    const before = this.jobs();
    this.jobs.set(before.some((it) => it.id === own.id) ? before.map((it) => (it.id === own.id ? own : it)) : [...before, own]);
    this.notices.say(`${own.what} saved`, () => this.jobs.set(before));
  }

  remove(id: string): void {
    const before = this.jobs();
    this.jobs.set(before.filter((own) => own.id !== id));
    this.notices.say('Deleted', () => this.jobs.set(before));
  }

  /** Done today: the next one counts from now. */
  done(id: string, cost: number): void {
    const before = this.jobs();
    this.jobs.set(before.map((own) => {
      const km = this.fleet.vehicles().find((it) => it.id === own.vehicle)?.odometer ?? own.lastKm;
      return own.id === id ? { ...own, lastKm: km, lastDay: ago(0), history: [{ day: ago(0), km, cost }, ...own.history] } : own;
    }));
    this.notices.say(`${before.find((own) => own.id === id)?.what} done`, () => this.jobs.set(before));
  }
}

const rank = (own: Due): number => Math.min(own.km === null ? Infinity : own.km / 60, own.days ?? Infinity);
export function dueOf(own: Job, odometer: number, now = new Date()): Due {
  const km = own.everyKm ? own.lastKm + own.everyKm - odometer : null;
  let days: number | null = null;
  if (own.everyMonths) {
    const at = new Date(`${own.lastDay}T12:00`);
    at.setMonth(at.getMonth() + own.everyMonths);
    days = Math.round((at.getTime() - now.getTime()) / 86_400_000);
  }
  const late = (km !== null && km < 0) || (days !== null && days < 0);
  const soon = (km !== null && km < 1000) || (days !== null && days < 30);
  // Only what comes first.
  const byKm = km !== null && (days === null || km / 60 < days);
  const text = byKm ? (km < 0 ? `${Math.abs(km).toLocaleString('en')} km too late` : `in ${km.toLocaleString('en')} km`) : (days ?? 0) < 0 ? `${-days!} days too late` : `in ${days} days`;
  return { job: own, km, days, state: late ? 'late' : soon ? 'soon' : 'fine', text };
}
