import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { type FacetGroup, type FacetSelection, OxFacets } from 'optimus-ext/facets';
import { type JustifiedItem, OxJustifiedGrid } from 'optimus-ext/justified-grid';
import { type LightboxItem, OxLightbox } from 'optimus-ext/lightbox';
import { OX_PAGE_LAYOUT_IMPORTS, PAGE_LAYOUT_NARROW_QUERY } from 'optimus-ext/page-layout';
import { OxSelectionBar } from 'optimus-ext/selection-bar';

interface Photo extends JustifiedItem {
  readonly title: string;
  readonly place: string;
  readonly album: string;
  readonly src: string;
}

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 15, 12);
const PLACES = ['Harbour', 'Market', 'Station', 'Bridge'];
const ALBUMS = ['Autumn', 'Work', 'Family'];
const SIZES: readonly (readonly [number, number])[] = [[1600, 1200], [1500, 1000], [1000, 1500], [1600, 900], [1200, 1200], [900, 1200]];

/** A coloured picture as an address, so this page needs no files. */
const picture = (hue: number, width: number, height: number): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 62%)"/><stop offset="1" stop-color="hsl(${hue + 50} 50% 36%)"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="${width * 0.7}" cy="${height * 0.35}" r="${height * 0.12}" fill="hsl(${hue} 75% 86%)"/></svg>`)}`;

const PHOTOS: readonly Photo[] = Array.from({ length: 48 }, (_, i) => {
  const [width, height] = SIZES[i % SIZES.length];
  const place = PLACES[(i * 7) % PLACES.length];
  return { id: `p${i}`, title: `${place} ${i + 1}`, place, album: ALBUMS[i % ALBUMS.length], width, height, at: NOW - Math.floor(i / 7) * DAY * 3, src: picture((i * 47) % 360, width, height) };
});

/**
 * A media library: filters and counts at the side, the pictures in filled rows by day, a bar for what
 * is selected and a viewer. Replace `PHOTOS` with your own data, and delete or download for real in
 * `remove()` and `download()`.
 */
@Component({
  selector: 'ox-media-library-page',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, OX_PAGE_LAYOUT_IMPORTS, OxEmptyState, OxFacets, OxJustifiedGrid, OxLightbox, OxSelectionBar],
  styles: `
    :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .side { padding: 1rem; }
    .bar { display: flex; flex: none; align-items: center; gap: 0.75rem; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .bar p-iconfield { flex: 0 1 20rem; }
    .bar input { width: 100%; }
    .count { margin-left: auto; color: var(--p-text-muted-color); font-size: 0.8125rem; white-space: nowrap; }
    .grid { position: relative; display: flex; flex: 1 1 0; flex-direction: column; min-height: 0; }
    ox-justified-grid { flex: 1 1 0; min-height: 0; padding: 0 1rem; }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
  `,
  template: `
    <ox-page-layout [sideHidden]="!filters()">
      <aside oxPageSide class="side" aria-label="Filters"><ox-facets [groups]="groups()" [(selected)]="picked" /></aside>
      <section oxPageMain flush aria-label="Pictures">
        <div class="bar">
          <p-button size="small" severity="secondary" [outlined]="filters()" [text]="!filters()" icon="pi pi-filter" ariaLabel="Filters" [attr.aria-pressed]="filters()" (onClick)="filters.set(!filters())" />
          <p-iconfield>
            <p-inputicon class="pi pi-search" />
            <input pInputText type="search" pSize="small" placeholder="Search by title" aria-label="Search by title" [(ngModel)]="search" />
          </p-iconfield>
          <span class="count" role="status">{{ shown().length }} pictures</span>
        </div>
        <div class="grid">
          @if (shown().length > 0) {
            <ox-justified-grid ariaLabel="Pictures" [items]="shown()" [now]="now" [rowHeight]="170" [labelFor]="label" [(selectedIds)]="selected" (open)="show($event)">
              <ng-template #tile let-item><img [src]="item.src" alt="" loading="lazy" /></ng-template>
            </ox-justified-grid>
          } @else {
            <ox-empty-state title="No pictures match" text="Try fewer filters or another word." actionLabel="Clear the filters" (onAction)="clear()" />
          }
          <ox-selection-bar floating [count]="selected().length" [total]="shown().length" (onClear)="selected.set([])">
            <p-button size="small" icon="pi pi-download" label="Download" (onClick)="download()" />
            <p-button size="small" severity="danger" [outlined]="true" icon="pi pi-trash" label="Delete" (onClick)="remove()" />
          </ox-selection-bar>
        </div>
      </section>
    </ox-page-layout>
    <ox-lightbox [items]="viewer()" [(index)]="index" [(open)]="open" />
  `,
})
export class MediaLibraryPage {
  readonly now = NOW;
  private readonly photos = signal(PHOTOS);
  /** The filters are out of the way on a phone until they are asked for. */
  readonly filters = signal(typeof matchMedia !== 'function' || !matchMedia(PAGE_LAYOUT_NARROW_QUERY).matches);
  readonly search = signal('');
  readonly picked = signal<FacetSelection>({});
  readonly selected = signal<readonly string[]>([]);
  readonly index = signal(0);
  readonly open = signal(false);

  readonly shown = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.photos().filter((photo) => photo.title.toLowerCase().includes(text) && this.allows('place', photo.place) && this.allows('album', photo.album));
  });
  /** A count says what ticking the value would show: its own group is left out. */
  readonly groups = computed<readonly FacetGroup[]>(() => [this.group('place', 'Place', PLACES, 'album'), this.group('album', 'Album', ALBUMS, 'place')]);
  readonly viewer = computed<readonly LightboxItem[]>(() =>
    this.shown().map((photo) => ({ id: photo.id, title: photo.title, width: photo.width, height: photo.height, src: photo.src, details: [{ label: 'Place', value: photo.place }, { label: 'Album', value: photo.album }, { label: 'Size', value: `${photo.width} × ${photo.height}` }] })),
  );
  readonly label = (photo: Photo): string => photo.title;

  private allows(key: 'place' | 'album', value: string): boolean {
    const values = this.picked()[key] ?? [];
    return values.length === 0 || values.includes(value);
  }

  private group(key: 'place' | 'album', label: string, values: readonly string[], other: 'place' | 'album'): FacetGroup {
    const pool = this.photos().filter((photo) => this.allows(other, photo[other]));
    return { key, label, values: values.map((value) => ({ value, label: value, count: pool.filter((photo) => photo[key] === value).length })) };
  }

  show(photo: Photo): void {
    this.index.set(this.shown().findIndex((other) => other.id === photo.id));
    this.open.set(true);
  }

  clear(): void {
    this.search.set('');
    this.picked.set({});
  }

  remove(): void {
    const gone = new Set(this.selected());
    this.photos.update((photos) => photos.filter((photo) => !gone.has(photo.id)));
    this.selected.set([]);
  }

  download(): void {
    for (const photo of this.photos().filter((candidate) => this.selected().includes(candidate.id))) {
      const link = document.createElement('a');
      link.href = photo.src;
      link.download = `${photo.title}.svg`;
      link.click();
    }
  }
}
