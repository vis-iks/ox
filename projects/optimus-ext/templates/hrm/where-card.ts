import { Component, computed, inject, input } from '@angular/core';
import { OxItemPicker, OxPickerButton } from 'optimus-ext/item-picker';
import { Card } from './card';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { Staff } from './staff';
import { addDays, mondayOf, today, weekday, weekdayName } from './words';

/** Where somebody works on each day of a normal week. Press a day to change it. */
@Component({
  selector: 'ox-hrm-where',
  imports: [Card, OxItemPicker, OxPickerButton],
  template: `
    <ox-hrm-card title="A normal week">
      <span acts class="muted small number">{{ person().hours }} hours</span>
      <ul>
        @for (day of days(); track day.at) {
          <li [class.now]="day.at === now" [class.off]="!day.where">
            <span class="small muted" [title]="day.name">{{ day.name.slice(0, 3) }}</span>
            @if (may() && day.where) {
              <ox-item-picker [label]="day.name + ': ' + day.where.name" [searchable]="false" [items]="places()" [selected]="[day.where.id]" (selectedChange)="set(day.at, $event[0])">
                <ng-template oxPickerButton><span class="place"><i [class]="day.where.icon" aria-hidden="true"></i><span class="small">{{ day.where.name }}</span></span></ng-template>
              </ox-item-picker>
            } @else { <span class="place">@if (day.where) { <i [class]="day.where.icon" aria-hidden="true"></i><span class="small">{{ day.where.name }}</span> } @else { <span class="small muted">Free</span> }</span> }
          </li>
        }
      </ul>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ul { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.5rem; }
    li { display: grid; justify-items: center; align-content: start; gap: 0.375rem; min-width: 0; padding: 0.625rem 0.125rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 60%, var(--p-content-background)); text-align: center; }
    .now { background: var(--p-highlight-background); }
    .now, li.now .place, li.now .place i { color: var(--p-highlight-color); }
    .now > span:first-child { font-weight: 600; }
    .off { opacity: 0.7; }
    .place { display: grid; justify-items: center; align-content: center; gap: 0.375rem; min-height: 3rem; font-size: 0.875rem; line-height: 1.25; text-align: center; white-space: normal; overflow-wrap: anywhere; }
    .place i { font-size: 1.125rem; color: var(--p-primary-color); }
    ox-item-picker { max-width: 100%; --p-oxitempicker-value-padding: 0.25rem 0; }
  `],
})
export class WhereCard {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  protected readonly now = weekday(today());
  protected readonly may = computed(() => this.staff.may('work', this.person().id));
  protected readonly places = computed(() => this.office.wheres().map(({ id, name, icon }) => ({ id, label: name, icon })));
  protected readonly days = computed(() => [1, 2, 3, 4, 5].map((at) => ({ at, name: weekdayName(addDays(mondayOf(today()), at - 1)), where: this.person().days.includes(at) ? this.office.where(this.person().where[at] ?? this.office.sites()[0].id) : undefined })));

  protected set(day: number, place: string | undefined): void {
    const { id, where } = this.person();
    if (place && place !== where[day]) this.staff.set([id], { where: { ...where, [day]: place } }, `${this.days()[day - 1].name}: ${this.office.where(place)!.name}`);
  }
}
