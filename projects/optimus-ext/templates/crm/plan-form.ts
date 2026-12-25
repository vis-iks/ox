import { Component, booleanAttribute, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Book } from './book';
import { Desk } from './desk';
import { Log } from './log';
import { LOOK } from './look';
import { type Activity, type ActivityKind, ME, type Ref } from './model';
import { ACTIVITIES, LENGTHS, RECORDS } from './names';
import { dayFromNow, dayWord, isoDay } from './words';

const KINDS = (['task', 'call', 'email', 'meeting'] as const).map((value) => ({ value, label: ACTIVITIES[value].name }));
const HINTS: Partial<Record<ActivityKind, string>> = { task: 'What has to be done?', call: 'What do you want to know?', email: 'What will you send?', meeting: 'What is it about?' };

/** Plans something to do: what, when and who. With an `activity` it changes that one. */
@Component({
  selector: 'ox-crm-plan',
  imports: [Button, DatePicker, FormsModule, InputText, OxDatetimePicker, Select],
  template: `
    <form class="stack" (ngSubmit)="save()">
      <div class="line">
        <p-select class="kind" name="kind" appendTo="body" ariaLabel="What kind" optionLabel="label" optionValue="value" [options]="$any(kinds)" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
        <input class="grow" pInputText name="title" autocomplete="off" aria-label="What" [placeholder]="hints[kind()]!" [ngModel]="title()" (ngModelChange)="title.set($event)" />
      </div>
      @if (free()) { <div class="field"><label for="crm-about">About</label><p-select inputId="crm-about" name="about" fluid appendTo="body" filterBy="label" optionLabel="label" optionValue="value" placeholder="Nothing in particular" [filter]="true" [showClear]="true" [options]="$any(records())" [ngModel]="record()" (ngModelChange)="record.set($event)" /></div> }
      <div class="line wrap when">
        @if (kind() === 'meeting') {
          <ox-datetime-picker name="moment" ariaLabel="When" [clearable]="false" [minuteStep]="15" [ngModel]="moment()" (ngModelChange)="day.set($event)" />
          <p-select size="small" name="length" appendTo="body" ariaLabel="How long" optionLabel="label" optionValue="value" [options]="$any(lengths)" [ngModel]="length()" (ngModelChange)="length.set($event)" />
          <input class="grow" pInputText pSize="small" name="place" autocomplete="off" aria-label="Where" placeholder="Where" [ngModel]="place()" (ngModelChange)="place.set($event)" />
        } @else {
          @for (days of quick; track days) { <p-button size="small" severity="secondary" [outlined]="day().slice(0, 10) !== soon(days)" [label]="word(soon(days))" [attr.aria-pressed]="day().slice(0, 10) === soon(days)" (onClick)="day.set(soon(days))" /> }
          <p-datepicker class="day" name="day" size="small" appendTo="body" dateFormat="d M yy" ariaLabel="Day" [showIcon]="true" [ngModel]="date()" (ngModelChange)="$event && day.set(iso($event))" />
        }
      </div>
      <footer class="line wrap">
        <p-select size="small" name="owner" appendTo="body" ariaLabel="Who does it" optionLabel="name" optionValue="id" [options]="$any(desk.team)" [ngModel]="owner()" (ngModelChange)="owner.set($event)" />
        <span class="grow"></span>
        @if (closable()) { <p-button size="small" severity="secondary" [text]="true" [label]="leave()" (onClick)="left.emit()" /> }
        <p-button type="submit" size="small" [label]="activity() ? 'Save' : 'Plan it'" [disabled]="!title().trim()" />
      </footer>
    </form>
  `,
  styles: [LOOK, `:host { display: block; } .kind { flex: none; width: 7.5rem; } .day { width: 9.5rem; } .when { gap: 0.5rem; }`],
})
export class PlanForm {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  private readonly log = inject(Log);
  readonly about = input<Ref | null>(null);
  readonly activity = input<Activity | null>(null);
  readonly closable = input(false, { transform: booleanAttribute });
  readonly leave = input('Cancel');
  readonly saved = output<void>();
  readonly left = output<void>();

  protected readonly kinds = KINDS;
  protected readonly hints = HINTS;
  protected readonly lengths = LENGTHS;
  protected readonly quick = [0, 1, 3, 7];
  protected readonly soon = dayFromNow;
  protected readonly word = dayWord;
  protected readonly iso = isoDay;
  protected readonly free = computed(() => !this.about() && !this.activity());
  protected readonly kind = linkedSignal<ActivityKind>(() => this.activity()?.kind ?? 'task');
  protected readonly title = linkedSignal(() => this.activity()?.title ?? '');
  protected readonly day = linkedSignal(() => this.activity()?.due ?? dayFromNow(1));
  protected readonly length = linkedSignal(() => this.activity()?.length ?? 3600);
  protected readonly place = linkedSignal(() => this.activity()?.place ?? '');
  protected readonly owner = linkedSignal(() => this.activity()?.owner ?? ME);
  protected readonly record = linkedSignal<Ref | null>(() => this.about());
  protected readonly date = computed(() => new Date(`${this.day().slice(0, 10)}T00:00`));
  /** A meeting begins at a time; ten in the morning until you say otherwise. */
  protected readonly moment = computed(() => (this.day().length > 10 ? this.day() : `${this.day()}T10:00`));
  protected readonly records = computed(() => [
    ...this.book.openDeals().map(({ id, title }) => ({ value: `deal/${id}`, label: `${RECORDS.deal.name}: ${title}` })),
    ...this.book.people().map(({ id, name }) => ({ value: `person/${id}`, label: name })),
    ...this.book.companies().map(({ id, name }) => ({ value: `company/${id}`, label: name })),
  ]);

  protected save(): void {
    const title = this.title().trim();
    if (!title) return;
    const meeting = this.kind() === 'meeting';
    const patch = { kind: this.kind(), title, due: meeting ? this.moment() : this.day().slice(0, 10), owner: this.owner(), length: meeting ? this.length() : null, place: meeting ? this.place().trim() : '' };
    const before = this.activity();
    if (before) {
      this.log.change(before.id, patch);
      this.desk.undoable(`“${title}” is changed`, () => this.log.change(before.id, before));
    } else {
      const ref = this.record();
      const own = this.log.add({ ...patch, about: ref ? this.book.around(ref) : [] });
      this.title.set('');
      this.desk.undoable(`“${title}” is planned for ${dayWord(patch.due).replace(/^T/, 't')}`, () => this.log.remove([own.id]));
    }
    this.saved.emit();
  }
}
