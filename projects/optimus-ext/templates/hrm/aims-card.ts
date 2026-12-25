import { Component, computed, inject, input, signal } from '@angular/core';
import { type ChecklistAdd, type ChecklistReorder, OxChecklist, applyChecklistReorder } from 'optimus-ext/checklist';
import { Card } from './card';
import { LOOK } from './look';
import type { Aim, Person } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { firstName, today } from './words';

/** What somebody still wants to achieve for themselves, with the steps to it. It is their list: a lead can read it, not change it. */
@Component({
  selector: 'ox-hrm-aims',
  imports: [Card, OxChecklist],
  template: `
    <ox-hrm-card title="Still to achieve">
      <ox-checklist [ariaLabel]="self() ? 'What you still want to achieve' : 'What ' + first() + ' still wants to achieve'" [items]="person().aims" [today]="now" [editable]="self()" [emptyText]="self() ? 'What do you want to be able to do in a year?' : first() + ' has not written anything here.'" (onToggle)="tick($event.id, $event.done)" (onAdd)="add($event)" (onRemove)="remove($event)" (onRename)="change($event.id, { text: $event.text })" (onReorder)="order($event)" />
      <p class="small muted note"><i class="pi pi-lock" aria-hidden="true"></i>{{ self() ? 'Only you, your lead and the office see this.' : 'Only ' + first() + ' can change this.' }}</p>
    </ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: block; } .note { display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.75rem; } .note i { font-size: 0.75rem; }`],
})
export class AimsCard {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = today();
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  private readonly made = signal(0);

  private save(aims: readonly Aim[], text?: string): void {
    if (this.self()) this.staff.own(this.person().id, { aims }, text);
  }
  protected change(id: string, patch: Partial<Aim>): void {
    this.save(this.person().aims.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** Something reached takes its steps with it. */
  protected tick(id: string, done: boolean): void {
    this.save(this.person().aims.map((own) => (own.id === id || (done && own.parentId === id) ? { ...own, done } : own)));
  }
  protected add({ text, parentId }: ChecklistAdd): void {
    this.save([...this.person().aims, { id: `aim-${this.person().aims.length}-${this.next()}`, text, done: false, parentId }]);
  }
  protected remove(id: string): void {
    this.save(this.person().aims.filter((own) => own.id !== id && own.parentId !== id), 'Deleted');
  }
  protected order(move: ChecklistReorder): void {
    this.save(applyChecklistReorder(this.person().aims, move));
  }
  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
