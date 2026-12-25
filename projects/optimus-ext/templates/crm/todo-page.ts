import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { LOOK } from './look';
import { ME } from './model';
import { Picture, RecordLink } from './parts';
import { PlanForm } from './plan-form';
import { Planner } from './planner';
import { TodoRow } from './todo-row';
import { money, sum } from './words';

/** What to do today and after that, and the deals nobody thinks of. */
@Component({
  selector: 'ox-crm-todos',
  imports: [Button, FormsModule, OxEmptyState, Picture, PlanForm, RecordLink, SelectButton, TodoRow],
  template: `
    <div class="stack">
      <div class="line wrap">
        <p-selectbutton size="small" ariaLabel="Whose" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="whose" [ngModel]="who()" (ngModelChange)="who.set($event)" />
        <span class="grow"></span>
        @if (!adding()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Something to do" (onClick)="adding.set(true)" /> }
      </div>
      @if (adding()) { <div class="box form"><ox-crm-plan closable (saved)="adding.set(false)" (left)="adding.set(false)" /></div> }
      @for (group of groups(); track group.id) {
        <section class="stack tight" [attr.aria-label]="group.name">
          <h2 class="sub line"><span [class.bad]="group.id === 'late'">{{ group.name }}</span><span class="muted small count number">{{ group.items.length }}</span></h2>
          <ul class="box">@for (own of group.items; track own.id) { <li><ox-crm-todo [activity]="own" /></li> }</ul>
        </section>
      } @empty { <ox-empty-state icon="pi pi-check-circle" title="Nothing to do" text="Everything is done. Look at the deals without a next step, or call somebody you did not speak to for a while." /> }
    </div>
    <aside class="stack">
      <section class="box" aria-label="Without a next step">
        <header><div class="grow"><h2 class="sub">Without a next step</h2><p class="muted small">{{ waiting().length ? euros(worth()) + ' for which nothing is planned' : 'Every deal has one' }}</p></div></header>
        @if (waiting().length) {
          <ul>@for (own of waiting(); track own.id) { <li class="line"><ox-crm-picture class="small" [ref]="own.company ? $any('company/' + own.company) : $any('deal/' + own.id)" /><span class="grow"><a class="link cut block" [oxRecord]="$any('deal/' + own.id)">{{ own.title }}</a><span class="muted small number">{{ euros(own.value) }}</span></span><p-button size="small" severity="secondary" [outlined]="true" label="Plan" [ariaLabel]="'Plan the next step for ' + own.title" (onClick)="desk.next.set($any('deal/' + own.id))" /></li> }</ul>
        }
      </section>
    </aside>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; align-items: start; gap: 1.5rem; padding-bottom: 2rem; }
    li { padding: 0.5rem 0.5rem 0.5rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .count { font-weight: 400; }
    .form { padding: 1rem; }
    .block { display: block; }
    @container (max-width: 56rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class TodoPage {
  protected readonly desk = inject(Desk);
  private readonly planner = inject(Planner);
  protected readonly euros = money;
  protected readonly adding = signal(false);
  protected readonly whose = [{ value: ME, label: 'Mine' }, { value: 'all', label: 'Everybody’s' }];
  protected readonly who = signal<string>(ME);
  private readonly owner = computed(() => (this.who() === 'all' ? null : this.who()));
  protected readonly groups = computed(() => this.planner.groups(this.owner()));
  /** The most valuable first; one without an owner is everybody's. */
  protected readonly waiting = computed(() => this.planner.unplanned().filter(({ owner }) => !this.owner() || !owner || owner === this.owner()).sort((a, b) => b.value - a.value));
  protected readonly worth = computed(() => sum(this.waiting().map(({ value }) => value)));
}
