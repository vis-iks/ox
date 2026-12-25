import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { Files } from './files';
import { Leaves } from './leaves';
import { LOOK } from './look';
import { Office } from './office';
import { Staff } from './staff';
import { addDays, count, firstName, isoDay, listed, monthOf, toDate, today } from './words';

const REASONS = ['Another job', 'Moves away', 'Stops working', 'The contract ends', 'We ended it', 'Did not say'];

/** Somebody's last day, with everything that comes with it. */
@Component({
  selector: 'ox-hrm-goodbye-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="own().name + ' leaves'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!office.leaving()" (visibleChange)="office.leaving.set(null)">
      <form class="stack" (ngSubmit)="save()">
        <div class="field"><label for="hrm-last-why">Why</label><p-select inputId="hrm-last-why" name="why" fluid appendTo="body" [editable]="true" [options]="reasons" [ngModel]="why()" (ngModelChange)="why.set($event ?? '')" /></div>
        <div class="field"><label for="hrm-last-day">Last day</label><p-datepicker inputId="hrm-last-day" name="day" fluid appendTo="body" dateFormat="D d M yy" [ngModel]="day()" (ngModelChange)="day.set($event)" /></div>
        <ul class="small">@for (line of lines(); track line.text) { <li><i [class]="line.icon" aria-hidden="true"></i>{{ line.text }}</li> }</ul>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="office.leaving.set(null)" /><p-button severity="danger" label="Write it down" [disabled]="!day()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `ul { display: grid; gap: 0.5rem; padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); } li { display: flex; align-items: baseline; gap: 0.625rem; } li i { color: var(--p-text-muted-color); font-size: 0.875rem; }`],
})
export class GoodbyeDialog {
  private readonly files = inject(Files);
  private readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly reasons = REASONS;
  protected readonly own = computed(() => this.staff.person(this.office.leaving()));
  /** The end of next month, as most contracts ask. */
  protected readonly day = linkedSignal<string | null, Date | null>({ source: () => this.office.leaving(), computation: () => toDate(addDays(`${monthOf(today(), 2)}-01`, -1)) });
  protected readonly why = linkedSignal<string | null, string>({ source: () => this.office.leaving(), computation: () => '' });
  protected readonly lines = computed(() => {
    const { id, lead, name } = this.own();
    if (!id) return [];
    const led = this.staff.under(id).map((own) => firstName(own.name));
    const things = this.files.thingsOf(id).filter(({ back }) => !back);
    const left = this.leaves.balance(this.own(), 'holiday').left;
    return [
      { icon: 'pi pi-list-check', text: `${count(this.office.last().length, 'step')} go to whoever has to do them, such as the letter and the talk about why.` },
      ...(led.length ? [{ icon: 'pi pi-sitemap', text: `${listed(led)} get ${this.staff.person(lead).name} as their lead.` }] : []),
      ...(things.length ? [{ icon: 'pi pi-box', text: `${firstName(name)} brings back ${count(things.length, 'thing')}: ${listed(things.map((own) => own.name.toLowerCase()))}.` }] : []),
      ...(left > 0 ? [{ icon: 'pi pi-sun', text: `${count(left, 'day')} of holiday are left, to take or to pay out.` }] : []),
    ];
  });

  protected save(): void {
    if (!this.day()) return;
    const { id } = this.own();
    this.office.leaving.set(null);
    this.staff.leave(id, isoDay(this.day()!), this.why());
  }
}
