import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Slider } from '@openng/optimus-ui/slider';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Card } from './card';
import { LOOK } from './look';
import type { Person } from './model';
import { Reviews } from './reviews';
import { Staff } from './staff';
import { dayFromNow, dayWord, isoDay, toDate, today } from './words';

/** What somebody does for the company until a day, and how far it is. */
@Component({
  selector: 'ox-hrm-goals',
  imports: [Button, Card, DatePicker, FormsModule, InputText, OxInlineEdit, Slider],
  template: `
    <ox-hrm-card title="Goals at work">
      <ul>
        @for (own of all(); track own.id) {
          <li>
            <div class="line">@if (may()) { <ox-inline-edit class="grow name" ariaLabel="Goal" [value]="own.title" (onCommit)="reviews.changeGoal(own.id, { title: '' + $event })" /> } @else { <span class="grow strong">{{ own.title }}</span> }<span class="small number" [class.bad]="own.far < 100 && own.due < now" [class.muted]="own.far === 100 || own.due >= now">{{ word(own.due) }}</span>@if (may()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.title" title="Delete" (onClick)="reviews.removeGoal(own.id)" /> }</div>
            <div class="line far"><p-slider class="grow" [ariaLabel]="'How far: ' + own.title" [step]="5" [disabled]="!may()" [ngModel]="own.far" (ngModelChange)="reviews.changeGoal(own.id, { far: $event })" /><span class="small number muted">{{ own.far }}%</span></div>
          </li>
        } @empty { <li class="small muted">No goals yet.</li> }
      </ul>
      @if (may()) {
        <form class="line wrap" (ngSubmit)="add()"><input pInputText pSize="small" class="grow title" name="goal" autocomplete="off" aria-label="Another goal" placeholder="Another goal" [ngModel]="title()" (ngModelChange)="title.set($event)" /><p-datepicker class="day" size="small" name="due" appendTo="body" dateFormat="d M" ariaLabel="Until when" [ngModel]="due()" (ngModelChange)="due.set($event)" /><p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" ariaLabel="Add the goal" [disabled]="!title().trim() || !due()" /></form>
      }
    </ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: block; } ul { display: grid; gap: 1rem; } .name { font-weight: 600; } .far { gap: 1rem; padding: 0.375rem 0.5rem 0; } .far .number { width: 2.5rem; text-align: end; } form { margin-top: 1rem; } .title { flex-basis: 12rem; } .day { width: 6.5rem; }`],
})
export class GoalsCard {
  protected readonly reviews = inject(Reviews);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly word = dayWord;
  protected readonly may = computed(() => this.staff.may('work', this.person().id));
  protected readonly all = computed(() => this.reviews.goalsOf(this.person().id));
  protected readonly title = signal('');
  protected readonly due = signal<Date | null>(toDate(dayFromNow(90)));

  protected add(): void {
    if (!this.title().trim() || !this.due()) return;
    this.reviews.addGoal(this.person().id, this.title().trim(), isoDay(this.due()!));
    this.title.set('');
  }
}
