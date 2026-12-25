import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Leave } from './model';
import { LEAVE_STATES } from './names';
import { NoButton } from './no-button';
import { Office } from './office';
import { PersonLink, StateTag } from './parts';
import { count, shortDay, span } from './words';

/** Leave in rows: what, when, how many days and whether it is agreed, with what you can do about it. */
@Component({
  selector: 'ox-hrm-leaves',
  imports: [Button, NoButton, PersonLink, StateTag],
  template: `
    <ul>
      @for (own of all(); track own.id) {
        @let kind = leaves.kindFor(own);
        <li>
          @if (named()) { <ox-hrm-person class="who" [id]="own.person" /> } @else { <i class="kind" [class]="kind.icon" [style.color]="'var(--p-' + kind.hue + '-500)'" aria-hidden="true"></i> }
          <div class="grow"><p><span class="strong">{{ span(own.from, own.to) }}</span> {{ kind.name }}</p><p class="small muted">{{ about(own) }}</p>@if (own.why) { <p class="small muted">“{{ own.why }}”</p> }@if (own.state === 'asked') { @for (tight of leaves.tight(own, own.id).slice(0, 1); track tight.day) { <p class="small tight"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ tight.there }} of {{ tight.of }} left on {{ short(tight.day) }}</p> } }</div>
          @if (leaves.mayDecide(own)) { <span class="line acts"><ox-hrm-no [key]="own.id" [about]="kind.name + ', ' + span(own.from, own.to)" (refused)="leaves.decide([own.id], false, $event)" /><p-button size="small" label="Agree" [ariaLabel]="'Agree: ' + kind.name + ', ' + span(own.from, own.to)" (onClick)="leaves.decide([own.id], true)" /></span> }
          @else { <ox-hrm-state [state]="states[own.state]" /> }
          @if (leaves.mayChange(own)) { <span class="line acts"><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + kind.name + ', ' + span(own.from, own.to)" title="Change" (onClick)="office.asking.set(own)" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Take ' + kind.name + ', ' + span(own.from, own.to) + ' off'" title="Take off" (onClick)="leaves.remove(own.id)" /></span> }
        </li>
      } @empty { <li class="small muted">{{ empty() }}</li> }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 0.625rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .kind { width: 1.25rem; text-align: center; }
    .who { width: 11rem; }
    .grow { flex-basis: 12rem; }
    .acts { flex: none; gap: 0.25rem; }
    .tight { display: flex; align-items: center; gap: 0.375rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
  `],
})
export class LeaveList {
  protected readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  readonly items = input.required<readonly Leave[]>();
  /** With who it is of. */
  readonly named = input(false, { transform: booleanAttribute });
  readonly empty = input('No leave yet.');
  protected readonly states = LEAVE_STATES;
  protected readonly span = span;
  protected readonly short = shortDay;
  protected readonly all = computed(() => this.items());

  protected about(own: Leave): string {
    const days = own.half ? `only the ${own.half}` : count(this.leaves.days(own), 'day');
    return [days[0].toUpperCase() + days.slice(1), this.leaves.kindFor(own).id === own.kind ? own.note : ''].filter(Boolean).join('. ');
  }
}
