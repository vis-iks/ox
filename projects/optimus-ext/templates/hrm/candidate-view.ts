import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { CandidateLog } from './candidate-log';
import { CandidateSteps } from './candidate-steps';
import { Card } from './card';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate } from './model';
import { MeetingsCard } from './meetings-card';
import { STEPS } from './names';
import { Office } from './office';
import { Face, PersonLink } from './parts';
import { ScoresCard } from './scores-card';
import { since } from './words';

/** One candidate: what they wrote, what we think, the talks, and everything that happened. */
@Component({
  selector: 'ox-hrm-candidate',
  imports: [Button, CandidateLog, CandidateSteps, Card, Face, MeetingsCard, PersonLink, ScoresCard, Tag],
  template: `
    @let own = candidate();
    <header>
      <ox-hrm-face size="4.5rem" [name]="own.name" />
      <div class="grow">
        <div class="line wrap"><h2>{{ own.name }}</h2>@if (own.step === 'no') { <p-tag severity="secondary" [value]="'Not this time: ' + own.why?.toLowerCase()" /> } @else if (own.step === 'hired') { <p-tag severity="success" value="Hired" /> }</div>
        <p class="muted">{{ job().title }}, {{ office.team(job().team).name }}</p>
        <p class="line wrap small muted facts"><span>Wrote {{ ago(own.made) }}</span><span>Found us by: {{ own.source.toLowerCase() }}</span></p>
      </div>
      <div class="line acts">
        @if (own.step === 'no') { <p-button size="small" severity="secondary" [outlined]="true" label="Give them another chance" (onClick)="hiring.move(own.id, 'call')" /> }
        @else if (own.step !== 'hired') {
          <p-button size="small" severity="secondary" [outlined]="true" label="Say no" (onClick)="hiring.refusing.set(own.id)" />
          @if (next(); as step) { <p-button size="small" [label]="step.id === 'hired' ? (hr() ? 'Hire' : 'Ask the office to hire') : 'On to: ' + step.name.toLowerCase()" (onClick)="hiring.move(own.id, step.id)" /> }
        }
      </div>
    </header>
    <ox-hrm-steps [candidate]="own" />
    <div class="columns">
      <div class="stack">
        <ox-hrm-scores [candidate]="own" />
        <ox-hrm-candidate-log [candidate]="own" />
      </div>
      <div class="stack">
        <ox-hrm-card title="How to reach them"><ul class="reach"><li><i class="pi pi-envelope" aria-hidden="true"></i><a class="link" [href]="'mailto:' + own.email">{{ own.email || '–' }}</a></li><li><i class="pi pi-phone" aria-hidden="true"></i><a class="link" [href]="'tel:' + own.phone.split(' ').join('')">{{ own.phone || '–' }}</a></li></ul></ox-hrm-card>
        <ox-hrm-meetings [candidate]="own" />
        <ox-hrm-card title="What they wrote"><p class="letter">{{ own.letter || 'Nothing yet.' }}</p></ox-hrm-card>
        @if (own.past.length) { <ox-hrm-card title="Before this"><ul class="stack tight">@for (past of own.past; track $index) { <li><p class="strong">{{ past.role }}</p><p class="small muted">{{ past.at }}, {{ past.years }}</p></li> }</ul></ox-hrm-card> }
        <ox-hrm-card title="The job"><dl><dt>Lead</dt><dd><ox-hrm-person small [id]="job().lead" /></dd><dt>Where</dt><dd>{{ office.where(job().place)?.name }}</dd><dt>Hours</dt><dd>{{ job().hours }} a week</dd></dl></ox-hrm-card>
      </div>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
    header { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 1rem 1.25rem; }
    header .grow { flex-basis: 18rem; }
    .facts { gap: 0.25rem 1rem; margin-top: 0.375rem; }
    .columns { display: grid; grid-template-columns: minmax(0, 1fr) 21rem; align-items: start; gap: 1.25rem; }
    .reach { display: grid; gap: 0.5rem; }
    .reach li { display: flex; align-items: center; gap: 0.625rem; min-width: 0; overflow-wrap: anywhere; }
    .reach i { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .letter { white-space: pre-line; overflow-wrap: anywhere; }
    dl { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.375rem 1.5rem; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @container (max-width: 56rem) { .columns { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class CandidateView {
  protected readonly hiring = inject(Hiring);
  protected readonly office = inject(Office);
  readonly candidate = input.required<Candidate>();
  protected readonly ago = since;
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly job = computed(() => this.hiring.job(this.candidate().job));
  protected readonly next = computed(() => STEPS[STEPS.findIndex(({ id }) => id === this.candidate().step) + 1]);
}
