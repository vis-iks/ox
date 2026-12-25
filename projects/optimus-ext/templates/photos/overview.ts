import { Component, computed, inject, input, output } from '@angular/core';
import { Library } from './library';
import type { Photo } from './model';
import { Picture } from './parts';
import { count, listed, monthName } from './words';

interface Part {
  readonly key: string;
  readonly name: string;
  readonly at: Date;
  readonly many: number;
  readonly towns: string;
  readonly photos: readonly Photo[];
}
/** The timeline from far away: a card for each year or month, with a few of its best. Pressing one goes closer. */
@Component({
  selector: 'ox-photos-overview',
  imports: [Picture],
  template: `
    <ul [class.months]="by() === 'month'">
      @for (part of parts(); track part.key) {
        <li><button type="button" (click)="closer.emit(part.at)">
          <span class="pictures" [class.few]="part.photos.length < 5">@for (photo of part.photos; track photo.id) { <ox-photos-picture [photo]="photo" /> }</span>
          <strong>{{ part.name }}</strong><span class="about">{{ part.towns }}</span><span class="about">{{ many(part.many) }}</span>
        </button></li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; height: 100%; overflow: auto; box-sizing: border-box; padding: 1rem 1.5rem 3rem; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr)); gap: 1.5rem; margin: 0; padding: 0; list-style: none; }
    ul.months { grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }
    button { display: grid; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; border-radius: var(--p-border-radius-xl); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 3px; }
    .pictures { display: grid; grid-template: repeat(2, minmax(0, 1fr)) / 2fr 1fr 1fr; gap: 3px; aspect-ratio: 16 / 9; margin-bottom: 0.625rem; border-radius: var(--p-border-radius-xl); overflow: clip; }
    .pictures > :first-child { grid-row: span 2; }
    .pictures.few { grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
    .pictures.few > :first-child { grid-row: auto; }
    .pictures.few > :nth-child(n + 2) { display: none; }
    button:hover .pictures { filter: brightness(1.06); }
    strong { font-size: 1.125rem; font-weight: 600; }
    .about { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 40rem) { :host { padding: 1rem; } }
  `,
})
export class Overview {
  private readonly library = inject(Library);
  readonly by = input.required<'year' | 'month'>();
  readonly closer = output<Date>();
  protected readonly many = (many: number): string => count(many, 'item');
  protected readonly parts = computed<readonly Part[]>(() => {
    const all = new Map<string, Photo[]>();
    for (const own of this.library.timeline()) {
      const key = this.by() === 'year' ? String(own.at.getFullYear()) : `${own.at.getFullYear()}-${own.at.getMonth()}`;
      all.set(key, [...(all.get(key) ?? []), own]);
    }
    return [...all].map(([key, photos]) => {
      const towns = new Map<string, number>();
      for (const { spot } of photos) if (spot) towns.set(spot.town, (towns.get(spot.town) ?? 0) + 1);
      const most = [...towns].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([town]) => town);
      const good = photos.filter(({ sharp, sketch }) => sharp > 0.3 && !['paper', 'screenshot', 'whiteboard'].includes(sketch?.scene ?? ''));
      const loved = good.filter(({ favourite }) => favourite);
      const pick = [...new Set([...loved.slice(0, 5), ...Array.from({ length: 5 }, (_, at) => good[Math.floor(((at + 0.5) / 5) * good.length)])])].filter(Boolean).slice(0, 5);
      return { key, name: this.by() === 'year' ? key : monthName(photos[0].at), at: photos[0].at, many: photos.length, towns: listed(most), photos: pick };
    });
  });
}
