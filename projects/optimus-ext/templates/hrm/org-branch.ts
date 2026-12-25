import { Component, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { Face, PlaceLink } from './parts';
import { Staff } from './staff';
import { byName, count } from './words';

/** One person of the organogram, and everybody under them: side by side for the first level, below each other from there on. */
@Component({
  selector: 'ox-hrm-branch',
  imports: [Face, PlaceLink, forwardRef(() => OrgBranch)],
  template: `
    @let own = person();
    <div class="node" [class.top]="level() === 0" [class.faint]="shown() && !shown()!.has(own.id)" [class.over]="over()" [attr.draggable]="movable() && !!own.lead" (dragstart)="drag($event)" (dragover)="hover($event)" (dragleave)="over.set(false)" (drop)="drop($event)">
      <ox-hrm-face [id]="own.id" />
      <div class="grow"><a class="link name cut" draggable="false" [oxPlace]="{ page: 'people', person: own.id }">{{ own.name }}</a><p class="muted small role">{{ own.role }}</p></div>
      @if (under().length) { <button type="button" [attr.aria-expanded]="open()" [attr.aria-label]="words(under().length, 'person', 'people') + ' under ' + own.name" (click)="open.set(!open())"><span class="number">{{ under().length }}</span><i class="pi pi-chevron-down" [class.turned]="open()" aria-hidden="true"></i></button> }
    </div>
    @if (also().length) { <p class="also muted small">Also {{ also().join(', ') }}</p> }
    @if (open() && under().length) {
      <ul [class.wide]="level() === 0">@for (next of under(); track next.id) { <li><ox-hrm-branch [person]="next" [level]="level() + 1" [shown]="shown()" [movable]="movable()" (moved)="moved.emit($event)" /></li> }</ul>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); --line: 1px solid var(--p-content-border-color); }
    .node { display: flex; align-items: center; gap: 0.625rem; box-sizing: border-box; min-height: 3.25rem; padding: 0.5rem 0.625rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); transition: opacity var(--p-transition-duration), border-color var(--p-transition-duration); }
    .node[draggable='true'] { cursor: grab; }
    .node.over { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
    .faint { opacity: 0.35; }
    .name { display: block; font-weight: 500; }
    button { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.375rem; border: 0; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); color: var(--p-text-muted-color); font: inherit; font-size: 0.75rem; cursor: pointer; }
    button i { font-size: 0.625rem; transition: transform var(--p-transition-duration); }
    button i.turned { transform: rotate(180deg); }
    .also { padding: 0.125rem 0.625rem 0; font-size: 0.75rem; }
    ul:not(.wide) { display: grid; gap: 0.5rem; margin-inline-start: 1rem; padding-top: 0.5rem; }
    ul:not(.wide) > li { position: relative; padding-inline-start: 1rem; }
    ul:not(.wide) > li::before { position: absolute; inset-inline-start: 0; top: -0.5rem; width: 1rem; height: 2.125rem; box-sizing: border-box; border: solid var(--p-content-border-color); border-width: 0 0 1px 1px; border-end-start-radius: var(--p-content-border-radius); content: ''; }
    ul:not(.wide) > li:not(:last-child)::after { position: absolute; inset-block: -0.5rem 0; inset-inline-start: 0; border-inline-start: var(--line); content: ''; }
    .wide { display: flex; justify-content: center; padding-top: 1.5rem; position: relative; }
    .wide::before { position: absolute; top: 0; left: 50%; height: 0.75rem; border-inline-start: var(--line); content: ''; }
    .wide > li { position: relative; flex: 1 1 0; min-width: 12.5rem; max-width: 18rem; box-sizing: border-box; padding: 0.75rem 0.375rem 0; }
    .wide > li::before { position: absolute; top: -0.75rem; left: 50%; height: 1.5rem; border-inline-start: var(--line); content: ''; }
    .wide > li::after { position: absolute; top: -0.75rem; inset-inline: 0; border-top: var(--line); content: ''; }
    .wide > li:first-child::after { inset-inline-start: 50%; }
    .wide > li:last-child::after { inset-inline-end: 50%; }
    .wide > li:only-child::after { content: none; }
    .top { justify-self: center; }
    .role { line-height: 1.3; }
    @media (prefers-reduced-motion: reduce) { .node, button i { transition: none; } }
  `],
})
export class OrgBranch {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  readonly level = input(0);
  /** Who fits the search; the others are faint. */
  readonly shown = input<ReadonlySet<string> | null>(null);
  readonly movable = input(false);
  readonly moved = output<{ readonly person: string; readonly lead: string }>();
  protected readonly open = signal(true);
  protected readonly over = signal(false);
  protected readonly words = count;
  protected readonly under = computed(() => [...this.staff.under(this.person().id)].sort((a, b) => this.staff.under(b.id).length - this.staff.under(a.id).length || byName(a, b)));
  protected readonly also = computed(() => this.person().parts.slice(1).map(({ team, share }) => `${this.office.team(team).name} ${share}%`));

  protected drag(event: DragEvent): void {
    event.dataTransfer?.setData('text/x-person', this.person().id);
    event.stopPropagation();
  }
  protected hover(event: DragEvent): void {
    if (!this.movable() || !event.dataTransfer?.types.includes('text/x-person')) return;
    event.preventDefault();
    this.over.set(true);
  }
  protected drop(event: DragEvent): void {
    this.over.set(false);
    const person = event.dataTransfer?.getData('text/x-person');
    if (!person || person === this.person().id) return;
    event.preventDefault();
    this.moved.emit({ person, lead: this.person().id });
  }
}
