import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Select } from '@openng/optimus-ui/select';
import { type ChecklistReorder, OxChecklist, applyChecklistReorder } from 'optimus-ext/checklist';
import { OxReferenceChip } from 'optimus-ext/reference-chip';
import { Mailbox } from './mailbox';
import { type Item, type Step, KINDS } from './types';

const pad = (value: number) => String(value).padStart(2, '0');

/** A task: its name, when and who, and the steps. The notes under it are letters, as in a mail. */
@Component({
  selector: 'ox-inbox-task',
  imports: [Checkbox, DatePicker, FormsModule, OxChecklist, OxReferenceChip, Select],
  template: `
    @let task = item().task!;
    <div class="title">
      <p-checkbox [binary]="true" [ngModel]="task.done" (onChange)="mailbox.finish(item())" ariaLabel="Done" />
      <input [class.done]="task.done" aria-label="Name of the task" [value]="item().title" (change)="rename($any($event.target))" (keydown.enter)="$any($event.target).blur()" />
    </div>
    @if (source(); as other) {
      <button type="button" oxReferenceChip [icon]="kinds[other.kind].icon" [status]="kinds[other.kind].label" [label]="other.title" (click)="mailbox.show(other.id)"></button>
    }
    <div class="fields">
      <label for="task-due">Due</label>
      <p-datepicker inputId="task-due" size="small" [showIcon]="true" [showClear]="true" dateFormat="d M yy" placeholder="No date" [ngModel]="due()" (ngModelChange)="setDue($event)" appendTo="body" />
      <label for="task-who">Who</label>
      <p-select inputId="task-who" size="small" [options]="people()" optionLabel="name" optionValue="id" [ngModel]="task.who" (ngModelChange)="mailbox.setTask(item(), { who: $event })" appendTo="body" />
    </div>
    <h2>Steps</h2>
    <ox-checklist ariaLabel="Steps" [subtasks]="false" [items]="task.steps" (onToggle)="toggle($event.id, $event.done)" (onAdd)="add($event.text)" (onRename)="change($event.id, { text: $event.text })" (onRemove)="mailbox.setTask(item(), { steps: without($event) })" (onReorder)="move($event)" />
  `,
  styles: `
    :host { display: grid; justify-items: start; gap: 1rem; max-width: 48rem; padding: 1.5rem; }
    .title { display: flex; align-items: center; gap: 0.75rem; width: 100%; }
    .title input { flex: 1; min-width: 0; margin: -0.25rem; padding: 0.25rem; border: 1px solid transparent; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 1.375rem; font-weight: 600; }
    .title input:hover { border-color: var(--p-content-border-color); }
    .title input:focus { outline: none; border-color: var(--p-primary-color); }
    .done { color: var(--p-text-muted-color); text-decoration: line-through; }
    .fields { display: grid; grid-template-columns: auto minmax(0, 14rem); align-items: center; gap: 0.5rem 1.5rem; }
    .fields label { color: var(--p-text-muted-color); font-size: 0.875rem; }
    h2 { margin: 0.5rem 0 -0.5rem; font-size: 1rem; font-weight: 600; }
    ox-checklist { width: 100%; }
    @media (max-width: 48rem) { :host { padding-inline: 1rem; } }
  `,
})
export class InboxTask {
  protected readonly mailbox = inject(Mailbox);
  readonly item = input.required<Item>();
  protected readonly kinds = KINDS;
  protected readonly people = computed(() => this.mailbox.people().filter((person) => person.id === 'me' || person.email.endsWith('@canalstreet.example')).map((person) => ({ id: person.id, name: person.id === 'me' ? 'You' : person.name })));
  protected readonly source = computed(() => this.mailbox.items().find((item) => item.id === this.item().linkId));
  protected readonly due = computed(() => (this.item().task?.due ? new Date(`${this.item().task!.due}T12:00`) : null));

  protected setDue(date: Date | null): void {
    this.mailbox.setTask(this.item(), { due: date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : null });
  }

  protected rename(field: HTMLInputElement): void {
    const title = field.value.trim();
    if (title) this.mailbox.patch([this.item().id], { title });
    else field.value = this.item().title;
  }

  protected toggle(id: string, done: boolean): void {
    this.change(id, { done });
  }
  protected add(text: string): void {
    this.mailbox.setTask(this.item(), { steps: [...this.steps(), { id: `step-${Date.now()}`, text, done: false }] });
  }
  protected change(id: string, change: Partial<Step>): void {
    this.mailbox.setTask(this.item(), { steps: this.steps().map((step) => (step.id === id ? { ...step, ...change } : step)) });
  }
  protected without(id: string): readonly Step[] {
    return this.steps().filter((step) => step.id !== id);
  }
  protected move(move: ChecklistReorder): void {
    this.mailbox.setTask(this.item(), { steps: applyChecklistReorder(this.steps(), move) });
  }

  private readonly steps = computed<readonly Step[]>(() => this.item().task?.steps ?? []);
}
