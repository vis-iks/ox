import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';

const BOX = 'display: flex; flex-direction: column; height: 18rem; border: 1px solid var(--p-content-border-color)';

/**
 * Basic
 * A list at the side, the open item between, and the main part; each scrolls on its own. In a narrow window the open item takes the list's place.
 */
@Component({
  selector: 'ox-demo-page-layout-basic',
  imports: [Button, OX_PAGE_LAYOUT_IMPORTS],
  template: `
    <div style="${BOX}">
      <ox-page-layout>
        <aside oxPageSide><p-button label="Utrecht" [text]="true" (onClick)="open.set(true)" /></aside>
        @if (open()) {
          <section oxPageDetail><p-button label="Close" [text]="true" (onClick)="open.set(false)" /></section>
        }
        <div oxPageMain>Map</div>
      </ox-page-layout>
    </div>
  `,
})
export class PageLayoutBasicDemo {
  readonly open = signal(true);
}

/**
 * One at a time
 * With `narrow="one"` a narrow window shows the list, or the open item with a way back (`oxPageBack`). `narrowQuery` makes this example narrow at any width.
 */
@Component({
  selector: 'ox-demo-page-layout-one',
  imports: [Button, OX_PAGE_LAYOUT_IMPORTS],
  template: `
    <div style="${BOX}; max-width: 24rem">
      <ox-page-layout narrow="one" narrowQuery="all" [(view)]="view">
        <aside oxPageSide><p-button label="Open the letter" [text]="true" (onClick)="view.set('main')" /></aside>
        <section oxPageMain>
          <button type="button" oxPageBack aria-label="Back to the list"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
          <p>The letter.</p>
        </section>
      </ox-page-layout>
    </div>
  `,
})
export class PageLayoutOneDemo {
  readonly view = signal<'side' | 'main'>('side');
}
