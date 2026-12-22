import { Component, signal } from '@angular/core';
import { type JustifiedItem, OxJustifiedGrid } from 'optimus-ext/justified-grid';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 9, 23, 12);
const RATIOS: readonly (readonly [number, number])[] = [[4, 3], [3, 2], [2, 3], [16, 9], [1, 1], [3, 4]];
const PHOTOS: readonly JustifiedItem[] = Array.from({ length: 60 }, (_, i) => {
  const [width, height] = RATIOS[i % RATIOS.length];
  return { id: `p${i}`, width, height, at: NOW - Math.floor(i / 6) * DAY * 2 };
});

/**
 * Basic
 * Rows filled to the width at each picture's own ratio, under day headings; the host scrolls, so give it a height.
 */
@Component({
  selector: 'ox-demo-justified-grid-basic',
  imports: [OxJustifiedGrid],
  template: `
    <ox-justified-grid style="display: block; height: 28rem" ariaLabel="Photos" [items]="photos" [now]="now" [rowHeight]="140">
      <ng-template #tile let-item><span [style.background]="hue(item.id)" style="display: block; height: 100%"></span></ng-template>
    </ox-justified-grid>
  `,
})
export class JustifiedGridBasicDemo {
  readonly photos = PHOTOS;
  readonly now = NOW;
  readonly hue = (id: string): string => `hsl(${Number(id.slice(1)) * 37} 45% 55%)`;
}

/**
 * Selection and opening
 * `selectedIds` is two-way (the check on a tile, Shift for a range, a heading's check for its day); `open` gets the item to show.
 */
@Component({
  selector: 'ox-demo-justified-grid-selection',
  imports: [OxJustifiedGrid],
  template: `
    <ox-justified-grid style="display: block; height: 28rem" ariaLabel="Photos" groupBy="month" [items]="photos" [now]="now" [rowHeight]="140" [(selectedIds)]="selected" (open)="opened.set($event.id)">
      <ng-template #tile let-item let-selected="selected"><span [style.opacity]="selected ? 0.6 : 1" [style.background]="hue(item.id)" style="display: block; height: 100%"></span></ng-template>
    </ox-justified-grid>
    <p>{{ selected().length }} selected, opened {{ opened() ?? 'nothing' }}</p>
  `,
})
export class JustifiedGridSelectionDemo {
  readonly photos = PHOTOS;
  readonly now = NOW;
  readonly hue = (id: string): string => `hsl(${Number(id.slice(1)) * 37} 45% 55%)`;
  readonly selected = signal<readonly string[]>([]);
  readonly opened = signal<string | null>(null);
}
