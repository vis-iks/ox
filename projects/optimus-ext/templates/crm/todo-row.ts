import { Component, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Menu } from '@openng/optimus-ui/menu';
import { Book } from './book';
import { LOOK } from './look';
import type { Activity } from './model';
import { ACTIVITIES } from './names';
import { RecordLink, SellerFace } from './parts';
import { PlanForm } from './plan-form';
import { Planner } from './planner';
import { dayWord, spell, today } from './words';

/** Something to do: tick it, open what it is about, put it off, or change it on the spot. */
@Component({
  selector: 'ox-crm-todo',
  imports: [Button, Checkbox, FormsModule, Menu, PlanForm, RecordLink, SellerFace],
  template: `
    @let own = activity();
    @if (editing()) { <ox-crm-plan closable [activity]="own" (saved)="editing.set(false)" (left)="editing.set(false)" /> }
    @else {
      <div class="line">
        <p-checkbox [binary]="true" [ariaLabel]="'Done: ' + own.title" [ngModel]="!!own.done" (ngModelChange)="planner.finish(own)" />
        <i [class]="kinds[own.kind].icon" class="muted" role="img" [attr.aria-label]="kinds[own.kind].name" [title]="kinds[own.kind].name"></i>
        <span class="grow what">
          <span class="title">{{ own.title }}</span>
          @if (about(); as ref) { <a class="link muted small cut" [oxRecord]="ref">{{ book.nameOf(ref) }}</a> }
          @if (own.kind === 'meeting') { <span class="muted small cut">{{ own.length ? spelled(own.length) : '' }}{{ own.place ? ', ' + own.place : '' }}</span> }
        </span>
        <span class="small number due" [class.late]="late()" [class.muted]="!late()">{{ word(own.due!) }}</span>
        <ox-crm-seller alone size="small" [id]="own.owner" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for ' + own.title" (onClick)="menu.toggle($event)" />
        <p-menu #menu appendTo="body" [popup]="true" [model]="$any(items())" />
      </div>
    }
  `,
  styles: [LOOK, `
    :host { display: block; }
    .line { gap: 0.75rem; }
    .what { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.625rem; }
    .title { overflow-wrap: anywhere; }
    .due { white-space: nowrap; }
    .late { color: var(--p-red-500); font-weight: 500; }
  `],
})
export class TodoRow {
  protected readonly planner = inject(Planner);
  protected readonly book = inject(Book);
  readonly activity = input.required<Activity>();
  /** On the page of the record itself its name says nothing. */
  readonly bare = input(false, { transform: booleanAttribute });
  protected readonly kinds = ACTIVITIES;
  protected readonly word = dayWord;
  protected readonly spelled = spell;
  protected readonly editing = signal(false);
  protected readonly late = computed(() => this.activity().due!.slice(0, 10) < today());
  protected readonly about = computed(() => (this.bare() ? undefined : this.activity().about.find((ref) => this.book.has(ref))));
  protected readonly items = computed(() => [
    { label: 'Change', icon: 'pi pi-pencil', command: () => this.editing.set(true) },
    { separator: true },
    { label: 'Today', icon: 'pi pi-calendar', command: () => this.planner.move(this.activity(), 0) },
    { label: 'Tomorrow', icon: 'pi pi-calendar', command: () => this.planner.move(this.activity(), 1) },
    { label: 'In a week', icon: 'pi pi-calendar', command: () => this.planner.move(this.activity(), 7) },
    { separator: true },
    { label: 'Delete', icon: 'pi pi-trash', command: () => this.planner.drop(this.activity()) },
  ]);
}
