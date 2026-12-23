import { Component, effect, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxLightbox, OxLightboxActions, OxLightboxInfo, OxLightboxMedia, type LightboxItem } from 'optimus-ext/lightbox';

/** A flat coloured picture as an address, so the demos need no files. */
const picture = (hue: number, width: number, height: number): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 65% 60%)"/><stop offset="1" stop-color="hsl(${hue + 60} 60% 35%)"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="${width * 0.7}" cy="${height * 0.35}" r="${height * 0.12}" fill="hsl(${hue} 80% 85%)"/></svg>`)}`;

const ITEMS: readonly LightboxItem[] = ['Harbour', 'Market', 'Station', 'Bridge', 'Library'].map((name, i) => ({
  id: `p${i}`,
  title: `${name}.jpg`,
  width: 1600,
  height: i % 2 ? 1200 : 900,
  src: picture(i * 60, 1600, i % 2 ? 1200 : 900),
  thumb: picture(i * 60, 40, 30),
  caption: `${name}, taken on a calm morning`,
  details: [
    { label: 'Size', value: `1600 × ${i % 2 ? 1200 : 900}` },
    { label: 'Taken', value: `${3 + i} May` },
  ],
}));

/**
 * Basic
 * Open it to browse: arrows, Home and End, or a swipe; the wheel, + and − or a pinch zoom; double click for the picture's own pixels; drag to pan; I toggles the info; Escape closes.
 */
@Component({
  selector: 'ox-demo-lightbox-basic',
  imports: [Button, OxLightbox],
  template: `
    <p-button label="Open the viewer" icon="pi pi-window-maximize" (onClick)="open.set(true)" />
    <ox-lightbox [items]="items" [(index)]="index" [(open)]="open" />
  `,
})
export class LightboxBasicDemo {
  readonly items = ITEMS;
  readonly index = signal(0);
  readonly open = signal(false);
}

/**
 * Slideshow
 * The page plays it: a button in the bar (`oxLightboxActions`), and a timer that moves `index` on.
 */
@Component({
  selector: 'ox-demo-lightbox-slideshow',
  imports: [Button, OxLightbox, OxLightboxActions],
  template: `
    <p-button label="Open the viewer" icon="pi pi-window-maximize" (onClick)="open.set(true)" />
    <ox-lightbox [items]="items" [(index)]="index" [(open)]="open" [infoOpen]="false" (onClose)="playing.set(false)">
      <ng-template oxLightboxActions>
        <p-button [icon]="playing() ? 'pi pi-pause' : 'pi pi-play'" [label]="playing() ? 'Pause' : 'Play'" severity="secondary" [text]="true" size="small" (onClick)="playing.set(!playing())" />
      </ng-template>
    </ox-lightbox>
  `,
})
export class LightboxSlideshowDemo {
  readonly items = ITEMS;
  readonly index = signal(0);
  readonly open = signal(false);
  readonly playing = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (!this.playing()) return;
      const next = (this.index() + 1) % ITEMS.length;
      const timer = setTimeout(() => this.index.set(next), 3000);
      onCleanup(() => clearTimeout(timer));
    });
  }
}

/**
 * Template
 * `oxLightboxMedia` draws what is inside the frame (the zoom, pan and swipe stay the viewer's), `oxLightboxInfo` the info panel and `oxLightboxActions` the buttons in the bar.
 */
@Component({
  selector: 'ox-demo-lightbox-template',
  imports: [Button, OxLightbox, OxLightboxActions, OxLightboxInfo, OxLightboxMedia],
  template: `
    <p-button label="Open the viewer" icon="pi pi-window-maximize" (onClick)="open.set(true)" />
    <ox-lightbox [items]="items" [(index)]="index" [(open)]="open">
      <ng-template oxLightboxMedia let-view>
        <span style="display: grid; place-items: center; width: 100%; height: 100%; font-size: 3rem" [style.background]="'hsl(' + view.index * 70 + ' 55% 35%)'">{{ view.index + 1 }}</span>
      </ng-template>
      <ng-template oxLightboxInfo let-view>
        <h3 style="margin: 0 0 0.5rem; font-size: 1rem">{{ view.item.title }}</h3>
        <p style="margin: 0">Item {{ view.index + 1 }} of {{ view.count }}.</p>
      </ng-template>
      <ng-template oxLightboxActions let-view>
        <p-button icon="pi pi-heart" severity="secondary" [text]="true" [rounded]="true" size="small" ariaLabel="Like" (onClick)="liked.set(view.item.title)" />
      </ng-template>
    </ox-lightbox>
    <p>Liked: {{ liked() || 'nothing yet' }}.</p>
  `,
})
export class LightboxTemplateDemo {
  readonly items = ITEMS;
  readonly index = signal(0);
  readonly open = signal(false);
  readonly liked = signal('');
}
