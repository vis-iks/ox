import { Component, computed, inject, input } from '@angular/core';
import { Hiring } from './hiring';
import type { Candidate } from './model';
import { STEPS } from './names';
import { count, daysBetween, today } from './words';

/** The steps to a job: how far somebody is, and a press takes them to another one. */
@Component({
  selector: 'ox-hrm-steps',
  template: `
    <ol>
      @for (step of steps; track step.id; let at = $index) {
        <li [class.past]="at < reached()" [class.now]="at === reached()">
          <button type="button" [attr.aria-current]="at === reached() ? 'step' : null" (click)="at !== reached() && hiring.move(candidate().id, step.id)"><span class="name">{{ step.name }}</span>@if (at === reached()) { <span class="days">{{ days() }}</span> }</button>
        </li>
      }
    </ol>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    ol { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 0.375rem; margin: 0; padding: 0; list-style: none; }
    button { display: grid; align-content: start; gap: 0.125rem; width: 100%; height: 100%; padding: 0.5rem 0.25rem 0.25rem; border: 0; border-top: 0.25rem solid var(--p-content-border-color); border-radius: var(--p-border-radius-xs); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; transition: background var(--p-transition-duration); }
    button:hover { background: var(--p-content-hover-background); color: var(--p-content-hover-color); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: var(--p-focus-ring-offset); box-shadow: var(--p-focus-ring-shadow); }
    .past button, .now button { border-top-color: var(--p-primary-color); }
    .now button { color: var(--p-text-color); font-weight: 600; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .days { color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 400; }
    @container (max-width: 34rem) { li:not(.now) .name { visibility: hidden; } li.now .name { overflow: visible; } }
  `,
})
export class CandidateSteps {
  protected readonly hiring = inject(Hiring);
  readonly candidate = input.required<Candidate>();
  protected readonly steps = STEPS.filter(({ id }) => id !== 'no');
  /** Somebody you said no to has reached nothing. */
  protected readonly reached = computed(() => this.steps.findIndex(({ id }) => id === this.candidate().step));
  protected readonly days = computed(() => {
    const days = Math.max(0, daysBetween(this.candidate().since.slice(0, 10), today()));
    return days ? count(days, 'day') : 'Today';
  });
}
