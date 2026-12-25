import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { BalanceTable } from './balance-table';
import { LeaveCalendar } from './leave-calendar';
import { LeaveList } from './leave-list';
import { Leaves } from './leaves';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';
import { byName, monthName, monthOf, today } from './words';

type View = 'calendar' | 'asked' | 'left';

/** Who is away and when, what still has to be decided, and what everybody has left. */
@Component({
  selector: 'ox-hrm-leave',
  imports: [BalanceTable, Button, Dialog, FormsModule, LeaveCalendar, LeaveList, OxEmptyState, OxItemPicker, SelectButton],
  template: `
    <div class="line wrap bar">
      @if (view() === 'calendar') {
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="A month back" title="A month back" (onClick)="step(-1)" />
        <h2 class="sub month" aria-live="polite">{{ name() }}</h2>
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="A month on" title="A month on" (onClick)="step(1)" />
        @if (month() !== current) { <p-button size="small" severity="secondary" [outlined]="true" label="This month" (onClick)="month.set(current)" /> }
      }
      @if (view() !== 'asked') { <ox-item-picker label="Team" icon="pi pi-users" multiple [searchable]="false" [items]="teams()" [(selected)]="shown" /> }
      <span class="grow"></span>
      <p-selectbutton size="small" ariaLabel="What to show" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(views())" [ngModel]="view()" (ngModelChange)="view.set($event)" />
    </div>
    @switch (view()) {
      @case ('calendar') {
        <ox-hrm-leave-calendar [month]="month()" [people]="people()" (picked)="open.set($event.id)" />
        <ul class="line wrap small legend">@for (kind of kinds(); track kind.name) { <li><span [style.background]="'color-mix(in srgb, var(--p-' + kind.hue + '-500) 45%, var(--p-content-background))'"></span>{{ kind.name }}</li> }<li><span class="asked"></span>Not decided yet</li><li><span class="tight"></span>Too few of the team there</li></ul>
      }
      @case ('asked') {
        <div class="scroll">
          @if (asked().length) { <ox-hrm-leaves class="box list" named [items]="asked()" /> } @else { <ox-empty-state icon="pi pi-check-circle" title="Nothing to decide" text="When somebody asks for leave, you find it here." [showActionButton]="false" /> }
          @if (mine().length) { <h3>What you asked for</h3><ox-hrm-leaves class="box list" [items]="mine()" /> }
        </div>
      }
      @case ('left') { <ox-hrm-balance-table [people]="people()" /> }
    }
    <p-dialog closeAriaLabel="Close" [header]="who()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!leave()" (visibleChange)="open.set(null)">
      @if (leave(); as own) { <ox-hrm-leaves class="one" [items]="[own]" /> }
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; }
    .month { min-width: 9.5rem; text-align: center; }
    ox-hrm-leave-calendar, ox-hrm-balance-table { flex: 0 1 auto; }
    .scroll { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; min-height: 0; overflow: auto; }
    .list { display: block; background: var(--p-content-background); }
    .one { margin-inline: -1rem; }
    .legend { gap: 0.5rem 1.25rem; color: var(--p-text-muted-color); }
    .legend li { display: inline-flex; align-items: center; gap: 0.5rem; }
    .legend span { width: 0.875rem; height: 0.875rem; border-radius: 3px; box-sizing: border-box; }
    .legend .asked { border: 1px dashed var(--p-text-muted-color); }
    .legend .tight { background: color-mix(in srgb, var(--p-red-500) 30%, transparent); }
    @media (max-width: 40rem) { :host { height: auto; } }
  `],
})
export class LeavePage {
  private readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly current = monthOf(today());
  protected readonly month = signal(this.current);
  protected readonly view = signal<View>('calendar');
  protected readonly shown = signal<string[]>([]);
  /** The leave that was pressed in the calendar. */
  protected readonly open = signal<string | null>(null);
  protected readonly name = computed(() => monthName(this.month()));
  protected readonly asked = computed(() => this.leaves.all().filter((own) => this.leaves.mayDecide(own)).sort((a, b) => a.from.localeCompare(b.from)));
  protected readonly mine = computed(() => this.leaves.of(this.office.viewer()).filter(({ state, to }) => state !== 'yes' && to >= today()));
  protected readonly views = computed(() => {
    const decides = this.office.access() !== 'member';
    return [{ id: 'calendar', name: 'Calendar' }, { id: 'asked', name: decides ? (this.asked().length ? `To decide (${this.asked().length})` : 'To decide') : 'What you asked' }, { id: 'left', name: 'Days left' }];
  });
  protected readonly teams = computed(() => this.office.teams().map(({ id, name }) => ({ id, label: name })));
  protected readonly people = computed(() => [...this.staff.here()].filter(({ team }) => !this.shown().length || this.shown().includes(team)).sort(byName));
  protected readonly leave = computed(() => this.leaves.get(this.open()));
  protected readonly who = computed(() => (this.leave() ? this.staff.person(this.leave()!.person).name : ''));
  /** Only the kinds this viewer sees; the rest is `Away` for them. */
  protected readonly kinds = computed(() => {
    const seen = this.leaves.standing().map((own) => this.leaves.kindFor(own));
    return [...new Map(seen.map((kind) => [kind.name, kind])).values()];
  });

  protected step(by: number): void {
    this.month.set(monthOf(`${this.month()}-01`, by));
  }
}
