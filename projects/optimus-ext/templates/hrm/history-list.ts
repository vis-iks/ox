import { Component, computed, inject, input } from '@angular/core';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { LOOK } from './look';
import type { Person } from './model';
import { PersonLink } from './parts';
import { Staff } from './staff';

/** Everything that changed about somebody, the newest first. */
@Component({
  selector: 'ox-hrm-history',
  imports: [OxTimeAgo, PersonLink],
  template: `<ol>@for (own of all(); track own.id) { <li><span class="dot"><i [class]="own.icon" aria-hidden="true"></i></span><p><ox-hrm-person bare [id]="own.by" /> {{ own.text }}@if (own.secret) { <i class="pi pi-lock muted" role="img" aria-label="Only for them and the office" title="Only for them and the office"></i> }<span class="muted small"><ox-time-ago [at]="own.at" /></span></p></li> }</ol>`,
  styles: [LOOK, `
    :host { display: block; max-width: 46rem; }
    li { position: relative; display: flex; gap: 0.75rem; padding-bottom: 1.125rem; }
    li:not(:last-child)::before { position: absolute; top: 2.25rem; bottom: 0.25rem; left: calc(1rem - 1px); border-inline-start: 2px solid var(--p-content-border-color); content: ''; }
    .dot { display: grid; flex: none; width: 2rem; height: 2rem; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--p-content-hover-background) 80%, var(--p-content-background)); color: var(--p-text-muted-color); }
    .dot i { font-size: 0.875rem; }
    p { min-width: 0; padding-top: 0.25rem; overflow-wrap: anywhere; }
    p .pi-lock { margin-inline-start: 0.375rem; font-size: 0.75rem; }
    p .small { margin-inline-start: 0.5rem; }
  `],
})
export class HistoryList {
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly all = computed(() => this.staff.eventsOf(this.person().id));
}
