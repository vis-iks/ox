import { Component, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { BrowserWindow } from './browser-window';
import { WEB_PAGES } from './data-pages';
import { ExtensionWindow } from './extension';
import { Frame } from './frame';
import { LOOK, PAGE } from './look';
import { Visiting } from './visiting';
import { WebPageView } from './web-page';

/** How it works in a browser: a made-up site, and the window of the extension that fills in what belongs there. */
@Component({
  selector: 'ox-passwords-browser',
  imports: [BrowserWindow, Button, ExtensionWindow, FormsModule, Select, WebPageView],
  providers: [Visiting],
  template: `
    <div class="line wrap">
      <label for="passwords-web">Go to</label>
      <p-select class="where" size="small" appendTo="body" inputId="passwords-web" optionLabel="name" optionValue="id" [options]="$any(pages)" [ngModel]="visiting.page().id" (ngModelChange)="frame.go({ page: 'browser', part: $event })" />
      <p class="muted small grow">{{ visiting.page().try }}</p>
    </div>
    <ox-passwords-window [address]="visiting.page().address">
      <p-button bar size="small" severity="secondary" [text]="true" icon="pi pi-key" [ariaLabel]="open() ? 'Close the window of Latchkey' : 'Open the window of Latchkey'" [title]="'Latchkey'" [badge]="visiting.fitting().length ? '' + visiting.fitting().length : undefined!" (onClick)="open.set(!open())" />
      @if (visiting.offer(); as own) {
        <div class="offer" role="region" aria-label="Save this login"><i class="pi pi-key" aria-hidden="true"></i><span class="grow">Save <strong>{{ own.user }}</strong> for {{ visiting.page().name }}?</span><span class="line"><p-button size="small" severity="secondary" [text]="true" label="Not now" (onClick)="visiting.offer.set(null)" /><p-button size="small" label="Save" (onClick)="visiting.keepIt()" /></span></div>
      }
      <div class="both" [class.open]="open()">
        <ox-passwords-web-page (choose)="open.set(true)" />
        @if (open()) { <ox-passwords-extension role="region" aria-label="Window of Latchkey" /> }
      </div>
    </ox-passwords-window>
  `,
  styles: [LOOK, PAGE, `
    :host { max-width: 66rem; margin-inline: auto; }
    .where { width: 13rem; }
    label { font-size: 0.875rem; font-weight: 500; }
    .wrap .grow { flex-basis: 14rem; }
    .offer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 0.625rem 1rem; border-bottom: 1px solid var(--p-content-border-color); background: var(--p-content-hover-background); }
    .offer .grow { flex-basis: 12rem; overflow-wrap: anywhere; }
    .offer i { color: var(--p-primary-color); }
    .both { display: grid; grid-template: minmax(34rem, auto) / minmax(0, 1fr); }
    .both > * { grid-area: 1 / 1; }
    ox-passwords-extension { place-self: start end; box-sizing: border-box; width: 23rem; margin: 0.5rem 0.75rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); }
    @container ox-passwords (max-width: 54rem) { .both { grid-template: auto / minmax(0, 1fr); } .both > * { grid-area: auto; } ox-passwords-extension { place-self: auto; width: auto; margin-top: 0; } ox-passwords-web-page { min-height: 0; } }
    @container ox-passwords (min-width: 54.01rem) { .open ox-passwords-web-page { --beside: 23rem; } }
  `],
})
export class BrowserPage {
  protected readonly frame = inject(Frame);
  protected readonly visiting = inject(Visiting);
  protected readonly pages = WEB_PAGES;
  protected readonly open = linkedSignal<string, boolean>({ source: () => this.visiting.page().id, computation: () => true });
}
