import { Injectable, computed, inject, signal } from '@angular/core';
import { type LngLat, destinationPoint, formatArea, haversineDistance, pointInRing } from 'optimus-ext/geo';
import { type DrawFeature, type DrawMode, buildFeature } from 'optimus-ext/map-draw';
import { DEPOT } from './data';
import { Notices } from './notice';

export interface Area {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly shape: DrawFeature;
  /** Vehicles' ids; empty is every vehicle. */
  readonly vehicles: readonly string[];
  readonly enter: boolean;
  readonly leave: boolean;
}
export const COLORS = ['violet', 'sky', 'emerald', 'amber', 'orange', 'pink', 'red'].map((name) => ({ value: `var(--p-${name}-500)`, color: `var(--p-${name}-500)`, label: name.charAt(0).toUpperCase() + name.slice(1) }));

const area = (id: string, name: string, color: string, shape: DrawFeature, more: Partial<Area> = {}): Area => ({ id, name, color: `var(--p-${color}-500)`, shape, vehicles: [], enter: true, leave: true, ...more });
const START: readonly Area[] = [
  area('depot', 'Depot', 'violet', buildFeature('circle', 'depot', [DEPOT.position, [DEPOT.position[0] + 0.0034, DEPOT.position[1]]]), { enter: false }),
  area('centre', 'Quiet centre, no trucks', 'orange', buildFeature('polygon', 'centre', [[4.8862, 52.3706], [4.8897, 52.3749], [4.8961, 52.3752], [4.8986, 52.3705], [4.8931, 52.3664]]), { vehicles: ['truck-1', 'truck-2', 'truck-3'], leave: false }),
  area('museum', 'Museum quarter', 'sky', buildFeature('polygon', 'museum', [[4.8752, 52.3602], [4.8858, 52.3622], [4.8896, 52.3573], [4.8787, 52.3553]]), { enter: false, leave: false }),
];

/** Areas on the map, with who they are for and when they say something. */
@Injectable()
export class Areas {
  private readonly notices = inject(Notices);
  readonly all = signal<readonly Area[]>(START);
  /** The area in the form, not saved yet. */
  readonly draft = signal<Area | null>(null);
  readonly mode = signal<DrawMode>('select');
  readonly shapes = computed<readonly DrawFeature[]>(() => {
    const draft = this.draft();
    return this.all().filter((own) => own.id !== draft?.id).map(paint);
  });
  /** The area in the form, for the pencil on the map. */
  readonly drawing = computed<readonly DrawFeature[]>(() => (this.draft() && isDrawn(this.draft()!) ? [paint(this.draft()!)] : []));

  begin(): void {
    this.draft.set({ id: `area-${Date.now()}`, name: '', color: COLORS[this.all().length % COLORS.length].value, shape: NOTHING, vehicles: [], enter: true, leave: true });
    this.mode.set('circle');
  }

  /** A new circle around a point. */
  around(at: LngLat): void {
    this.begin();
    this.drawn(circleOf(at, 250));
  }

  open(id: string): void {
    this.draft.set(this.all().find((own) => own.id === id) ?? null);
    this.mode.set('select');
  }

  patch(change: Partial<Area>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }

  /** The map gave the area its shape. */
  drawn(shape: DrawFeature): void {
    this.patch({ shape: { ...shape, id: this.draft()?.id ?? shape.id } });
    this.mode.set('select');
  }

  redraw(mode: 'circle' | 'polygon'): void {
    this.patch({ shape: NOTHING });
    this.mode.set(mode);
  }

  save(): void {
    const draft = this.draft();
    if (!draft || !draft.name.trim() || !isDrawn(draft)) return;
    const before = this.all();
    this.all.set(before.some((own) => own.id === draft.id) ? before.map((own) => (own.id === draft.id ? draft : own)) : [...before, draft]);
    this.draft.set(null);
    this.notices.say(`${draft.name} saved`, () => this.all.set(before));
  }

  remove(id: string): void {
    const before = this.all();
    this.all.set(before.filter((own) => own.id !== id));
    this.draft.set(null);
    this.notices.say(`${before.find((own) => own.id === id)?.name ?? 'The area'} deleted`, () => this.all.set(before));
  }
}

export const circleOf = (center: LngLat, metres: number): DrawFeature => {
  const shape = buildFeature('circle', 'circle', [center, destinationPoint(center, 90, metres)]);
  return { ...shape, properties: { ...shape.properties, radius: metres } };
};
const NOTHING: DrawFeature = { type: 'Feature', id: 'nothing', properties: { shape: 'polygon' }, geometry: { type: 'Polygon', coordinates: [[]] } };
const paint = (own: Area): DrawFeature => ({ ...own.shape, id: own.id, properties: { ...own.shape.properties, color: own.color } });
export const isDrawn = (own: Area): boolean => own.shape.geometry.type === 'Polygon' && own.shape.geometry.coordinates[0].length > 3;
export const ringOf = (own: Area): readonly LngLat[] => (own.shape.geometry.type === 'Polygon' ? (own.shape.geometry.coordinates[0] as unknown as readonly LngLat[]) : []);
export function isInside(own: Area, at: LngLat): boolean {
  const { center, radius } = own.shape.properties;
  return center && radius ? haversineDistance(center, at) <= radius : pointInRing(at, ringOf(own));
}
/** `Circle, 230 m` or `Shape, 12 ha`. */
export function sizeOf(own: Area): string {
  const { radius } = own.shape.properties;
  if (radius) return `Circle of ${Math.round(radius)} m`;
  const ring = ringOf(own);
  const flat = Math.cos((ring[0]?.[1] ?? 0) * (Math.PI / 180)) * 111_320;
  const area = Math.abs(ring.reduce((sum, [x, y], index) => sum + x * flat * (ring[(index + 1) % ring.length][1] * 110_574) - ring[(index + 1) % ring.length][0] * flat * (y * 110_574), 0) / 2);
  return `Shape of ${area < 10_000 ? formatArea(area) : `${Math.round(area / 10_000)} ha`}`;
}
