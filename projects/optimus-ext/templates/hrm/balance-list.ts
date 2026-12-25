import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { OxProgressRing } from 'optimus-ext/progress-ring';
import { Leaves } from './leaves';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';
import { count, today } from './words';

/** What somebody has left of each kind of leave this year. */
@Component({
  selector: 'ox-hrm-balances',
  imports: [OxProgressRing],
  template: `
    <ul>
      @for (own of all(); track own.kind.id) {
        <li>
          @if (own.given) { <ox-progress-ring [label]="own.kind.name + ' that is left'" size="small" doneSeverity="primary" [severity]="own.left < 0 ? 'danger' : 'primary'" [value]="own.left < 0 ? 0 : own.left" [max]="own.given + own.kept" [valueText]="words(own.left, 'day') + ' left'" /> }
          @else { <i [class]="own.kind.icon" aria-hidden="true"></i> }
          <div class="grow"><p class="number"><span class="strong">{{ own.given ? words(own.left, 'day') + ' left' : words(own.taken + own.planned, 'day') }}</span></p><p class="muted small">{{ own.kind.name }}</p></div>
          @if (own.given) { <p class="muted small number end">{{ detail(own) }}</p> }
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    :host { display: block; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.625rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > i { width: 1.5rem; color: var(--p-text-muted-color); text-align: center; }
    .end { text-align: end; }
  `],
})
export class BalanceList {
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<string>();
  /** Every kind, also those without a number of days, when something was taken. */
  readonly whole = input(false, { transform: booleanAttribute });
  protected readonly words = count;
  protected readonly all = computed(() => {
    const person = this.staff.person(this.person());
    return this.office.kinds().map(({ id }) => this.leaves.balance(person, id)).filter((own) => (own.given && (this.whole() || own.kind.id === 'holiday' || own.taken || own.planned)) || (this.whole() && own.taken + own.planned > 0));
  });
  protected detail({ given, kept, taken, planned, asked }: ReturnType<Leaves['balance']>): string {
    return [`${given + kept} in ${today().slice(0, 4)}`, taken ? `${taken} taken` : '', planned ? `${planned} planned` : '', asked ? `${asked} asked` : ''].filter(Boolean).join(', ');
  }
}
