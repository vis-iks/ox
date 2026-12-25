import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxChecklist, OxChecklistMeta, applyChecklistReorder, dueState } from 'optimus-ext/checklist';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Thing, Trip } from './model';
import { Face } from './parts';
import { Things } from './things';
import { Trips } from './trips';
import { dayWord } from './words';

/** What one of you has to pack or to do, or all of you together: a few lists with a name, and what people often take. */
@Component({
  selector: 'ox-trips-thing-card',
  imports: [Button, Face, FormsModule, OxChecklist, OxChecklistMeta, OxInlineEdit],
  template: `
    <section class="box" [attr.aria-label]="name()">
      <header>@if (who(); as who) { <ox-trips-face size="small" [id]="who" /> } @else { <i class="pi pi-users muted" aria-hidden="true"></i> }<h3 class="grow">{{ name() }}</h3>@if (groups().length > 1) { <span class="muted small number">{{ done() }} of {{ own().length }}</span> }</header>
      <div class="lists">
        @for (group of groups(); track group.name) {
          <div>
            @if (group.name) { <h4><ox-inline-edit size="small" [value]="group.name" [ariaLabel]="'Name of the list ' + group.name" [focusable]="mayEdit()" [pencil]="mayEdit()" (onCommit)="mayEdit() && rename(group.name, '' + $event)" /></h4> }
            <ox-checklist
              locale="en-GB" [items]="group.items" [subtasks]="false" [editable]="mayEdit()" [ariaLabel]="name() + ', ' + group.name" [today]="desk.today()" emptyText=""
              (onAdd)="add(group.name, $event.text)" (onRemove)="things.remove($event)" (onRename)="things.update($event.id, { text: $event.text })" (onToggle)="mayEdit() && things.update($event.id, { done: $event.done })" (onReorder)="order(group.items, $event)"
            >
              <ng-template oxChecklistMeta let-item>
                @if (item.due || (list() === 'do' && mayEdit() && !item.done)) { <button type="button" class="plain due small" [class.bad]="state(item.due, item.done) === 'overdue'" [class.warn]="state(item.due, item.done) === 'today'" [class.none]="!item.due" [disabled]="!mayEdit()" [attr.aria-label]="(item.due ? 'Before ' + day(item.due) : 'No day yet') + '. Change who and when for ' + item.text" (click)="onWhen.emit(item.id)">{{ item.due ? 'Before ' + day(item.due) : 'Who and when' }}</button> }
              </ng-template>
            </ox-checklist>
          </div>
        } @empty { <p class="muted small">{{ list() === 'pack' ? 'Nothing to pack yet.' : 'Nothing to do yet.' }}</p> }
        @if (mayEdit()) {
          @if (!groups().length || making()) {
            <form class="line" (ngSubmit)="begin()"><input class="new" name="name" autocomplete="off" [attr.aria-label]="'Name of a new list for ' + name()" placeholder="Name of the list, such as Clothes" [ngModel]="fresh()" (ngModelChange)="fresh.set($event)" (keydown.escape)="$event.stopPropagation(); making.set(false)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Make it" [disabled]="!fresh().trim()" /></form>
          } @else { <span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Another list" (onClick)="making.set(true)" /></span> }
        }
        @if (hints().length) {
          <div class="hints"><p class="muted small">Often taken along</p><p class="line wrap">@for (hint of hints(); track hint) { <button type="button" (click)="add(groups().at(-1)?.name ?? 'Hand luggage', hint)"><i class="pi pi-plus" aria-hidden="true"></i>{{ hint }}</button> }</p></div>
        }
      </div>
    </section>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .lists { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding: 0.875rem 1rem 1rem; }
    h4 { margin-bottom: 0.25rem; font-size: 0.9375rem; font-weight: 600; }
    .due { color: var(--p-text-muted-color); }
    .due:not(:disabled):hover { text-decoration: underline; text-underline-offset: 0.2em; }
    .due.bad { color: light-dark(var(--p-red-600), var(--p-red-400)); }
    .due.warn { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    .none { opacity: 0.75; }
    .new { flex: 1; min-width: 0; padding: var(--p-inputtext-sm-padding-y) var(--p-inputtext-sm-padding-x); border: 1px solid var(--p-inputtext-border-color); border-radius: var(--p-inputtext-border-radius); background: var(--p-inputtext-background); color: var(--p-inputtext-color); font: inherit; font-size: 0.875rem; }
    .new:focus { outline: none; border-color: var(--p-inputtext-focus-border-color); }
    .hints { display: grid; gap: 0.375rem; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    .hints button { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.25rem 0.625rem; border: 1px dashed var(--p-content-border-color); border-radius: 1rem; background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .hints button:hover { background: var(--p-content-hover-background); }
    .hints button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 1px; }
    .hints .pi { font-size: 0.6875rem; }
  `],
})
export class ThingCard {
  protected readonly desk = inject(Desk);
  protected readonly things = inject(Things);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  readonly list = input.required<Thing['list']>();
  /** Whose; `null` is all of you. */
  readonly who = input.required<string | null>();
  /** Somebody wants to say who does it and when: the page has one form for that. */
  readonly onWhen = output<string>();
  protected readonly mayEdit = this.trips.mayEdit;
  protected readonly making = signal(false);
  protected readonly fresh = signal('');
  protected readonly name = computed(() => (this.who() === null ? 'Together' : this.who() === this.desk.viewer() ? 'You' : this.desk.person(this.who()).name));
  protected readonly own = computed(() => this.things.current().filter((one) => one.list === this.list() && one.who === this.who()));
  protected readonly done = computed(() => this.own().filter(({ done }) => done).length);
  protected readonly groups = computed(() => [...new Set(this.own().map(({ group }) => group))].map((name) => ({ name, items: this.own().filter(({ group }) => group === name) })));
  protected readonly hints = computed(() => {
    const trip = this.trip();
    const month = Number(trip.from?.slice(5, 7) ?? 6);
    return this.list() === 'pack' && this.mayEdit() && this.trips.phase(trip) !== 'past' && (this.who() === null || this.who() === this.desk.viewer()) ? this.things.suggest(trip.id, this.who(), month > 4 && month < 10) : [];
  });
  protected readonly day = (day: string): string => { const word = dayWord(day, this.desk.today()); return /^T/.test(word) || word === 'Yesterday' ? word.toLowerCase() : word; };
  protected readonly state = (due: string | null | undefined, done: boolean) => dueState(due, this.desk.today(), done);

  protected add(group: string, text: string): void {
    this.things.add({ trip: this.trip().id, list: this.list(), who: this.who(), group, text });
  }
  /** A list begins with its name; the first thing in it says so. */
  protected begin(): void {
    const name = this.fresh().trim();
    if (!name) return;
    this.add(name, this.list() === 'pack' ? 'Something to pack' : 'Something to do');
    this.fresh.set('');
    this.making.set(false);
  }
  protected rename(before: string, after: string): void {
    const name = after.trim();
    if (name) for (const { id } of this.own().filter(({ group }) => group === before)) this.things.update(id, { group: name });
  }
  protected order(items: readonly Thing[], move: Parameters<typeof applyChecklistReorder>[1]): void {
    this.things.order(applyChecklistReorder(items, move).map(({ id }) => id));
  }
}
