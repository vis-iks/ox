import { Component, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxBulletMeter } from 'optimus-ext/bullet-meter';
import { Card } from './card';
import { Files } from './files';
import { LOOK } from './look';
import type { Course, Person } from './model';
import { Office } from './office';
import { StateTag } from './parts';
import { Staff } from './staff';
import { dayFromNow, isoDay, longDay, money, toDate, today } from './words';

const STATES = { asked: { name: 'Not decided yet', severity: 'warn' }, yes: { name: 'Planned', severity: 'info' }, done: { name: 'Done', severity: 'success' } } as const;

/** Courses somebody did, will do and asks for, against the money for learning of this year. */
@Component({
  selector: 'ox-hrm-courses',
  imports: [Button, Card, DatePicker, Dialog, FormsModule, InputNumber, InputText, OxBulletMeter, StateTag],
  template: `
    <ox-hrm-card title="Courses">
      <p-button acts size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="self() ? 'Ask for a course' : 'Plan a course'" (onClick)="begin('')" />
      <div class="line small"><span class="grow muted">For learning this year</span><span class="number">{{ euros(spent()) }} of {{ euros(files.learning()) }}</span></div>
      <ox-bullet-meter label="For learning this year" severity="primary" [value]="spent()" [max]="files.learning()" [valueText]="euros(spent()) + ' of ' + euros(files.learning())" />
      <ul>
        @for (own of all(); track own.id) {
          <li>
            <div class="grow"><p class="strong">{{ own.name }}</p><p class="small muted">{{ own.by }}, {{ day(own.day) }}, {{ euros(own.euros) }}</p></div>
            @if (own.state === 'asked' && decides()) { <p-button size="small" severity="secondary" [text]="true" label="Refuse" [ariaLabel]="'Refuse ' + own.name" (onClick)="files.decideCourse(own.id, false)" /><p-button size="small" [outlined]="true" label="Agree" [ariaLabel]="'Agree to ' + own.name" (onClick)="files.decideCourse(own.id, true)" /> }
            @else { @if (own.state === 'yes' && own.day <= now) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-check" label="Done" [ariaLabel]="own.name + ' is done'" (onClick)="files.finishCourse(own.id)" /> }<ox-hrm-state [state]="states[own.state]" /> }
          </li>
        } @empty { <li class="small muted">No courses yet.</li> }
      </ul>
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" [header]="self() ? 'Ask for a course' : 'Plan a course for ' + person().name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="wanted() !== null" (visibleChange)="wanted.set(null)" (onShow)="fill()">
      <form class="fields" (ngSubmit)="save()">
        <div class="field wide"><label for="hrm-course">Course</label><input pInputText id="hrm-course" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
        <div class="field wide"><label for="hrm-course-by">Who gives it</label><input pInputText id="hrm-course-by" name="by" autocomplete="off" [ngModel]="by()" (ngModelChange)="by.set($event)" /></div>
        <div class="field"><label for="hrm-course-day">First day</label><p-datepicker inputId="hrm-course-day" name="day" fluid appendTo="body" dateFormat="d M yy" [ngModel]="when()" (ngModelChange)="when.set($event)" /></div>
        <div class="field"><label for="hrm-course-euros">Price</label><p-inputnumber inputId="hrm-course-euros" name="euros" fluid mode="currency" currency="EUR" locale="en" [maxFractionDigits]="0" [min]="0" [ngModel]="price()" (ngModelChange)="price.set($event ?? 0)" /></div>
        @if (over() > 0) { <p class="small wide warn"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ euros(over()) }} more than there is for this year.</p> }
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="wanted.set(null)" /><p-button [label]="self() ? 'Ask' : 'Plan'" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: block; }
    ox-bullet-meter { display: block; margin: 0.375rem 0 0.875rem; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.5rem; padding: 0.625rem 0; border-top: 1px solid var(--p-content-border-color); }
    li:last-child { padding-bottom: 0; }
    li .grow { flex-basis: 12rem; }
    .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .wide { grid-column: 1 / -1; }
    .warn { display: flex; align-items: center; gap: 0.5rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
  `],
})
export class CoursesCard {
  protected readonly files = inject(Files);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  /** Opens the form: with a skill to learn, or `''`. */
  readonly wanted = model<string | null>(null);
  protected readonly states = STATES;
  protected readonly now = today();
  protected readonly euros = money;
  protected readonly day = longDay;
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly decides = computed(() => !this.self() && this.staff.may('work', this.person().id));
  protected readonly all = computed(() => this.files.coursesOf(this.person().id));
  protected readonly spent = computed(() => this.files.spent(this.person().id));
  protected readonly name = signal('');
  protected readonly by = signal('');
  protected readonly when = signal<Date | null>(null);
  protected readonly price = signal(0);
  protected readonly over = computed(() => this.spent() + this.price() - this.files.learning());
  protected readonly ready = computed(() => !!(this.name().trim() && this.by().trim() && this.when()));

  protected begin(skill: string): void {
    this.wanted.set(skill);
  }
  protected fill(): void {
    this.name.set(this.wanted() ?? '');
    this.by.set('');
    this.when.set(toDate(dayFromNow(30)));
    this.price.set(0);
  }
  protected save(): void {
    if (!this.ready()) return;
    const course: Pick<Course, 'name' | 'by' | 'day' | 'euros'> = { name: this.name().trim(), by: this.by().trim(), day: isoDay(this.when()!), euros: this.price() };
    this.wanted.set(null);
    this.files.askCourse(this.person().id, course);
  }
}
