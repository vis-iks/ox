import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxReorderList, applyReorder } from 'optimus-ext/reorder-list';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Status } from './model';
import { Face, LabelTag } from './parts';
import { Project } from './project';
import { count, slugOf } from './words';

/** How the project works: its name, the columns of the board with their limits, the labels and the people. */
@Component({
  selector: 'ox-tracker-settings',
  imports: [Button, CdkDrag, CdkDragHandle, CdkDropList, Face, FormsModule, InputNumber, InputText, LabelTag, OxInlineEdit, OxReorderList, Select],
  template: `
    <div class="field name"><label for="tracker-project">Name of the project</label><input pInputText id="tracker-project" autocomplete="off" [ngModel]="project.name()" (ngModelChange)="project.name.set($event)" /></div>
    <section class="stack tight" aria-label="Columns of the board">
      <div><h2 class="sub">Columns of the board</h2><p class="muted small">An issue goes from left to right. A limit says how many can be in a column at the same time.</p></div>
      <div class="box" cdkDropList [oxReorderList]="ids()" (onReorder)="project.statuses.set(reorder(project.statuses(), $event))">
        @for (status of project.statuses(); track status.id) {
          <div cdkDrag class="row status" [attr.data-reorder-label]="status.name">
            <button type="button" cdkDragHandle class="grip" [attr.aria-label]="'Move ' + status.name" title="Drag, or Alt and an arrow"><i class="pi pi-bars" aria-hidden="true"></i></button>
            <ox-inline-edit class="grow" [ariaLabel]="'Name of ' + status.name" [value]="status.name" (onCommit)="change(status, { name: '' + $event })" />
            <p-select size="small" appendTo="body" [ariaLabel]="'What ' + status.name + ' means'" optionLabel="label" optionValue="value" [options]="groups" [ngModel]="status.group" (ngModelChange)="change(status, { group: $event })" />
            <p-inputnumber size="small" inputStyleClass="limit" [ariaLabel]="'Limit of ' + status.name" placeholder="No limit" [min]="1" [showClear]="true" [ngModel]="status.limit" (ngModelChange)="change(status, { limit: $event })" />
            <span class="muted small number many">{{ words(many(status.id), 'issue') }}</span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + status.name" title="Delete" [disabled]="project.statuses().length < 3" (onClick)="issues.removeStatus(status.id)" />
          </div>
        }
      </div>
      <form class="line" (ngSubmit)="add()"><input pInputText pSize="small" name="column" autocomplete="off" aria-label="New column" placeholder="New column" [ngModel]="column()" (ngModelChange)="column.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!column().trim()" /></form>
    </section>
    <section class="stack tight" aria-label="Labels">
      <h2 class="sub">Labels</h2>
      <div class="box">
        @for (label of project.labels(); track label.id) {
          <div class="row"><ox-tracker-label [id]="label.id" /><span class="grow"></span><button type="button" class="link muted small" (click)="see(label.label)">{{ words(tagged(label.id), 'issue') }}</button><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + label.label" title="Delete" (onClick)="issues.removeLabel(label.id)" /></div>
        }
      </div>
      <form class="line" (ngSubmit)="issues.createLabel(label().trim()); label.set('')"><input pInputText pSize="small" name="label" autocomplete="off" aria-label="New label" placeholder="New label" [ngModel]="label()" (ngModelChange)="label.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!label().trim()" /></form>
    </section>
    <section class="stack tight" aria-label="People">
      <h2 class="sub">People</h2>
      <div class="box">@for (person of project.people; track person.id) { <div class="row"><ox-tracker-face [id]="person.id" /><span class="grow cut">{{ person.name }}</span><span class="muted small">{{ person.role }}</span></div> }</div>
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 46rem); align-content: start; gap: 1.75rem; padding-bottom: 2rem; }
      .name { max-width: 22rem; }
      .row { display: flex; align-items: center; gap: 0.75rem; min-height: 3rem; box-sizing: border-box; padding: 0.375rem 0.5rem 0.375rem 1rem; background: var(--p-content-background); }
      .row + .row { border-top: 1px solid var(--p-content-border-color); }
      .status { padding-inline-start: 0.5rem; }
      .grip { display: grid; width: 2rem; height: 2rem; place-items: center; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); cursor: grab; }
      .grip:hover { background: var(--p-content-hover-background); }
      .status p-select { width: 9rem; }
      .status ::ng-deep .limit { width: 6.5rem; }
      .many { width: 4.5rem; text-align: end; }
      button.link { padding: 0; border: 0; background: none; font: inherit; font-size: 0.875rem; cursor: pointer; }
      form input { width: 14rem; }
      @media (max-width: 48rem) { .status { flex-wrap: wrap; } .status ox-inline-edit { flex-basis: calc(100% - 7rem); } .status :is(p-select, p-inputnumber) { order: 1; } .status p-select { margin-inline-start: 2.75rem; } .many { display: none; } }
    `,
  ],
})
export class SettingsPage {
  protected readonly project = inject(Project);
  protected readonly issues = inject(Issues);
  private readonly filters = inject(Filters);
  protected readonly words = count;
  protected readonly reorder = applyReorder;
  protected readonly groups = [{ value: 'open', label: 'Not begun' }, { value: 'busy', label: 'At work' }, { value: 'done', label: 'Finished' }];
  protected readonly ids = computed(() => this.project.statuses().map(({ id }) => id));
  protected readonly column = signal('');
  protected readonly label = signal('');

  protected change(status: Status, patch: Partial<Status>): void {
    if (patch.name !== undefined && !patch.name.trim()) return;
    this.project.statuses.update((all) => all.map((own) => (own.id === status.id ? { ...own, ...patch } : own)));
  }
  /** Before the first column that means finished: that is where work goes through. */
  protected add(): void {
    const name = this.column().trim();
    if (!name) return;
    const all = this.project.statuses();
    const found = all.findIndex(({ group }) => group === 'done');
    const at = found < 0 ? all.length : found;
    this.project.statuses.set([...all.slice(0, at), { id: `${slugOf(name)}-${all.length}`, name, group: 'busy', limit: null }, ...all.slice(at)]);
    this.column.set('');
  }
  protected many(id: string): number {
    return this.issues.work().filter(({ status }) => status === id).length;
  }
  protected tagged(id: string): number {
    return this.issues.all().filter(({ labels }) => labels.includes(id)).length;
  }
  protected see(label: string): void {
    this.filters.use({ id: 'all', state: { query: `label:"${label}"`, people: [], epics: [] } });
    this.project.show('list');
  }
}
