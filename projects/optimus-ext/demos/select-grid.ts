import { Component, signal } from '@angular/core';
import { OxSelectGrid, OxSelectGridThumb, OxSelectGridTile, type SelectGridItem } from 'optimus-ext/select-grid';

/** A flat coloured picture as an address, so the demos need no files. */
const picture = (hue: number): string => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30"><rect width="40" height="30" fill="hsl(${hue} 60% 55%)"/></svg>`)}`;

const ITEMS: readonly SelectGridItem[] = ['Harbour', 'Market', 'Station', 'Bridge', 'Library', 'Park', 'Canal', 'Square'].map((name, i) => ({
  id: `p${i}`,
  label: `${name}, ${4 + i} by 3`,
  title: name,
  caption: `${4 + i} × 3`,
  src: picture(i * 40),
  data: { hue: i * 40 },
}));

/**
 * Basic
 * Click selects, Ctrl or ⌘ toggles, Shift selects a range. Arrows move, Space toggles, Ctrl+A selects all, Escape clears, Enter or a double click opens.
 */
@Component({
  selector: 'ox-demo-select-grid-basic',
  imports: [OxSelectGrid],
  template: `
    <ox-select-grid [items]="items" [(selectedIds)]="selected" ariaLabel="Places" (onOpen)="opened.set($event.title ?? '')" />
    <p>{{ selected().length }} selected. Opened: {{ opened() || 'nothing' }}.</p>
  `,
})
export class SelectGridBasicDemo {
  readonly items = ITEMS;
  readonly selected = signal<readonly string[]>(['p1']);
  readonly opened = signal('');
}

/**
 * Pictures
 * An item with a `src` draws its picture once the tile is near the viewport; `currentId` rings the one a page has open, and `minTileWidth` sets the columns.
 */
@Component({
  selector: 'ox-demo-select-grid-pictures',
  imports: [OxSelectGrid],
  template: `<ox-select-grid [items]="items" [minTileWidth]="96" currentId="s2" ariaLabel="Swatches" />`,
})
export class SelectGridPicturesDemo {
  readonly items: readonly SelectGridItem[] = [0, 1, 2, 3, 4, 5].map((i) => ({
    id: `s${i}`,
    label: `Swatch ${i + 1}`,
    title: `Swatch ${i + 1}`,
    src: picture(i * 55),
  }));
}

/**
 * Template
 * `oxSelectGridThumb` draws the thumbnail's content and `oxSelectGridTile` the whole tile, with the tile's state resolved. The option, its name, its selection and the keys stay the grid's.
 */
@Component({
  selector: 'ox-demo-select-grid-template',
  imports: [OxSelectGrid, OxSelectGridThumb, OxSelectGridTile],
  template: `
    <ox-select-grid [items]="items" [minTileWidth]="110" ariaLabel="Places with a badge">
      <ng-template oxSelectGridThumb let-view>
        <span style="position: absolute; inset: 0; display: grid; place-items: center; font-size: 1.5rem" [style.background]="'hsl(' + hue(view.item) + ' 55% 60% / 0.5)'">{{ view.item.title?.charAt(0) }}</span>
      </ng-template>
    </ox-select-grid>
    <ox-select-grid [items]="items.slice(0, 3)" [minTileWidth]="110" ariaLabel="Places, text only" style="margin-top: 1rem">
      <ng-template oxSelectGridTile let-view><strong>{{ view.index + 1 }}. {{ view.item.title }}</strong> <span>{{ view.selected ? '(selected)' : '' }}</span></ng-template>
    </ox-select-grid>
  `,
})
export class SelectGridTemplateDemo {
  readonly items = ITEMS;
  protected hue(item: SelectGridItem): number {
    return (item.data as { hue: number }).hue;
  }
}
