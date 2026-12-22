import { Component, signal } from '@angular/core';
import { type HexSelection, OxHexByte, OxHexView } from 'optimus-ext/hex-view';

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x40, 0x00, 0x00, 0x00, 0x40, 0x08, 0x06, 0x00, 0x00, 0x00, 0xaa, 0x69, 0x71, 0xde,
]);
const EVENT = JSON.stringify({ event: 'stock.reserved', reservationId: 'RSV-7311', quantity: 3 });

/**
 * Basic
 * Offsets, hex bytes and their ASCII side by side. A text is shown as its UTF-8 bytes; a narrow space shows eight bytes a row instead of sixteen.
 */
@Component({
  selector: 'ox-demo-hex-view-basic',
  imports: [OxHexView],
  template: `<ox-hex-view [data]="payload" />`,
})
export class HexViewBasicDemo {
  readonly payload = EVENT;
}

/**
 * Selection
 * Click a byte in either column, Shift+click or Shift+arrows to extend, Escape to clear. The selection is two-way and can be copied as hex.
 */
@Component({
  selector: 'ox-demo-hex-view-selection',
  imports: [OxHexView],
  template: `<ox-hex-view [data]="bytes" [bytesPerRow]="8" [(selection)]="selection" />`,
})
export class HexViewSelectionDemo {
  readonly bytes = PNG;
  readonly selection = signal<HexSelection | null>({ anchor: 1, cursor: 3 });
}

/**
 * Template
 * `oxHexByte` draws the text of a byte (here in binary) and `oxHexOffset` a row's offset; the cells, the selection and their spoken names stay.
 */
@Component({
  selector: 'ox-demo-hex-view-template',
  imports: [OxHexView, OxHexByte],
  template: `
    <ox-hex-view [data]="bytes" [bytesPerRow]="4" [showSize]="false">
      <ng-template oxHexByte let-view>{{ view.char === '.' ? '··' : view.char + ' ' }}</ng-template>
    </ox-hex-view>
  `,
})
export class HexViewTemplateDemo {
  readonly bytes = new TextEncoder().encode('Hello, hex view!');
}
