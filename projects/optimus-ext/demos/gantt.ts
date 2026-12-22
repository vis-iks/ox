import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { type GanttChange, type GanttTask, OxGantt, OxGanttBar, OxGanttGroup, OxGanttLabel, OxGanttMilestone } from 'optimus-ext/gantt';
import { type CalendarZoom, addDays, startOfDay } from 'optimus-ext/time-scale';

const TODAY = startOfDay(Date.now());
/** Midnight `days` days from today. */
const at = (days: number): number => addDays(TODAY, days);

const TASKS: readonly GanttTask[] = [
  { id: 't1', label: 'Design', group: 'Planning', start: at(-6), end: at(0), progress: 1, tone: 'var(--p-green-500)', icon: 'pi pi-check-circle', statusText: 'Done' },
  { id: 't2', label: 'Build', group: 'Delivery', start: at(0), end: at(10), progress: 0.4, tone: 'var(--p-blue-500)', icon: 'pi pi-sync', statusText: 'Running', dependsOn: ['t1'] },
  { id: 't3', label: 'Test', group: 'Delivery', start: at(8), end: at(14), progress: 0, tone: 'var(--p-amber-500)', icon: 'pi pi-clock', statusText: 'Queued', dependsOn: ['t2'] },
  { id: 't4', label: 'Release', group: 'Delivery', start: at(14), end: at(14), milestone: true, dependsOn: ['t3'] },
];

const ZOOMS = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'Quarter', value: 'quarter' },
];

/**
 * Basic
 * Grouped bars with progress, finish-to-start arrows and a milestone. Drag a bar to move it, pull an end to resize, or use the arrow keys; the chart only reports the dates, the page writes them. The zoom switch and the Today button are the page's: `zoom` is an input and `scrollToToday()` a method.
 */
@Component({
  selector: 'ox-demo-gantt-basic',
  imports: [OxGantt, SelectButton, Button, FormsModule],
  template: `
    <div style="display: flex; flex-direction: column; height: 22rem">
      <div style="display: flex; gap: 0.5rem; padding-bottom: 0.5rem">
        <p-selectbutton [options]="zooms" optionLabel="label" optionValue="value" size="small" [allowEmpty]="false" [ngModel]="zoom()" (ngModelChange)="zoom.set($event)" ariaLabel="Zoom" />
        <p-button label="Today" icon="pi pi-calendar" severity="secondary" [outlined]="true" size="small" (onClick)="gantt().scrollToToday()" />
      </div>
      <ox-gantt [tasks]="tasks()" [zoom]="zoom()" [today]="today" [selectedId]="selected()" (onTaskChange)="change($event)" (onSelect)="selected.set($event)" />
    </div>
  `,
})
export class GanttBasicDemo {
  readonly gantt = viewChild.required(OxGantt);
  readonly zooms = ZOOMS;
  readonly tasks = signal(TASKS);
  readonly zoom = signal<CalendarZoom>('week');
  readonly today = TODAY;
  readonly selected = signal<string | null>('t2');

  change(change: GanttChange): void {
    this.tasks.update((list) => list.map((task) => (task.id === change.id ? { ...task, start: change.start, end: change.end } : task)));
  }
}

/**
 * Read only, month zoom
 * `editable` off: bars neither drag nor take the arrow keys, but they still select. Groups collapse from their headers, and `collapsedGroups` follows.
 */
@Component({
  selector: 'ox-demo-gantt-read-only',
  imports: [OxGantt],
  template: `
    <div style="display: flex; flex-direction: column; height: 18rem">
      <ox-gantt [tasks]="tasks" zoom="month" [today]="today" [editable]="false" [selectedId]="selected()" [(collapsedGroups)]="collapsed" (onSelect)="selected.set($event)" />
    </div>
  `,
})
export class GanttReadOnlyDemo {
  readonly tasks = TASKS;
  readonly today = TODAY;
  readonly selected = signal<string | null>('t3');
  readonly collapsed = signal<readonly string[]>(['Planning']);
}

/**
 * Template
 * `oxGanttBar` draws what is inside a bar, `oxGanttMilestone` a milestone's marker, `oxGanttLabel` a row's label and `oxGanttGroup` a group header. The bars keep their role, keys, drag and handles.
 */
@Component({
  selector: 'ox-demo-gantt-template',
  imports: [OxGantt, OxGanttBar, OxGanttMilestone, OxGanttLabel, OxGanttGroup, Tag],
  template: `
    <div style="display: flex; flex-direction: column; height: 18rem">
      <ox-gantt [tasks]="tasks()" [today]="today" (onTaskChange)="change($event)">
        <ng-template oxGanttBar let-task let-percent="percent" let-narrow="narrow">
          @if (!narrow) {
            <strong style="padding: 0 0.375rem; position: relative; white-space: nowrap">{{ percent }}% {{ task.label }}</strong>
          }
        </ng-template>
        <ng-template oxGanttMilestone><i class="pi pi-flag-fill" style="color: var(--p-primary-color)" aria-hidden="true"></i></ng-template>
        <ng-template oxGanttLabel let-task>
          <span>{{ task.label }}</span>
          @if (task.statusText) {
            <p-tag [value]="task.statusText" severity="secondary" />
          }
        </ng-template>
        <ng-template oxGanttGroup let-group let-count="count"><strong>{{ group }}</strong> <small>({{ count }})</small></ng-template>
      </ox-gantt>
    </div>
  `,
})
export class GanttTemplateDemo {
  readonly tasks = signal(TASKS);
  readonly today = TODAY;

  change(change: GanttChange): void {
    this.tasks.update((list) => list.map((task) => (task.id === change.id ? { ...task, start: change.start, end: change.end } : task)));
  }
}
