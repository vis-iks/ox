import { Component, inject, input } from '@angular/core';
import { Safe } from './safe';
import { LOOK } from './look';
import { shortAddress } from './matching';
import type { Item } from './model';
import { MATCHES } from './names';
import { isPlain } from './troubles';

/** The websites of a login: open one, and see on which pages it is offered. */
@Component({
  selector: 'ox-passwords-sites',
  template: `
    <header><h3 class="grow">Websites</h3></header>
    <ul class="rows">
      @for (site of item().sites; track $index) {
        <li>
          <i class="pi pi-globe muted" aria-hidden="true"></i>
          <span class="two-lines">
            @if (site.match === 'pattern') { <span class="cut code">{{ site.address }}</span> }
            @else { <a class="link cut" [href]="site.address" target="_blank" rel="noopener noreferrer" (click)="safe.use(item().id)">{{ short(site.address) }}</a> }
            <span class="muted small">{{ matches[site.match].detail }}@if (plain(site.address)) {<span class="bad">. Not a secure address</span>}</span>
          </span>
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `:host { display: block; } a { display: block; }`],
  host: { class: 'box', role: 'region', 'aria-label': 'Websites' },
})
export class ItemSites {
  protected readonly safe = inject(Safe);
  readonly item = input.required<Item>();
  protected readonly matches = MATCHES;
  protected readonly short = shortAddress;
  protected readonly plain = isPlain;
}
