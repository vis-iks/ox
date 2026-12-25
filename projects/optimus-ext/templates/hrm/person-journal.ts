import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxSparkline } from 'optimus-ext/sparkline';
import { Card } from './card';
import { VIEWERS } from './data';
import { DealList } from './deal-list';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { TalkNext } from './talk-next';
import { TalkPast } from './talk-past';
import { dayFromNow, firstName, today } from './words';

/** The journal of two people: the talk that comes, what is still open from the last ones, and all talks before. */
@Component({
  selector: 'ox-hrm-journal',
  imports: [Button, Card, DealList, FormsModule, OxDatetimePicker, OxEmptyState, OxSparkline, TalkNext, TalkPast],
  template: `
    @if (!person().lead) { <ox-empty-state icon="pi pi-comments" title="Nobody leads {{ first() }}" text="A journal is for somebody and their lead." [showActionButton]="false" /> }
    @else if (!journal.mayRead(person().id)) {
      <ox-empty-state icon="pi pi-lock" [title]="'Only ' + first() + ' and ' + lead() + ' can read this'" text="What people say in a talk between two stays between them. The office can't read it either." [actionLabel]="viewer() ? 'Look as ' + lead() : null" [showActionButton]="!!viewer()" (onAction)="look()" />
    } @else {
      <div class="stack main">
        @if (next(); as talk) { <ox-hrm-talk [person]="person()" [talk]="talk" /> }
        @else {
          <ox-hrm-card title="No talk planned">
            <form class="line wrap" (ngSubmit)="journal.plan(person().id, at())"><ox-datetime-picker class="when" name="at" ariaLabel="When you talk" [clearable]="false" [min]="now + 'T00:00'" [ngModel]="at()" (ngModelChange)="at.set($event)" /><p-button type="submit" icon="pi pi-calendar-plus" label="Plan a talk" [disabled]="!at()" /></form>
          </ox-hrm-card>
        }
        @if (past().length) { <h3>Earlier</h3>@for (talk of past(); track talk.id) { <ox-hrm-talk-past [talk]="talk" [opened]="$first" /> } }
      </div>
      <aside class="stack">
        <ox-hrm-card title="Still to do">
          @if (open().length) { <ox-hrm-deals [deals]="open()" /> } @else { <p class="small muted">Everything you agreed on is done.</p> }
        </ox-hrm-card>
        @if (moods().length > 1) { <ox-hrm-card title="How work was"><ox-sparkline class="moods" [values]="moods()" kind="area" [domain]="[1, 5]" label="How work was in the last talks, from 1, bad, to 5, great" /><p class="small muted">The last {{ moods().length }} talks, from bad to great.</p></ox-hrm-card> }
      </aside>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; align-items: start; gap: 1.25rem; }
    ox-empty-state { grid-column: 1 / -1; }
    .when { width: 16rem; }
    .moods { display: block; margin-bottom: 0.5rem; --p-oxsparkline-width: 100%; --p-oxsparkline-height: 3rem; }
    @container (max-width: 56rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class PersonJournal {
  protected readonly journal = inject(Journal);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly at = signal(`${dayFromNow(7)}T10:00`);
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly lead = computed(() => firstName(this.staff.person(this.person().lead).name));
  /** Only in this example: the lead, when you can look through their eyes. */
  protected readonly viewer = computed(() => VIEWERS.find(({ id }) => id === this.person().lead)?.id);
  protected readonly next = computed(() => this.journal.next(this.person().id));
  protected readonly past = computed(() => this.journal.of(this.person().id).filter(({ held }) => held));
  protected readonly open = computed(() => this.journal.open(this.person().id).filter(({ talk }) => talk !== this.next()?.id));
  protected readonly moods = computed(() => this.past().flatMap(({ mood }) => (mood ? [mood] : [])).reverse());

  protected look(): void {
    const { id } = this.person();
    this.office.become(this.viewer()!);
    this.office.person(id, 'journal');
  }
}
