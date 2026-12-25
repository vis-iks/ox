import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Received } from './model';
import { Reports, personOf } from './reports';
import { since } from './widget/words';

/** Reports that say the same: those under this one, and those that could be. */
@Component({
  selector: 'ox-feedback-doubles',
  imports: [Button],
  template: `
    @if (doubles().length) {
      <section><h3>Under this one</h3><ul>
        @for (one of doubles(); track one.id) { <li class="line"><span class="grow"><span class="title">{{ one.title }}</span><span class="muted small">{{ person(one.by).name }}, {{ since(one.at) }}</span></span><p-button size="small" severity="secondary" [text]="true" label="Take out" [ariaLabel]="'Take number ' + one.number + ' out'" (onClick)="reports.split(one.id)" /></li> }
      </ul></section>
    }
    @if (alike().length) {
      <section><h3>Looks like this one</h3><ul>
        @for (one of alike(); track one.id) { <li class="line"><button type="button" class="grow open" (click)="desk.show('reports', one.id)"><span class="title">{{ one.title }}</span><span class="muted small">Number {{ one.number }}, {{ person(one.by).name }}</span></button><p-button size="small" severity="secondary" [outlined]="true" label="Same thing" [ariaLabel]="'Put this under number ' + one.number" (onClick)="reports.merge(own().id, one.id)" /></li> }
      </ul></section>
    }
  `,
  styles: [LOOK, `
    :host, ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    :host:not(:has(section)) { display: none; }
    section { display: grid; gap: 0.5rem; }
    .title { display: block; overflow-wrap: anywhere; }
    .open { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .open:hover .title { color: var(--p-primary-color); }
    .open:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `],
})
export class ReportDoubles {
  readonly own = input.required<Received>();
  protected readonly reports = inject(Reports);
  protected readonly desk = inject(Desk);
  protected readonly doubles = computed(() => this.reports.doubles(this.own().id));
  protected readonly alike = computed(() => this.reports.alike(this.own()));
  protected readonly person = personOf;
  protected readonly since = since;
}
