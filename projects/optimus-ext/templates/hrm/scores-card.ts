import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Card } from './card';
import { Hiring } from './hiring';
import { LOOK } from './look';
import type { Candidate } from './model';
import { MARK_WORDS, VERDICTS } from './names';
import { Office } from './office';
import { Face, PersonLink } from './parts';
import { ScoreForm } from './score-form';
import { Staff } from './staff';
import { firstName, listed } from './words';

/** What everybody who met a candidate thinks, side by side. You see it once you have said what you think yourself. */
@Component({
  selector: 'ox-hrm-scores',
  imports: [Button, Card, Face, OxTimeAgo, PersonLink, ScoreForm, Tag],
  template: `
    <ox-hrm-card title="What we think">
      @if (sees() && average(); as mark) { <span acts class="line small of"><strong>{{ mark }}</strong><span class="muted">of 5</span></span> }
      @if (!writing() && ended() === false) { <p-button acts size="small" severity="secondary" [text]="true" [label]="mine() ? 'Change yours' : 'Say what you think'" (onClick)="writing.set(true)" /> }
      <div class="stack">
        @if (writing()) { <ox-hrm-score-form [candidate]="candidate()" [closable]="!asked() || !!mine()" (done)="writing.set(false)" /> }
        @if (!sees()) { <p class="hint small"><i class="pi pi-eye-slash" aria-hidden="true"></i>{{ scores().length ? names() + ' already said what they think. You see it after yours, so nobody copies.' : 'The others see yours after they have given theirs.' }}</p> }
        @else if (scores().length) {
          <div class="scroll">
            <table>
              <thead><tr><td></td>@for (own of scores(); track own.id) { <th scope="col"><span class="line"><ox-hrm-face size="small" [id]="own.by" />{{ first(staff.person(own.by).name) }}</span></th> }@if (scores().length > 1) { <th scope="col">Average</th> }</tr></thead>
              <tbody>@for (row of rows(); track row.name) { <tr><th scope="row">{{ row.name }}</th>@for (mark of row.marks; track $index) { <td><span class="mark number" [style.--much]="mark ? mark * 9 + '%' : '0%'" [title]="words[mark ?? 0]">{{ mark ?? '–' }}</span></td> }@if (scores().length > 1) { <td class="strong number">{{ row.average }}</td> }</tr> }</tbody>
            </table>
          </div>
          <ul class="stack">@for (own of scores(); track own.id) { <li><div class="line wrap small"><ox-hrm-person small [id]="own.by" /><p-tag [severity]="verdicts[own.verdict].severity" [icon]="verdicts[own.verdict].icon" [value]="verdicts[own.verdict].name" /><span class="muted"><ox-time-ago [at]="own.at" /></span></div>@if (own.text) { <p>{{ own.text }}</p> }</li> }</ul>
        } @else if (!writing()) { <p class="muted small">Nobody has given marks yet.</p> }
        @if (late()) { <p class="muted small">Still to come: {{ late() }}.</p> }
      </div>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .hint { display: flex; align-items: baseline; gap: 0.5rem; padding: 0.625rem 0.875rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .of { gap: 0.25rem; }
    .scroll { overflow-x: auto; }
    table { border-collapse: collapse; font-size: 0.875rem; }
    th { padding: 0.375rem 1rem 0.375rem 0; font-weight: 500; text-align: start; white-space: nowrap; }
    td { padding: 0.25rem 1rem 0.25rem 0; }
    .mark { display: grid; width: 2rem; height: 1.625rem; place-content: center; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-primary-color) var(--much), var(--p-content-background)); font-weight: 600; }
    li { display: grid; gap: 0.375rem; }
    li p { max-width: 44rem; }
  `],
})
export class ScoresCard {
  private readonly hiring = inject(Hiring);
  private readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  readonly candidate = input.required<Candidate>();
  protected readonly verdicts = VERDICTS;
  protected readonly words = MARK_WORDS;
  protected readonly first = firstName;
  protected readonly scores = computed(() => this.hiring.scoresOf(this.candidate().id));
  protected readonly sees = computed(() => this.hiring.maySee(this.candidate().id));
  protected readonly average = computed(() => this.hiring.mark(this.scores()));
  protected readonly mine = computed(() => this.scores().find(({ by }) => by === this.office.viewer()));
  protected readonly ended = computed(() => ['hired', 'no'].includes(this.candidate().step));
  protected readonly waiting = computed(() => this.hiring.waiting(this.candidate().id));
  /** You talked with them, and have not said anything yet. */
  protected readonly asked = computed(() => !this.ended() && this.waiting().includes(this.office.viewer()));
  protected readonly writing = linkedSignal<{ readonly id: string; readonly asked: boolean }, boolean>({ source: () => ({ id: this.candidate().id, asked: this.asked() }), computation: ({ asked }) => asked });
  protected readonly names = computed(() => listed(this.scores().map(({ by }) => firstName(this.staff.person(by).name))));
  protected readonly late = computed(() => listed(this.waiting().filter((id) => id !== this.office.viewer()).map((id) => firstName(this.staff.person(id).name))));
  protected readonly rows = computed(() => this.hiring.job(this.candidate().job).marks.map((name) => ({
    name,
    marks: this.scores().map(({ marks }): number | undefined => marks[name]),
    average: this.hiring.mark(this.scores().map((own) => ({ ...own, marks: name in own.marks ? { [name]: own.marks[name] } : {} }))) ?? '–',
  })));
}
