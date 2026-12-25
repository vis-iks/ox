import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxReorderList, type ReorderMove, applyReorder } from 'optimus-ext/reorder-list';
import { LOOK } from './look';
import type { Step } from './model';
import { Office, keep } from './office';
import { ROWS } from './settings-look';

/** What has to happen around a first or a last day: each step goes to somebody's list, so many days before or after. */
@Component({
  selector: 'ox-hrm-settings-steps',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, InputNumber, InputText, OxInlineEdit, OxReorderList, Select],
  template: `
    <div class="box" cdkDropList [oxReorderList]="ids()" (onReorder)="reorder($event)">
      @for (step of steps(); track step.id) {
        <div cdkDrag class="row" [attr.data-reorder-label]="step.title">
          <button type="button" cdkDragHandle class="grip" [attr.aria-label]="'Move ' + step.title" title="Drag, or Alt and an arrow"><i class="pi pi-bars" aria-hidden="true"></i></button>
          <ox-inline-edit class="grow" [ariaLabel]="'Step ' + step.title" [value]="step.title" (onCommit)="change(step.id, { title: '' + $event })" />
          <p-select size="small" class="who" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'Who does ' + step.title" [options]="who" [ngModel]="step.who" (ngModelChange)="change(step.id, { who: $event })" />
          <span class="line when"><p-inputnumber size="small" inputStyleClass="far" [ariaLabel]="'Days before or after for ' + step.title" [min]="0" [max]="365" [ngModel]="far(step)" (ngModelChange)="change(step.id, { day: before(step) ? -($event ?? 0) : $event ?? 0 })" /><p-select size="small" class="side" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'Before or after for ' + step.title" [options]="sides" [ngModel]="before(step)" (ngModelChange)="change(step.id, { day: $event ? -far(step) || -1 : far(step) })" /></span>
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + step.title" title="Delete" (onClick)="remove(step)" />
        </div>
      } @empty { <p class="row muted">No steps yet.</p> }
    </div>
    <form class="line" (ngSubmit)="add()"><input pInputText pSize="small" name="title" autocomplete="off" aria-label="New step" placeholder="New step" [ngModel]="title()" (ngModelChange)="title.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!title().trim()" /></form>
  `,
  styles: [LOOK, ROWS, `
    :host { gap: 0.75rem; }
    .row { padding-inline-start: 0.5rem; }
    .grip { display: grid; flex: none; width: 2rem; height: 2rem; padding: 0; place-items: center; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); cursor: grab; }
    .grip:hover { background: var(--p-content-hover-background); }
    .who { width: 9rem; }
    .when { gap: 0.25rem; }
    .row ::ng-deep .far { width: 3.25rem; text-align: end; }
    .side { width: 9rem; }
    form input { width: 18rem; }
    @media (max-width: 40rem) { .row ox-inline-edit { flex-basis: calc(100% - 6rem); } }
  `],
})
export class SettingsSteps {
  private readonly office = inject(Office);
  /** The steps around the first day, or around the last. */
  readonly list = input.required<'first' | 'last'>();
  protected readonly who = [{ id: 'office', name: 'The office' }, { id: 'lead', name: 'The lead' }, { id: 'self', name: 'They do' }];
  protected readonly sides = [{ id: true, name: 'days before' }, { id: false, name: 'days after' }];
  protected readonly title = signal('');
  private readonly store = computed(() => (this.list() === 'first' ? this.office.first : this.office.last));
  protected readonly steps = computed(() => this.store()());
  protected readonly ids = computed(() => this.steps().map(({ id }) => id));
  protected readonly far = ({ day }: Step): number => Math.abs(day);
  protected readonly before = ({ day }: Step): boolean => day < 0;

  protected change(id: string, patch: Partial<Step>): void {
    if (patch.title === undefined || patch.title.trim()) this.store().update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  protected reorder(event: ReorderMove): void {
    this.store().update((all) => applyReorder(all, event));
  }
  protected add(): void {
    const title = this.title().trim();
    if (!title) return;
    this.store().update((all) => [...all, { id: `step-${Date.now()}`, title, who: 'office', day: this.list() === 'first' ? 1 : -1 }]);
    this.title.set('');
  }
  protected remove({ id, title }: Step): void {
    const undo = keep(this.store());
    this.store().update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`“${title}” is deleted`, undo);
  }
}
