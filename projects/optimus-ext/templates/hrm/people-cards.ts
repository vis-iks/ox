import { Component, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { Face, PlaceLink, Today } from './parts';

/** Everybody with a picture, what they do and where they are today. */
@Component({
  selector: 'ox-hrm-cards',
  imports: [Face, PlaceLink, Tag, Today],
  template: `
    <ul>
      @for (own of people(); track own.id) {
        <li class="box">
          <ox-hrm-face size="large" [id]="own.id" />
          <div class="grow"><a class="link strong" [oxPlace]="{ page: 'people', person: own.id }">{{ own.name }}</a><p class="muted small cut">{{ own.role }}</p></div>
          <p-tag severity="secondary" [value]="office.team(own.team).name" />
          <ox-hrm-today class="muted small" [id]="own.id" />
          <span class="line reach"><a [href]="'mailto:' + own.email" [attr.aria-label]="'Mail ' + own.name" title="Mail"><i class="pi pi-envelope" aria-hidden="true"></i></a>@if (own.phone) { <a [href]="'tel:' + own.phone.split(' ').join('')" [attr.aria-label]="'Call ' + own.name" [title]="own.phone"><i class="pi pi-phone" aria-hidden="true"></i></a> }</span>
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1rem; padding-bottom: 1rem; }
    li { position: relative; display: grid; align-content: start; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.75rem; padding: 1rem; background: var(--p-content-background); transition: border-color var(--p-transition-duration); }
    li:hover { border-color: var(--p-primary-color); }
    li:focus-within:has(.strong:focus-visible) { border-color: var(--p-primary-color); }
    /* The whole card opens the person; what is on it stays pressable. */
    .strong::after { position: absolute; inset: 0; content: ''; }
    .grow { grid-column: 2 / -1; }
    p-tag { grid-column: 1 / 3; justify-self: start; }
    ox-hrm-today { grid-column: 1 / 3; grid-row: 3; max-width: 100%; }
    .reach { position: relative; z-index: 1; grid-column: 3; grid-row: 2 / 4; align-self: end; gap: 0.25rem; }
    .reach a { display: grid; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; color: var(--p-text-muted-color); text-decoration: none; }
    .reach a:hover { background: var(--p-content-hover-background); color: var(--p-primary-color); }
  `],
})
export class PeopleCards {
  protected readonly office = inject(Office);
  readonly people = input.required<readonly Person[]>();
}
