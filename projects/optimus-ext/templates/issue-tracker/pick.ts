import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { OxItemPicker, OxPickerButton } from 'optimus-ext/item-picker';
import type { Issue } from './model';
import { type Field, FIELD_NAMES, NONE, Options } from './options';
import { EpicTag, Face, PriorityIcon, StatusTag } from './parts';
import { Project } from './project';

/** One field of an issue: it shows the value, and pressing it gives the others. With `named` the words are beside the picture. */
@Component({
  selector: 'ox-tracker-pick',
  imports: [EpicTag, Face, OxItemPicker, OxPickerButton, PriorityIcon, StatusTag],
  template: `
    @let own = issue();
    <ox-item-picker [label]="name() + ': ' + value()" [items]="items()" [searchable]="items().length > 7" [selected]="[id()]" (selectedChange)="pick($event[0])">
      <ng-template oxPickerButton>
        @switch (field()) {
          @case ('status') { <ox-tracker-status [id]="own.status" /> }
          @case ('assignee') { <ox-tracker-face size="small" [alone]="!named()" [id]="own.assignee" /> @if (named()) { <span class="cut" [class.muted]="!own.assignee">{{ own.assignee ? project.person(own.assignee).name : 'Nobody yet' }}</span> } }
          @case ('priority') { <ox-tracker-priority [priority]="own.priority" /> @if (named()) { <span>{{ value() }}</span> } }
          @case ('points') { <span class="points" [class.muted]="own.points === null" [title]="own.points === null ? 'No points yet' : own.points + ' points'">{{ own.points ?? '–' }}</span> }
          @case ('epic') { @if (own.epic) { <ox-tracker-epic [id]="own.epic" /> } @else { <span class="muted">None</span> } }
          @case ('sprint') { <span class="cut" [class.muted]="!own.sprint">{{ own.sprint ? value() : 'Backlog' }}</span> }
        }
      </ng-template>
    </ox-item-picker>
  `,
  styles: `
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .muted { color: var(--p-text-muted-color); }
    .cut { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .points { min-width: 1.5rem; padding: 0 0.375rem; box-sizing: border-box; border-radius: var(--p-border-radius-md); background: var(--p-content-hover-background); font-size: 0.8125rem; font-variant-numeric: tabular-nums; line-height: 1.5rem; text-align: center; }
  `,
  // In a row that is dragged or a card that opens, the button is only a button.
  host: { '(click)': '$event.stopPropagation()', '(mousedown)': '$event.stopPropagation()', '(touchstart)': '$event.stopPropagation()' },
})
export class Pick {
  protected readonly project = inject(Project);
  private readonly options = inject(Options);
  readonly issue = input.required<Issue>();
  readonly field = input.required<Field>();
  readonly named = input(false, { transform: booleanAttribute });
  protected readonly name = computed(() => FIELD_NAMES[this.field()]);
  protected readonly items = computed(() => this.options.of(this.field()));
  protected readonly id = computed(() => this.options.idOf(this.issue(), this.field()));
  protected readonly value = computed(() => (this.id() === NONE ? 'none' : this.options.nameOf(this.issue(), this.field())));

  protected pick(id: string | undefined): void {
    if (id && id !== this.id()) this.options.set([this.issue().key], this.field(), id);
  }
}
