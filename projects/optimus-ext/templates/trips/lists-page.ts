import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Thing, Trip } from './model';
import { ThingCard } from './thing-card';
import { Things } from './things';
import { Trips } from './trips';
import { away, count, isoDay, toDate } from './words';

/** What to do before you go and what to take, by person. */
@Component({
  selector: 'ox-trips-lists-page',
  imports: [Button, DatePicker, DIALOG, FormsModule, ProgressBar, Select, SelectButton, ThingCard],
  template: `
    <div class="page">
      <div class="line wrap top">
        <p-selectbutton ariaLabel="Which list" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(kinds)" [ngModel]="list()" (ngModelChange)="list.set($event)" />
        <span class="grow bar"><p-progressbar [value]="part()" [showValue]="false" [attr.aria-label]="'Done of ' + (list() === 'do' ? 'what to do' : 'the packing')" /><span class="small muted">{{ sum() }}</span></span>
        <p-selectbutton size="small" ariaLabel="Whose" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(whose)" [ngModel]="mine()" (ngModelChange)="mine.set($event)" />
      </div>
      <div class="cards">@for (who of people(); track who) { <ox-trips-thing-card [trip]="trip()" [list]="list()" [who]="who" (onWhen)="open.set($event)" /> }</div>
    </div>
    <p-dialog closeAriaLabel="Close" [header]="thing()?.text ?? ''" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(24rem, calc(100vw - 2rem))' }" [visible]="!!thing()" (visibleChange)="open.set(null)">
      @if (thing(); as own) {
        <div class="stack">
          <div class="field"><label for="trips-thing-who">Who does it</label><p-select fluid inputId="trips-thing-who" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(names())" [ngModel]="own.who ?? ''" (ngModelChange)="things.update(own.id, { who: $event || null })" /></div>
          <div class="field"><span class="label">Before</span><p-datepicker fluid [inline]="true" [firstDayOfWeek]="1" [ngModel]="date()" (ngModelChange)="things.update(own.id, { due: iso($event) })" /></div>
        </div>
      }
      <ng-template #footer>@if (thing()?.due) { <p-button severity="secondary" [text]="true" label="No day" (onClick)="things.update(open()!, { due: undefined })" /> }<p-button label="Done" (onClick)="open.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .top { gap: 0.75rem 1.5rem; }
    .bar { display: grid; flex-basis: 12rem; gap: 0.375rem; }
    p-progressbar { display: block; --p-progressbar-height: 0.5rem; }
    .cards { columns: 22rem; column-gap: 1rem; }
    ox-trips-thing-card { margin-bottom: 1rem; break-inside: avoid; }
  `],
})
export class ListsPage {
  private readonly desk = inject(Desk);
  protected readonly things = inject(Things);
  private readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly kinds = [{ id: 'do', name: 'To do' }, { id: 'pack', name: 'Packing' }];
  protected readonly whose = [{ id: false, name: 'Everybody' }, { id: true, name: 'Only yours' }];
  protected readonly list = signal<Thing['list']>('do');
  protected readonly mine = signal(false);
  protected readonly open = signal<string | null>(null);
  protected readonly thing = computed(() => this.things.current().find(({ id }) => id === this.open()) ?? null);
  protected readonly date = computed(() => (this.thing()?.due ? toDate(this.thing()!.due!) : null));
  protected readonly names = computed(() => [{ id: '', name: 'All of you' }, ...this.trips.travellers(this.trip()).map((id) => this.desk.person(id))]);

  /** You first, then what is for all of you, then the others. */
  protected readonly people = computed<readonly (string | null)[]>(() => {
    const [viewer, all] = [this.desk.viewer(), this.trips.travellers(this.trip())];
    const own = all.includes(viewer) ? [viewer] : [];
    return this.mine() ? [...own, null] : [...own, null, ...all.filter((id) => id !== viewer)];
  });
  private readonly all = computed(() => this.things.current().filter((own) => own.list === this.list() && (!this.mine() || own.who === null || own.who === this.desk.viewer())));
  protected readonly part = computed(() => (this.all().length ? Math.round((this.all().filter(({ done }) => done).length / this.all().length) * 100) : 0));
  protected readonly sum = computed(() => {
    const left = this.all().filter(({ done }) => !done).length;
    const { from } = this.trip();
    const go = from && from > this.desk.today() ? `, you leave ${away(from, this.desk.today())}` : '';
    return left ? `${count(left, 'thing')} left${go}` : `Everything is done${go}`;
  });
  protected readonly iso = (date: Date | null): string | undefined => (date ? isoDay(date) : undefined);
}
