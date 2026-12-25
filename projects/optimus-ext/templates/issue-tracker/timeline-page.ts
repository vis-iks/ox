import { Component, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type Zoom, axisOf } from './axis';
import { EpicBar } from './epic-bar';
import { FilterBar } from './filter-bar';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import { IssueLinkTo, KindIcon, StatusTag } from './parts';
import { Sprints } from './sprints';
import { addDays, daysBetween, today } from './words';

/** The months ahead: when each epic is worked on, with the sprints above them. Pull a bar to plan it again. */
@Component({
  selector: 'ox-tracker-timeline',
  imports: [Button, EpicBar, FilterBar, FormsModule, IssueLinkTo, KindIcon, SelectButton, StatusTag],
  template: `
    <ox-tracker-filter-bar>
      <p-button size="small" severity="secondary" [outlined]="true" label="Today" (onClick)="toToday()" />
      <p-selectbutton size="small" ariaLabel="Zoom" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="zooms" [ngModel]="zoom()" (ngModelChange)="zoom.set($event)" />
    </ox-tracker-filter-bar>
    <div #scroller class="box scroll" tabindex="0" role="region" aria-label="Timeline">
      <div class="sheet" [style.width]="'calc(var(--names) + ' + axis().width + 'px)'">
        <div class="row head">
          <div class="name muted small">Epics</div>
          <div class="track">@for (month of axis().months; track month.left) { <span class="month small" [style.left.px]="month.left" [style.width.px]="month.width"><span>{{ month.label }}</span></span> }</div>
        </div>
        <div class="row head sprints">
          <div class="name muted small">Sprints</div>
          <div class="track">@for (sprint of spans(); track sprint.id) { <span class="sprint small cut" [class.now]="sprint.state === 'running'" [style.left.px]="sprint.left" [style.width.px]="sprint.width" [title]="sprint.name + (sprint.goal ? ': ' + sprint.goal : '')">{{ zoom() === 'quarters' ? '' : sprint.name }}</span> }</div>
        </div>
        @for (epic of epics(); track epic.key) {
          <div class="row">
            <div class="name">
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="unfolded().includes(epic.key) ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" [ariaLabel]="'Issues of ' + epic.title" (onClick)="fold(epic.key)" />
              <span class="dot" [style.background]="epic.color"></span><a class="link grow cut" [oxIssue]="epic.key" [title]="epic.title">{{ epic.title }}</a>
              @if (!epic.from) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-calendar-plus" [ariaLabel]="'Plan ' + epic.title" title="Plan it from today" (onClick)="plan(epic)" /> }
            </div>
            <div class="track">@if (epic.from && epic.to) { <ox-tracker-epic-bar [epic]="epic" [axis]="axis()" /> } @else { <span class="muted small later" [style.left.px]="now() + 12">Not planned yet</span> }</div>
          </div>
          @if (unfolded().includes(epic.key)) {
            @for (issue of under(epic.key); track issue.key) {
              <div class="row small">
                <div class="name child"><ox-tracker-kind [kind]="issue.kind" /><a class="link grow cut" [oxIssue]="issue.key" [title]="issue.title">{{ issue.title }}</a><ox-tracker-status [id]="issue.status" /></div>
                <div class="track">@if (spanOf(issue); as span) { <span class="part" [style.background]="epic.color" [style.left.px]="span.left" [style.width.px]="span.width" [title]="span.name"></span> }</div>
              </div>
            } @empty { <div class="row small"><div class="name child muted">Nothing here</div><div class="track"></div></div> }
          }
        }
        <div class="lines" aria-hidden="true">@for (line of axis().lines; track line.left) { <span [style.left.px]="line.left"></span> }<span class="now" [style.left.px]="now()"></span></div>
      </div>
    </div>
    <p class="muted small">Drag a bar to move it, or one of its ends. With the keyboard: the arrows move it a day, Shift and an arrow pulls the end.</p>
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; --names: 19rem; }
      .scroll { flex: 0 1 auto; min-height: 12rem; overflow: auto; outline: none; }
      .scroll:focus-visible { border-color: var(--p-focus-ring-color); }
      .sheet { position: relative; min-width: 100%; }
      .row { display: flex; }
      .row + .row { border-top: 1px solid var(--p-content-border-color); }
      .name { position: sticky; inset-inline-start: 0; z-index: 3; display: flex; flex: none; align-items: center; gap: 0.5rem; box-sizing: border-box; width: var(--names); min-height: 2.5rem; padding: 0 0.5rem 0 0.25rem; border-inline-end: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
      .head .name { padding-inline-start: 1rem; }
      .child { min-height: 2.25rem; padding-inline-start: 2.75rem; }
      .dot { flex: none; width: 0.75rem; height: 0.75rem; border-radius: 50%; }
      .track { position: relative; flex: 1; z-index: 1; }
      .month { position: absolute; inset-block: 0; display: flex; align-items: center; box-sizing: border-box; border-inline-start: 1px solid var(--p-content-border-color); font-weight: 500; }
      .month > span { position: sticky; inset-inline-start: calc(var(--names) + 0.5rem); padding-inline: 0.5rem; white-space: nowrap; }
      .sprint { position: absolute; top: 0.5rem; box-sizing: border-box; height: 1.5rem; padding: 0 0.5rem; border: 1px solid var(--p-content-background); border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); line-height: 1.375rem; }
      .sprint.now { background: var(--p-highlight-background); color: var(--p-highlight-color); font-weight: 500; }
      .later { position: absolute; line-height: 2.5rem; white-space: nowrap; }
      .part { position: absolute; top: calc(50% - 0.1875rem); height: 0.375rem; border-radius: 0.1875rem; opacity: 0.7; }
      .lines { position: absolute; inset: 5rem 0 0 var(--names); pointer-events: none; }
      .lines span { position: absolute; inset-block: 0; width: 1px; background: color-mix(in srgb, var(--p-content-border-color) 55%, transparent); }
      .lines .now { width: 2px; background: var(--p-primary-color); }
      @media (max-width: 48rem) { :host { --names: 10rem; } .child { padding-inline-start: 0.75rem; } .child ox-tracker-status { display: none; } }
    `,
  ],
})
export class TimelinePage {
  private readonly issues = inject(Issues);
  private readonly filters = inject(Filters);
  private readonly sprints = inject(Sprints);
  protected readonly zooms = [{ value: 'weeks', label: 'Weeks' }, { value: 'months', label: 'Months' }, { value: 'quarters', label: 'Quarters' }];
  protected readonly zoom = signal<Zoom>('months');
  protected readonly unfolded = signal<readonly string[]>([]);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  /** With a filter only the epics that have something that fits. */
  protected readonly epics = computed(() => (this.filters.any() ? this.issues.epics().filter(({ key }) => this.filters.epics().includes(key) || this.under(key).length) : this.issues.epics()));
  /** The first and last day once, so the axis stays where it is while you pull a bar. */
  private readonly days = this.issues.epics().flatMap(({ from, to }) => [from, to]).filter((day) => !!day) as string[];
  protected readonly axis = computed(() => axisOf([today(), ...this.days, ...this.epics().flatMap(({ from, to }) => (from && to ? [from, to] : [])), ...this.sprints.all().flatMap(({ from, to }) => (from && to ? [from, to] : []))], this.zoom()));
  protected readonly now = computed(() => this.at(today()));
  protected readonly spans = computed(() => this.sprints.all().filter(({ from, to }) => from && to).map((sprint) => ({ ...sprint, left: this.at(sprint.from!), width: (daysBetween(sprint.from!, sprint.to!) + 1) * this.axis().perDay })));

  constructor() {
    afterNextRender(() => this.toToday());
  }
  private at(day: string): number {
    return daysBetween(this.axis().from, day) * this.axis().perDay;
  }
  protected under(key: string): readonly Issue[] {
    return this.filters.shown().filter(({ epic }) => epic === key);
  }
  /** An issue is on the timeline by its sprint. */
  protected spanOf({ sprint }: Issue) {
    return this.spans().find(({ id }) => id === sprint);
  }
  protected fold(key: string): void {
    this.unfolded.update((all) => (all.includes(key) ? all.filter((own) => own !== key) : [...all, key]));
  }
  protected plan({ key, title }: Issue): void {
    this.issues.set([key], { from: today(), to: addDays(today(), 27) }, `${title} is on the timeline`);
  }
  protected toToday(): void {
    const box = this.scroller().nativeElement;
    box.scrollLeft = this.now() - (box.clientWidth - 304) / 3;
  }
}
