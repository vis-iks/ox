import { Component, computed, inject, input } from '@angular/core';
import { Issues } from './issues';
import { EpicTag, Face, KindIcon, LabelTag, PriorityIcon, Stuck } from './parts';
import { dueLook, shortDay } from './words';

/** What is on a card of the board: only what helps you choose the next one. */
@Component({
  selector: 'ox-tracker-card',
  imports: [EpicTag, Face, KindIcon, LabelTag, PriorityIcon, Stuck],
  template: `
    @if (issue(); as own) {
      <span class="title">{{ own.title }}</span>
      @if (own.epic || own.labels.length) {
        <span class="tags"><ox-tracker-epic [id]="own.epic" />@for (id of own.labels; track id) { <ox-tracker-label [id]="id" /> }</span>
      }
      <span class="foot">
        <span class="about">
          <ox-tracker-kind [kind]="own.kind" />
          <span class="key" [class.done]="issues.isDone(own)">{{ own.key }}</span>
          <ox-tracker-stuck [issue]="own" />
          @if (own.due && !issues.isDone(own)) { <span class="due" [class]="due()">{{ day(own.due) }}</span> }
          @if (parts(); as parts) { <span class="parts" [title]="parts.done + ' of ' + parts.all + ' parts are finished'"><i class="pi pi-check-square" aria-hidden="true"></i>{{ parts.done }}/{{ parts.all }}</span> }
        </span>
        <span class="own">
          @if (own.points !== null) { <span class="points" [title]="own.points + ' points'">{{ own.points }}</span> }
          <ox-tracker-priority [priority]="own.priority" />
          <ox-tracker-face alone size="small" [id]="own.assignee" />
        </span>
      </span>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; }
    .title { line-height: 1.4; overflow-wrap: anywhere; }
    .tags { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .foot { display: flex; align-items: flex-end; gap: 0.5rem; min-width: 0; color: var(--p-text-muted-color); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
    .key { white-space: nowrap; }
    .key.done { text-decoration: line-through; }
    .due { white-space: nowrap; }
    .due.late { color: var(--p-red-500); font-weight: 500; }
    .due.soon { color: var(--p-orange-500); font-weight: 500; }
    .parts { display: inline-flex; align-items: center; gap: 0.25rem; }
    .parts .pi { font-size: 0.75rem; }
    .about, .own { display: flex; align-items: center; gap: 0.25rem 0.5rem; min-height: 1.5rem; }
    .about { flex: 1; flex-wrap: wrap; min-width: 0; }
    .points { min-width: 1.5rem; padding: 0 0.375rem; box-sizing: border-box; border-radius: var(--p-border-radius-md); background: var(--p-content-hover-background); line-height: 1.375rem; text-align: center; }
  `,
})
export class Card {
  protected readonly issues = inject(Issues);
  readonly key = input.required<string>();
  protected readonly day = shortDay;
  protected readonly issue = computed(() => this.issues.get(this.key()));
  protected readonly due = computed(() => dueLook(this.issue()?.due ?? null, false) ?? '');
  protected readonly parts = computed(() => {
    const parts = this.issues.under(this.key());
    return parts.length ? { all: parts.length, done: parts.filter((own) => this.issues.isDone(own)).length } : null;
  });
}
