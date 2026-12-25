import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Desk } from './desk';
import { GivesBack } from './keyboard';
import { Library } from './library';
import { LOOK } from './look';
import { Picked } from './picked';
import { clock, count, longDay } from './words';

/** Another date and time, or for a camera with a wrong clock: so many hours earlier or later. */
@Component({
  selector: 'ox-photos-date-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, GivesBack, InputNumber, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Change date and time" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!desk.dating()" (visibleChange)="desk.dating.set(null)">
      @if (first(); as own) {
        <form class="stack" (ngSubmit)="save()">
          <p-selectbutton fluid optionLabel="name" optionValue="id" ariaLabel="How to change it" [allowEmpty]="false" [options]="ways" [ngModel]="way()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="way.set($event)" />
          @if (way() === 'to') {
            <div class="field"><label for="photos-date">{{ all().length > 1 ? 'The first photo was taken on' : 'Taken on' }}</label><p-datepicker inputId="photos-date" name="date" fluid appendTo="body" dateFormat="D d M yy" [showTime]="true" [firstDayOfWeek]="1" [maxDate]="today" [ngModel]="at()" (ngModelChange)="at.set($event)" /></div>
          } @else {
            <div class="field"><label for="photos-hours">Hours later, or earlier with a minus</label><p-inputnumber inputId="photos-hours" name="hours" fluid [showButtons]="true" [min]="-9000" [max]="9000" [ngModel]="hours()" (onInput)="hours.set(+($event.value ?? 0))" (ngModelChange)="hours.set($event ?? 0)" /></div>
          }
          <p class="small muted" aria-live="polite">{{ sum() }}</p>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.dating.set(null)" /><p-button label="Save" [disabled]="!moved()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK],
})
export class DateDialog {
  protected readonly desk = inject(Desk);
  private readonly library = inject(Library);
  private readonly picked = inject(Picked);
  protected readonly today = new Date();
  protected readonly ways = [{ id: 'to', name: 'Choose a date' }, { id: 'by', name: 'Move the clock' }];
  protected readonly way = linkedSignal<unknown, 'to' | 'by'>({ source: this.desk.dating, computation: () => 'to' });
  protected readonly all = computed(() => this.library.of(this.desk.dating() ?? []).filter(({ owner }) => owner === 'me'));
  protected readonly first = computed(() => this.all().reduce((early, own) => (own.at < early.at ? own : early), this.all()[0]));
  protected readonly at = linkedSignal<Date | null>(() => (this.first() ? new Date(this.first().at) : null));
  protected readonly hours = linkedSignal<unknown, number>({ source: this.desk.dating, computation: () => 0 });
  private readonly goal = computed(() => (this.way() === 'to' ? this.at() : this.first() && new Date(this.first().at.getTime() + this.hours() * 3_600_000)));
  protected readonly moved = computed(() => !!this.goal() && !!this.first() && this.goal()!.getTime() !== this.first().at.getTime());
  protected readonly sum = computed(() => {
    const [own, goal] = [this.first(), this.goal()];
    if (!own || !goal) return 'Choose a date.';
    const change = this.moved() ? `${longDay(own.at)}, ${clock(own.at)} becomes ${longDay(goal)}, ${clock(goal)}.` : `Now ${longDay(own.at)}, ${clock(own.at)}.`;
    return this.all().length > 1 ? `${change} The other ${count(this.all().length - 1, 'photo')} move along, so the time between them stays.` : change;
  });

  protected save(): void {
    if (!this.moved()) return;
    this.library.setDate(this.all().map(({ id }) => id), this.goal()!);
    this.desk.dating.set(null);
    this.picked.clear();
  }
}
