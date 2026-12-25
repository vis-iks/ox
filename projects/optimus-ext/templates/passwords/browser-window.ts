import { Component, input } from '@angular/core';

/** A browser that is drawn, not real: its bar with an address, and a page under it. */
@Component({
  selector: 'ox-passwords-window',
  template: `
    <div class="bar"><span class="lights" aria-hidden="true"><i></i><i></i><i></i></span><span class="address"><i [class]="secure() ? 'pi pi-lock' : 'pi pi-exclamation-triangle'" aria-hidden="true"></i><span class="hidden">Address: </span><span class="text">{{ address() }}</span></span><ng-content select="[bar]" /></div>
    <div class="page"><ng-content /></div>
  `,
  styles: `
    :host { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-xl, 0.75rem); overflow: clip; }
    .bar { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--p-content-border-color); background: var(--p-content-hover-background); }
    .lights { display: flex; gap: 0.375rem; }
    .lights i { width: 0.625rem; height: 0.625rem; border-radius: 50%; background: var(--p-content-border-color); }
    .address { display: flex; flex: 1; align-items: center; gap: 0.5rem; min-width: 0; padding: 0.375rem 0.75rem; border-radius: 1rem; background: var(--p-content-background); font-size: 0.875rem; }
    .address .pi { color: var(--p-text-muted-color); font-size: 0.75rem; }
    .text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .page { position: relative; min-width: 0; background: var(--p-content-background); }
  `,
})
export class BrowserWindow {
  readonly address = input.required<string>();
  readonly secure = input(true);
}
