import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Card } from './card';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate } from './model';
import { Faces } from './parts';
import { Staff } from './staff';
import { clock, dayWord, firstName, listed } from './words';

/** The talks with a candidate: those that were, and those to come. */
@Component({
  selector: 'ox-hrm-meetings',
  imports: [Button, Card, Faces],
  template: `
    <ox-hrm-card title="Talks">
      @if (open()) { <p-button acts size="small" severity="secondary" [text]="true" label="Plan one" (onClick)="hiring.planning.set(candidate().id)" /> }
      @if (all().length) {
        <ul class="stack">
          @for (own of all(); track own.id) {
            <li [class.past]="own.past"><div class="grow"><p class="strong">{{ own.day }}, {{ own.time }}</p><p class="small">{{ own.where }}</p><p class="small muted">{{ own.names }}</p></div><ox-hrm-faces [ids]="own.with" />@if (!own.past) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Call off the talk of ' + own.day" title="Call it off" (onClick)="hiring.cancel(own.id)" /> }</li>
          }
        </ul>
      } @else { <p class="muted small">Nothing planned.</p> }
    </ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: block; } li { display: flex; align-items: center; gap: 0.75rem; } .past { color: var(--p-text-muted-color); } .past .strong { font-weight: 500; }`],
})
export class MeetingsCard {
  protected readonly hiring = inject(Hiring);
  private readonly staff = inject(Staff);
  readonly candidate = input.required<Candidate>();
  protected readonly open = computed(() => !['hired', 'no'].includes(this.candidate().step));
  protected readonly all = computed(() => this.hiring.meetingsOf(this.candidate().id).map((own) => {
    const from = new Date(own.at);
    return { ...own, past: +from < Date.now(), day: dayWord(own.at.slice(0, 10)), time: `${clock(from)} to ${clock(new Date(+from + own.minutes * 60_000))}`, names: listed(own.with.map((id) => firstName(this.staff.person(id).name))) };
  }));
}
