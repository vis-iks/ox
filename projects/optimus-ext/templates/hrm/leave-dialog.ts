import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Half, LeaveKindId } from './model';
import { Office } from './office';
import { PersonSelect } from './person-select';
import { Staff } from './staff';
import { count, firstName, isoDay, listed, shortDay, span, toDate } from './words';

/** Asks for leave, or puts it in for somebody. It says at once what it costs and who is away as well. */
@Component({
  selector: 'ox-hrm-leave-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, PersonSelect, SelectButton, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!office.asking()" (visibleChange)="office.asking.set(null)">
      <form class="stack" (ngSubmit)="save()">
        @if (others().length) { <div class="field"><label for="hrm-leave-who">For whom</label><ox-hrm-person-select inputId="hrm-leave-who" [people]="others()" [(person)]="person" /></div> }
        <div class="kinds" role="radiogroup" aria-label="Kind of leave">
          @for (own of office.kinds(); track own.id) { <button type="button" role="radio" [attr.aria-checked]="kind() === own.id" [attr.tabindex]="kind() === own.id ? 0 : -1" (click)="kind.set(own.id)" (keydown)="move($event)"><i [class]="own.icon" [style.color]="'var(--p-' + own.hue + '-500)'" aria-hidden="true"></i><span>{{ own.name }}</span></button> }
        </div>
        <div class="two">
          <div class="field"><label for="hrm-leave-from">First day</label><p-datepicker inputId="hrm-leave-from" name="from" fluid appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [ngModel]="from()" (ngModelChange)="begin($event)" /></div>
          <div class="field"><label for="hrm-leave-to">Last day</label><p-datepicker inputId="hrm-leave-to" name="to" fluid appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [minDate]="from()" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
        </div>
        @if (one()) { <p-selectbutton size="small" ariaLabel="How much of the day" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(halves)" [ngModel]="half() ?? 'day'" [ngModelOptions]="{ standalone: true }" (ngModelChange)="half.set($event === 'day' ? null : $event)" /> }
        <div class="field"><label for="hrm-leave-note">Note</label><textarea pTextarea id="hrm-leave-note" name="note" rows="2" [placeholder]="kind() === 'sick' ? 'You do not have to say what it is' : ''" [ngModel]="note()" (ngModelChange)="note.set($event)"></textarea></div>
        @if (sum(); as own) {
          <div class="sum" aria-live="polite">
            <p class="line"><span class="strong grow">{{ own.cost }}</span>@if (own.left !== null) { <span class="number" [class.bad]="own.left < 0">{{ own.left < 0 ? own.short + ' too many' : own.short + ' left after this' }}</span> }</p>
            @if (own.holidays) { <p class="small muted">{{ own.holidays }}</p> }
            @if (own.overlap) { <p class="small bad"><i class="pi pi-times-circle" aria-hidden="true"></i>{{ own.overlap }}</p> }
            @if (own.away) { <p class="small muted"><i class="pi pi-users" aria-hidden="true"></i>{{ own.away }}</p> }
            @if (own.tight) { <p class="small warn"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ own.tight }}</p> }
          </div>
        }
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><span class="small muted grow">{{ sure() ? '' : lead() + ' has to agree' }}</span><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="office.asking.set(null)" /><p-button [label]="sure() ? 'Put it in' : 'Ask'" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .kinds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
    .kinds button { display: flex; align-items: center; gap: 0.5rem; min-width: 0; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; line-height: 1.3; text-align: start; cursor: pointer; }
    .kinds button:hover { background: var(--p-content-hover-background); }
    .kinds [aria-checked='true'] { border-color: var(--p-primary-color); background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .sum { display: grid; gap: 0.375rem; padding: 0.75rem 1rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); }
    .sum p { display: flex; align-items: baseline; gap: 0.5rem; }
    .warn { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    @media (max-width: 40rem) { .two, .kinds { grid-template-columns: minmax(0, 1fr); } .kinds button { padding: 0.375rem 0.625rem; } }
  `],
})
export class LeaveDialog {
  private readonly leaves = inject(Leaves);
  protected readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly halves = [{ id: 'day', name: 'Whole day' }, { id: 'morning', name: 'Morning' }, { id: 'afternoon', name: 'Afternoon' }] as const;

  protected readonly person = linkedSignal<string | null>(() => this.office.asking()?.person ?? null);
  protected readonly kind = linkedSignal<LeaveKindId>(() => this.office.asking()?.kind ?? 'holiday');
  protected readonly from = linkedSignal<Date | null>(() => (this.office.asking()?.from ? toDate(this.office.asking()!.from!) : null));
  protected readonly to = linkedSignal<Date | null>(() => (this.office.asking()?.to ? toDate(this.office.asking()!.to!) : null));
  protected readonly half = linkedSignal<Half>(() => this.office.asking()?.half ?? null);
  protected readonly note = linkedSignal(() => this.office.asking()?.note ?? '');
  /** Who else this viewer can put leave in for. */
  protected readonly others = computed(() => (this.office.access() === 'member' || this.office.asking()?.id ? [] : this.staff.here().filter(({ id }) => this.staff.may('work', id))));
  protected readonly title = computed(() => {
    const asking = this.office.asking();
    const self = this.person() === this.office.viewer();
    return asking?.id ? 'Change the leave' : self ? (this.kind() === 'sick' ? 'Report sick' : 'Ask for leave') : `Leave for ${this.staff.person(this.person()).name}`;
  });
  protected readonly one = computed(() => !!this.from() && !!this.to() && isoDay(this.from()!) === isoDay(this.to()!));
  protected readonly sure = computed(() => !this.person() || this.leaves.sureAt(this.person()!, this.kind()));
  protected readonly lead = computed(() => firstName(this.staff.person(this.staff.person(this.person()).lead).name));
  private readonly draft = computed(() => (this.person() && this.from() && this.to() && this.from()! <= this.to()! ? { person: this.person()!, kind: this.kind(), from: isoDay(this.from()!), to: isoDay(this.to()!), half: this.one() ? this.half() : null } : null));

  protected readonly sum = computed(() => {
    const draft = this.draft();
    if (!draft) return null;
    const { person, from, to } = draft;
    const id = this.office.asking()?.id;
    const days = this.leaves.days(draft);
    const balance = this.leaves.balance(this.staff.person(person), draft.kind, Number(from.slice(0, 4)));
    const before = id && this.leaves.get(id)?.kind === draft.kind ? this.leaves.days(this.leaves.get(id)!) : 0;
    const left = balance.given ? balance.left - days + before : null;
    const free = [...this.office.free()].filter(([day]) => day >= from && day <= to && this.staff.person(person).days.includes(new Date(`${day}T00:00Z`).getUTCDay() || 7)).map(([, name]) => name);
    const other = this.leaves.overlap(draft, id);
    const team = this.staff.person(person).team;
    const away = [...new Set(this.leaves.standing().filter((own) => own.person !== person && own.state === 'yes' && own.from <= to && own.to >= from && this.staff.person(own.person).team === team).map((own) => firstName(this.staff.person(own.person).name)))];
    const [tight] = this.leaves.tight(draft, id);
    return {
      cost: days ? count(days, 'day') : 'No working day in it',
      left,
      short: count(Math.abs(left ?? 0), 'day'),
      holidays: free.length ? `${listed(free)} ${free.length === 1 ? 'does' : 'do'} not count` : '',
      overlap: other ? `There is leave already on ${span(other.from, other.to)}` : '',
      away: away.length ? `${listed(away)} ${away.length === 1 ? 'is' : 'are'} away then as well` : '',
      tight: tight ? `Only ${tight.there} of ${tight.of} of the team left on ${shortDay(tight.day)}` : '',
    };
  });
  protected readonly ready = computed(() => !!this.draft() && !this.sum()!.overlap && this.leaves.days(this.draft()!) > 0);

  protected begin(day: Date | null): void {
    this.from.set(day);
    if (day && (!this.to() || this.to()! < day)) this.to.set(day);
  }
  protected move(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const all = this.office.kinds();
    const next = (all.findIndex(({ id }) => id === this.kind()) + step + all.length) % all.length;
    this.kind.set(all[next].id);
    ((event.target as HTMLElement).parentElement!.children[next] as HTMLElement).focus();
  }
  protected save(): void {
    if (!this.ready()) return;
    const asking = this.office.asking();
    this.leaves.ask({ ...this.draft()!, id: asking?.id, note: this.note() });
    this.office.asking.set(null);
  }
}
