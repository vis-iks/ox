import { Injectable, computed, inject, signal } from '@angular/core';
import { type LngLat, parseCoordinates } from 'optimus-ext/geo';
import { HERE, HOME, PLACES, type Place, WORK } from './data';
import { PROMOS, type Promo, digits, euro } from './money';
import { Notices } from './notice';
import { snapToStreet } from './router';
import { STREETS } from './streets';

export interface PayMethod {
  readonly id: string;
  readonly kind: 'card' | 'balance' | 'cash' | 'work';
  readonly name: string;
  readonly text: string;
  readonly icon: string;
}

/** The street and a number for a point on the map. */
export function addressAt(at: LngLat): string {
  return `${snapToStreet(at).street.name} ${1 + (Math.round(Math.abs(at[0] * 1e5 + at[1] * 1e5)) % 180)}`;
}

/** You: your places, how you pay and how you like to ride. Your own account goes here. */
@Injectable()
export class Account {
  private readonly notices = inject(Notices);
  readonly name = signal('Robin de Vries');
  readonly phone = signal('06 5550 7712');
  readonly mail = signal('robin@post.example');
  readonly rating = 4.87;

  // Places.
  readonly saved = signal<readonly Place[]>([HOME, WORK, { ...PLACES[14], id: 'gym', name: 'Climbing' }]);
  readonly recentIds = signal<readonly string[]>(['central', 'opera', 'market', 'museum']);
  readonly recent = computed(() => this.recentIds().flatMap((id) => PLACES.find((own) => own.id === id) ?? []));

  // Paying.
  readonly balance = signal(18.5);
  private readonly cards = signal<readonly PayMethod[]>([
    { id: 'card-1', kind: 'card', name: 'Card ending in 4417', text: 'Until 09 / 28', icon: 'pi pi-credit-card' },
    { id: 'work', kind: 'work', name: 'Work account', text: 'Your office pays, on weekdays', icon: 'pi pi-briefcase' },
  ]);
  readonly pays = computed<readonly PayMethod[]>(() => [...this.cards(), { id: 'balance', kind: 'balance', name: 'Balance', text: `${euro(this.balance())} left`, icon: 'pi pi-wallet' }, { id: 'cash', kind: 'cash', name: 'Cash', text: 'Pay the driver', icon: 'pi pi-money-bill' }]);
  readonly payId = signal('card-1');
  readonly pay = computed(() => this.pays().find((own) => own.id === this.payId()) ?? this.pays()[0]);
  readonly promos = signal<readonly Promo[]>([]);

  // How you like to ride.
  readonly quiet = signal(false);
  readonly temperature = signal('any');
  readonly shareWith = signal<readonly string[]>(['Bram Peters']);
  readonly askCode = signal(true);

  /** Your places, the city's and its streets that fit the words. */
  matches(text: string): readonly Place[] {
    const words = text.trim().toLowerCase();
    if (!words) return [];
    const point = parseCoordinates(text);
    const streets = new Map(STREETS.filter((street) => street.name.toLowerCase().includes(words)).map((street) => [street.name, street]));
    return [
      ...(point.ok ? [{ id: `at:${point.position.join()}`, name: addressAt(point.position), address: 'This point on the map', icon: 'pi pi-map-marker', position: point.position }] : []),
      ...[...this.saved(), HERE, ...PLACES].filter((own) => `${own.name} ${own.address}`.toLowerCase().includes(words)).slice(0, 6),
      ...[...streets.values()].slice(0, 4).map((street): Place => ({ id: `street:${street.name}`, name: street.name, address: 'Street in Amsterdam', icon: 'pi pi-map', position: street.path[Math.floor(street.path.length / 2)] })),
    ];
  }

  remember(name: string): void {
    const id = PLACES.find((own) => own.name === name)?.id;
    if (id) this.recentIds.update((ids) => [id, ...ids.filter((own) => own !== id)].slice(0, 6));
  }

  /** Adds a saved place or gives one another address. */
  savePlace(place: Omit<Place, 'id' | 'icon'> & { readonly id?: string }): void {
    const before = this.saved();
    const old = before.find((own) => own.id === place.id);
    const own: Place = { icon: old?.icon ?? 'pi pi-bookmark', ...place, id: old?.id ?? `own-${Date.now()}` };
    this.saved.set(old ? before.map((it) => (it === old ? own : it)) : [...before, own]);
    this.notices.say(old ? `${own.name} changed` : `${own.name} saved`, () => this.saved.set(before));
  }

  removePlace(id: string): void {
    const before = this.saved();
    this.saved.set(before.filter((own) => own.id !== id));
    this.notices.say(`${before.find((own) => own.id === id)?.name} removed`, () => this.saved.set(before));
  }

  addCard(number: string, expiry: string): void {
    const id = `card-${Date.now()}`;
    this.cards.update((all) => [{ id, kind: 'card', name: `Card ending in ${digits(number).slice(-4)}`, text: `Until ${digits(expiry).slice(0, 2)} / ${digits(expiry).slice(2, 4)}`, icon: 'pi pi-credit-card' }, ...all]);
    this.payId.set(id);
  }

  removeCard(id: string): void {
    const [cards, chosen] = [this.cards(), this.payId()];
    this.cards.set(cards.filter((own) => own.id !== id));
    if (chosen === id) this.payId.set(this.pays()[0].id);
    this.notices.say(`${cards.find((own) => own.id === id)?.name} removed`, () => {
      this.cards.set(cards);
      this.payId.set(chosen);
    });
  }

  topUp(amount: number): void {
    this.balance.update((left) => left + amount);
    this.notices.say(`${euro(amount)} added to your balance`);
  }

  /** What is wrong with a promo code, or `null` when it was added. */
  addPromo(code: string): string | null {
    const promo = PROMOS.find((own) => own.code === code.trim().toUpperCase());
    if (!promo) return 'This code does not exist, or it is too old.';
    if (this.promos().includes(promo)) return 'You have this one already.';
    this.promos.update((all) => [...all, promo]);
    return null;
  }
}
