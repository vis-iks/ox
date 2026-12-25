import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { Card } from './card';
import { LOOK } from './look';
import type { Person } from './model';
import { PersonLink } from './parts';
import { Staff } from './staff';
import { Tasks } from './tasks';
import { byName, dayFromNow, dayWord, isoDay, toDate, today } from './words';

/** What has to be done for somebody: for the first weeks, for the last day, or anything else. */
@Component({
  selector: 'ox-hrm-tasks',
  imports: [Button, Card, Checkbox, DatePicker, FormsModule, InputText, PersonLink, ProgressBar, Select],
  template: `
    <ox-hrm-card flush [title]="'For ' + person().name">
      <span acts class="small muted number">{{ done() }} of {{ all().length }} done</span>
      @if (all().length) { <p-progressbar [value]="(done() / all().length) * 100" [showValue]="false" aria-label="How much is done" /> }
      <ul>
        @for (own of all(); track own.id) {
          <li>
            <p-checkbox [binary]="true" [inputId]="'task-' + own.id" [ngModel]="!!own.done" (ngModelChange)="tasks.tick(own.id, $event)" />
            <label class="grow" [class.done]="own.done" [for]="'task-' + own.id">{{ own.title }}</label>
            <ox-hrm-person small [id]="own.owner" />
            <span class="small number when" [class.bad]="!own.done && own.due < now" [class.muted]="own.done || own.due >= now">{{ word(own.due) }}</span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.title" title="Delete" (onClick)="tasks.remove(own.id)" />
          </li>
        } @empty { <li class="small muted">Nothing to do.</li> }
      </ul>
      <form class="line wrap" (ngSubmit)="add()">
        <input pInputText pSize="small" class="grow title" name="title" autocomplete="off" aria-label="Another task" placeholder="Another task" [ngModel]="title()" (ngModelChange)="title.set($event)" />
        <p-select size="small" name="owner" appendTo="body" ariaLabel="Who does it" optionLabel="name" optionValue="id" filterBy="name" [filter]="true" [options]="people()" [ngModel]="owner() ?? staff.me().id" (ngModelChange)="owner.set($event)" />
        <p-datepicker class="day" size="small" name="due" appendTo="body" dateFormat="d M" ariaLabel="Until when" [ngModel]="due()" (ngModelChange)="due.set($event)" />
        <p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" ariaLabel="Add the task" [disabled]="!title().trim() || !due()" />
      </form>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; max-width: 56rem; }
    p-progressbar { display: block; --p-progressbar-height: 3px; --p-progressbar-border-radius: 0; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.75rem; min-height: 2.75rem; padding: 0.25rem 0.5rem 0.25rem 1rem; }
    li + li, form { border-top: 1px solid var(--p-content-border-color); }
    label { flex-basis: 12rem; overflow-wrap: anywhere; cursor: pointer; }
    .done { color: var(--p-text-muted-color); text-decoration: line-through; }
    .when { min-width: 5rem; text-align: end; }
    form { padding: 0.75rem 1rem; }
    .title { flex-basis: 14rem; }
    .day { width: 6.5rem; }
  `],
})
export class PersonTasks {
  protected readonly staff = inject(Staff);
  protected readonly tasks = inject(Tasks);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly word = dayWord;
  protected readonly all = computed(() => this.tasks.about(this.person().id));
  protected readonly done = computed(() => this.all().filter(({ done }) => done).length);
  protected readonly people = computed(() => [...this.staff.here()].sort(byName));
  protected readonly title = signal('');
  protected readonly owner = signal<string | null>(null);
  protected readonly due = signal<Date | null>(toDate(dayFromNow(7)));

  protected add(): void {
    if (!this.title().trim() || !this.due()) return;
    this.tasks.add(this.person().id, this.title().trim(), this.owner() ?? this.staff.me().id, isoDay(this.due()!));
    this.title.set('');
  }
}
