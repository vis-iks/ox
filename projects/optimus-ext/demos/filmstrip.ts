import { Component, computed, signal } from '@angular/core';
import { type FilmstripItem, OxFilmstrip, OxFilmstripThumb } from 'optimus-ext/filmstrip';

const PICTURE = (hue: number): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><rect width="16" height="9" fill="hsl(${hue} 55% 60%)"/><circle cx="11" cy="3" r="1.6" fill="white" opacity=".7"/><path d="M0 9 5 4l4 5z" fill="hsl(${hue} 45% 40%)"/></svg>`)}`;

const PHOTOS: readonly FilmstripItem[] = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}`, label: `Harbour ${i + 1}`, src: PICTURE(20 + i * 22), caption: `${i + 1}.4 MB` }));
const MOMENTS: readonly FilmstripItem[] = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, label: 'Dock camera', caption: `09:${String(10 + i).padStart(2, '0')}:00` }));

/**
 * Basic
 * Thumbnails from each item's `src`, drawn as they scroll near. Click, Left and Right, Home and End pick one; `[(currentId)]` is the current item and the strip scrolls it into view.
 */
@Component({
  selector: 'ox-demo-filmstrip-basic',
  imports: [OxFilmstrip],
  template: `
    <ox-filmstrip [items]="photos" [(currentId)]="current" ariaLabel="Photos" />
    <p>{{ name() }}</p>
  `,
})
export class FilmstripBasicDemo {
  readonly photos = PHOTOS;
  readonly current = signal<string | null>('p4');
  readonly name = computed(() => PHOTOS.find((photo) => photo.id === this.current())?.label);
}

/**
 * A thumbnail slot
 * An `oxFilmstripThumb` template draws the thumbnail instead of the `<img>`: the moments of a recording as a time on a tinted tile.
 */
@Component({
  selector: 'ox-demo-filmstrip-slot',
  imports: [OxFilmstrip, OxFilmstripThumb],
  template: `
    <ox-filmstrip [items]="moments" [(currentId)]="current" ariaLabel="Moments">
      <ng-template oxFilmstripThumb let-item let-current="current">
        <span style="display: grid; place-items: center; font-weight: 600" [style.background]="current ? 'var(--p-highlight-background)' : 'var(--p-content-hover-background)'">{{ item.caption }}</span>
      </ng-template>
    </ox-filmstrip>
  `,
})
export class FilmstripSlotDemo {
  readonly moments = MOMENTS;
  readonly current = signal<string | null>('m3');
}
