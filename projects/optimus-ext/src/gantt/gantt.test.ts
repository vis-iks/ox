import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { addDays } from 'optimus-ext/time-scale';
import { type GanttChange, type GanttTask, OxGantt, OxGanttBar, OxGanttGroup, OxGanttLabel, OxGanttMilestone } from './gantt';

const TODAY = new Date(2026, 3, 15).getTime();
const at = (days: number): number => addDays(TODAY, days);
const TASKS: readonly GanttTask[] = [
  { id: 'a', label: 'Design', group: 'Planning', start: at(-6), end: at(0), progress: 1, tone: 'rgb(0, 128, 0)', icon: 'pi pi-check', statusText: 'Done' },
  { id: 'b', label: 'Build', group: 'Delivery', start: at(0), end: at(10), progress: 0.4, dependsOn: ['a'] },
  { id: 'c', label: 'Ship', group: 'Delivery', start: at(14), end: at(14), milestone: true, dependsOn: ['b'] },
  { id: 'd', label: 'Tiny', start: at(2), end: at(3) },
];

@Component({
  imports: [OxGantt],
  template: `<div style="height: 360px; display: flex; flex-direction: column"><ox-gantt [tasks]="tasks()" [today]="today" [zoom]="zoom()" [editable]="editable()" [selectedId]="selected()" locale="en" (onTaskChange)="changes.push($event)" (onSelect)="selected.set($event)" /></div>`,
})
class Host {
  readonly tasks = signal(TASKS);
  readonly today = TODAY;
  readonly zoom = signal<'day' | 'week' | 'month' | 'quarter'>('week');
  readonly editable = signal(true);
  readonly selected = signal<string | null>(null);
  readonly changes: GanttChange[] = [];
}

@Component({
  imports: [OxGantt, OxGanttBar, OxGanttMilestone, OxGanttLabel, OxGanttGroup],
  template: `
    <div style="height: 360px; display: flex; flex-direction: column">
      <ox-gantt [tasks]="tasks" [today]="today" locale="en" (onTaskChange)="changes.push($event)">
        <ng-template oxGanttBar let-task let-percent="percent"><em class="bar">{{ task.label }} {{ percent }}</em></ng-template>
        <ng-template oxGanttMilestone let-task><b class="ms">{{ task.label }}</b></ng-template>
        <ng-template oxGanttLabel let-task><u class="lab">{{ task.label }}</u></ng-template>
        <ng-template oxGanttGroup let-group let-count="count"><s class="grp">{{ group }} ({{ count }})</s></ng-template>
      </ox-gantt>
    </div>
  `,
})
class Slots {
  readonly tasks = TASKS;
  readonly today = TODAY;
  readonly changes: GanttChange[] = [];
}

function key(target: Element, init: KeyboardEventInit): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}
function pointer(target: Element, type: string, x: number): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: x }));
}

describe('OxGantt', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, bar: (id: string) => host.querySelector<HTMLElement>(`[aria-label^="${id}"]`) };
  }

  it('draws the scale, group headers, rows, bars, a milestone and the today line', () => {
    const { host } = render();
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Gantt chart');
    expect(host.querySelector('.ox-gantt-corner')?.textContent).toBe('4 tasks');
    expect(host.querySelector('.ox-gantt-today-label')?.textContent).toBe('Today');
    expect([...host.querySelectorAll('.ox-gantt-row-group .ox-gantt-text')].map((e) => e.textContent)).toEqual(['Planning', 'Delivery']);
    expect([...host.querySelectorAll('.ox-gantt-row:not(.ox-gantt-row-group) .ox-gantt-label')].map((e) => e.textContent?.trim())).toEqual(['Tiny', 'Design', 'Build', 'Ship']);
    expect(host.querySelectorAll('.ox-gantt-bar')).toHaveLength(3);
    expect(host.querySelectorAll('.ox-gantt-milestone')).toHaveLength(1);
    expect(host.querySelectorAll('.ox-gantt-arrow')).toHaveLength(2);
    expect(host.querySelector('.ox-gantt-bands')?.textContent).toContain('April 2026');
    expect(host.querySelector('.ox-gantt-status')?.className).toContain('pi-check');
  });

  it('says each bar and milestone with its dates, progress and status', () => {
    const { host } = render();
    expect(host.querySelector('[aria-label^="Design"]')?.getAttribute('aria-label')).toBe('Design: Apr 9, 2026 to Apr 14, 2026, 100% done. Done');
    expect(host.querySelector('.ox-gantt-milestone')?.getAttribute('aria-label')).toBe('Milestone Ship: Apr 29, 2026');
    // A bar too narrow for its text writes it after the bar.
    expect([...host.querySelectorAll('.ox-gantt-after')].map((e) => e.textContent)).toEqual(['Tiny · 0%', 'Ship']);
  });

  it('moves a bar with the arrow keys, resizes with Shift, and says what happened', () => {
    const { fixture, bar, host } = render();
    key(bar('Build')!, { key: 'ArrowRight' });
    expect(fixture.componentInstance.changes).toEqual([{ id: 'b', start: at(1), end: at(11), kind: 'move' }]);
    key(bar('Build')!, { key: 'ArrowRight', shiftKey: true });
    expect(fixture.componentInstance.changes[1]).toEqual({ id: 'b', start: at(0), end: at(11), kind: 'resize' });
    fixture.detectChanges();
    expect(host.querySelector('[aria-live]')?.textContent).toBe('Build now runs Apr 15, 2026 to Apr 25, 2026');
  });

  it('selects with Enter and a press, and drags by pointer in whole days', () => {
    const { fixture, bar } = render();
    key(bar('Build')!, { key: 'Enter' });
    expect(fixture.componentInstance.selected()).toBe('b');
    const el = bar('Build')!;
    pointer(el, 'pointerdown', 100);
    pointer(el, 'pointermove', 100 + 14 * 3 + 4);
    pointer(el, 'pointerup', 100 + 14 * 3 + 4);
    expect(fixture.componentInstance.changes).toEqual([{ id: 'b', start: at(3), end: at(13), kind: 'move' }]);
    // The end handle resizes.
    const handle = bar('Build')!.querySelector<HTMLElement>('[data-handle="end"]')!;
    pointer(handle, 'pointerdown', 300);
    pointer(handle, 'pointermove', 300 - 14 * 2);
    pointer(handle, 'pointerup', 300 - 14 * 2);
    expect(fixture.componentInstance.changes[1]).toEqual({ id: 'b', start: at(0), end: at(8), kind: 'resize' });
  });

  it('changes nothing when it is not editable', () => {
    const { fixture, host, bar } = render();
    fixture.componentInstance.editable.set(false);
    fixture.detectChanges();
    expect(host.querySelector('.ox-gantt-handle')).toBeNull();
    key(bar('Build')!, { key: 'ArrowRight' });
    pointer(bar('Build')!, 'pointerdown', 100);
    pointer(bar('Build')!, 'pointermove', 200);
    pointer(bar('Build')!, 'pointerup', 200);
    expect(fixture.componentInstance.changes).toEqual([]);
    // It still selects.
    expect(fixture.componentInstance.selected()).toBe('b');
  });

  it('collapses a group from its header, by click and by key', () => {
    const { fixture, host } = render();
    const headers = () => [...host.querySelectorAll<HTMLElement>('.ox-gantt-group')];
    headers()[1].click();
    fixture.detectChanges();
    expect(headers()[1].getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelectorAll('.ox-gantt-bar')).toHaveLength(2);
    key(headers()[1], { key: 'Enter' });
    fixture.detectChanges();
    expect(host.querySelectorAll('.ox-gantt-bar')).toHaveLength(3);
  });

  it('follows the zoom', () => {
    const { fixture, host } = render();
    const width = () => (host.querySelector('.ox-gantt-sheet') as HTMLElement).style.getPropertyValue('--ox-gantt-chart');
    const week = width();
    fixture.componentInstance.zoom.set('month');
    fixture.detectChanges();
    expect(width()).not.toBe(week);
    expect(host.querySelector('.ox-gantt-ticks')?.textContent).toContain('Apr');
  });

  it('replaces only the part a slot draws; bars and milestones keep their role, keys and handles', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.bar')].map((e) => e.textContent)).toEqual(['Tiny 0', 'Design 100', 'Build 40']);
    expect(host.querySelector('.ms')?.textContent).toBe('Ship');
    expect([...host.querySelectorAll('.lab')].map((e) => e.textContent)).toEqual(['Tiny', 'Design', 'Build', 'Ship']);
    expect([...host.querySelectorAll('.grp')].map((e) => e.textContent)).toEqual(['Planning (1)', 'Delivery (2)']);
    expect(host.querySelector('.ox-gantt-progress')).toBeNull();
    const build = host.querySelector<HTMLElement>('[aria-label^="Build"]')!;
    expect(build.getAttribute('role')).toBe('button');
    expect(build.querySelectorAll('[data-handle]')).toHaveLength(2);
    key(build, { key: 'ArrowLeft' });
    expect(fixture.componentInstance.changes).toEqual([{ id: 'b', start: at(-1), end: at(9), kind: 'move' }]);
    key(host.querySelector('.ox-gantt-milestone')!, { key: 'ArrowRight' });
    expect(fixture.componentInstance.changes[1].id).toBe('c');
    host.querySelector<HTMLElement>('.ox-gantt-group')!.click();
    fixture.detectChanges();
    expect(host.querySelector('.ox-gantt-group')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('passes attributes to its elements and takes its words from the translation', () => {
    const fixture = TestBed.createComponent(OxGantt);
    fixture.componentRef.setInput('tasks', TASKS);
    fixture.componentRef.setInput('today', TODAY);
    fixture.componentRef.setInput('pt', { root: { 'data-x': 'y' }, bar: { 'data-bar': 'z' } });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('.ox-gantt-bar')?.getAttribute('data-bar')).toBe('z');
    TestBed.inject(Optimus).setTranslation({ oxGanttToday: 'Vandaag', oxGanttTasks: '{count} taken', aria: { oxGanttLabel: 'Planning' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('.ox-gantt-today-label')?.textContent).toBe('Vandaag');
    expect(host.querySelector('.ox-gantt-corner')?.textContent).toBe('4 taken');
    expect(host.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Planning');
  });
});
