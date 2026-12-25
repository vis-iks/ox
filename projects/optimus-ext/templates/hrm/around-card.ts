import { Component, computed, inject, input } from '@angular/core';
import { Card } from './card';
import { Directory } from './directory';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { Face, PlaceLink } from './parts';
import { Staff } from './staff';

/** A small organogram: who leads somebody, who works beside them, and who they lead. */
@Component({
  selector: 'ox-hrm-around',
  imports: [Card, Face, PlaceLink],
  template: `
    <ox-hrm-card [title]="'Around ' + them()">
      <a acts class="link muted small" href="#/people" (click)="$event.preventDefault(); whole()">Whole organogram</a>
      <ol>
        @for (own of above(); track own.id) { <li><a class="node" [oxPlace]="{ page: 'people', person: own.id }"><ox-hrm-face size="small" [id]="own.id" /><span class="cut">{{ own.name }}</span><span class="muted small cut">{{ own.role }}</span></a></li> }
        <li><span class="node me" aria-current="true"><ox-hrm-face size="small" [id]="person().id" /><span class="cut">{{ person().name }}</span><span class="small cut">{{ person().role }}</span></span></li>
      </ol>
      @if (under().length) { <h4 class="small muted">Leads</h4><ul>@for (own of under(); track own.id) { <li><a class="chip" [oxPlace]="{ page: 'people', person: own.id }"><ox-hrm-face size="small" [id]="own.id" />{{ own.name }}</a></li> }</ul> }
      @if (beside().length) { <h4 class="small muted">Beside {{ them() }}</h4><ul>@for (own of beside(); track own.id) { <li><a class="chip" [oxPlace]="{ page: 'people', person: own.id }"><ox-hrm-face size="small" [id]="own.id" />{{ own.name }}</a></li> }</ul> }
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ol { display: grid; gap: 0.75rem; }
    ol li { position: relative; }
    ol li + li::before { position: absolute; bottom: 100%; left: 1.375rem; height: 0.75rem; border-inline-start: 1px solid var(--p-content-border-color); content: ''; }
    .node { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 0.5rem; padding: 0.4375rem 0.625rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    .node .small.cut { text-align: end; }
    .me { border-color: transparent; background: var(--p-highlight-background); color: var(--p-highlight-color); font-weight: 600; }
    .me .small { font-weight: 400; }
    h4 { margin: 1rem 0 0.5rem; font-weight: 400; }
    ul { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .chip { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.1875rem 0.625rem 0.1875rem 0.1875rem; border-radius: 1rem; background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); color: inherit; font-size: 0.875rem; text-decoration: none; }
    :is(a.node, .chip):hover { background: var(--p-content-hover-background); }
  `],
})
export class AroundCard {
  private readonly directory = inject(Directory);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  /** Everybody above, the highest first. */
  protected readonly them = computed(() => (this.person().id === this.office.viewer() ? 'you' : 'them'));
  protected readonly above = computed(() => {
    const all: Person[] = [];
    for (let lead = this.person().lead; lead; lead = this.staff.person(lead).lead) all.unshift(this.staff.person(lead));
    return all;
  });
  protected readonly under = computed(() => this.staff.under(this.person().id));
  protected readonly beside = computed(() => (this.person().lead ? this.staff.under(this.person().lead!).filter(({ id }) => id !== this.person().id) : []));

  protected whole(): void {
    this.directory.clear();
    this.directory.view.set('tree');
    this.office.show('people');
  }
}
