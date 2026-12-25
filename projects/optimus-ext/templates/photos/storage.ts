import { Component, computed, inject } from '@angular/core';
import { MeterGroup } from '@openng/optimus-ui/metergroup';
import { Library, PLAN } from './library';
import { LOOK } from './look';
import type { Photo } from './model';
import { PlaceLink } from './parts';
import { size, sum } from './words';

const bytesOf = (photos: readonly Photo[]): number => sum(photos.map(({ bytes }) => bytes));
/** How full the plan is, with what, and which years took the most. */
@Component({
  selector: 'ox-photos-storage',
  imports: [MeterGroup, PlaceLink],
  template: `
    <section><div><h2>{{ used() }} of {{ plan }}</h2><p class="muted">{{ left() }}</p></div><p-metergroup [value]="parts()" [max]="100" /></section>
    <section><h2>By year</h2>
      <ul>@for (own of years(); track own.year) { <li><a [oxPlace]="{ page: 'search', words: own.year }" [attr.aria-label]="own.year + ', ' + own.much"><span class="number">{{ own.year }}</span><span class="bar" aria-hidden="true"><b [style.width.%]="own.photos"></b><b class="film" [style.width.%]="own.films"></b></span><span class="number muted much">{{ own.much }}</span></a></li> }</ul>
      <p class="muted small legend"><span><i></i>Photos</span><span><i class="film"></i>Videos</span></p>
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem; max-width: 52rem; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    li a { display: grid; grid-template-columns: 3rem minmax(0, 1fr) 5rem; align-items: center; gap: 0.75rem; padding: 0.375rem 0.5rem; margin-inline: -0.5rem; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    li a:hover { background: var(--p-content-hover-background); }
    .bar { display: flex; gap: 2px; height: 0.75rem; }
    .bar b { border-radius: 2px; background: var(--p-primary-color); }
    .legend .film, .bar .film { background: light-dark(var(--p-blue-400), var(--p-blue-500)); }
    .much { text-align: end; }
    .legend { display: flex; gap: 1.25rem; }
    .legend span { display: inline-flex; align-items: center; gap: 0.5rem; }
    .legend i { width: 0.625rem; height: 0.625rem; border-radius: 2px; }
    .legend i:not(.film) { background: var(--p-primary-color); }
  `],
})
export class Storage {
  private readonly library = inject(Library);
  protected readonly plan = size(PLAN);
  protected readonly used = computed(() => size(this.library.used()));
  protected readonly left = computed(() => `${size(Math.max(0, PLAN - this.library.used()))} left. What others share with you does not count.`);
  private readonly own = computed(() => this.library.photos().filter(({ owner }) => owner === 'me'));
  protected readonly parts = computed(() => {
    const [bin, here] = [this.own().filter(({ binned }) => binned), this.own().filter(({ binned }) => !binned)];
    const part = (label: string, color: string, photos: readonly Photo[]) => ({ label: `${label}, ${size(bytesOf(photos))}`, color, value: Math.round((bytesOf(photos) / PLAN) * 1000) / 10 });
    return [part('Photos', 'var(--p-primary-color)', here.filter(({ kind }) => kind === 'photo')), part('Videos', 'light-dark(var(--p-blue-400), var(--p-blue-500))', here.filter(({ kind }) => kind === 'video')), part('Moving pictures', 'light-dark(var(--p-purple-400), var(--p-purple-500))', here.filter(({ kind }) => kind === 'moving')), part('In the bin', 'var(--p-text-muted-color)', bin)];
  });
  protected readonly years = computed(() => {
    const all = new Map<number, Photo[]>();
    for (const own of this.own()) all.set(own.at.getFullYear(), [...(all.get(own.at.getFullYear()) ?? []), own]);
    const most = Math.max(1, ...[...all.values()].map(bytesOf));
    return [...all].sort((a, b) => b[0] - a[0]).map(([year, photos]) => { const films = bytesOf(photos.filter(({ kind }) => kind === 'video')); const total = bytesOf(photos); return { year: String(year), much: size(total), photos: ((total - films) / most) * 100, films: (films / most) * 100 }; });
  });
}
