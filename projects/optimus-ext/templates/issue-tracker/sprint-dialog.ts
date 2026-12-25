import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Sprint } from './model';
import { pointsOf } from './names';
import { Project } from './project';
import { Sprints } from './sprints';
import { addDays, count, daysBetween, isoDay, today } from './words';

/** The name, the goal and the days of a sprint; also the moment it starts. */
@Component({
  selector: 'ox-tracker-sprint-dialog',
  imports: [Button, DatePicker, Dialog, FormsModule, InputText, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="(start() ? 'Start ' : 'Change ') + sprint().name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="true" (visibleChange)="closed.emit()">
      <form id="tracker-sprint" class="stack" (ngSubmit)="save()">
        @if (start()) { <p>{{ words(own().length, 'issue') }}, {{ points() }} points.@if (usual()) { The last sprints finished about {{ usual() }}.}</p> }
        <div class="field"><label for="tracker-sprint-name">Name</label><input pInputText id="tracker-sprint-name" name="name" autocomplete="off" [ngModel]="draft().name" (ngModelChange)="set({ name: $event })" /></div>
        <div class="field"><label for="tracker-sprint-goal">Goal</label><textarea pTextarea id="tracker-sprint-goal" name="goal" rows="2" placeholder="What can people do afterwards?" [ngModel]="draft().goal" (ngModelChange)="set({ goal: $event })"></textarea></div>
        <div class="days">
          <div class="field"><label for="tracker-sprint-from">First day</label><p-datepicker inputId="tracker-sprint-from" name="from" fluid appendTo="body" dateFormat="d M yy" [ngModel]="from()" (ngModelChange)="set({ from: iso($event) })" /></div>
          <div class="field"><label for="tracker-sprint-to">Last day</label><p-datepicker inputId="tracker-sprint-to" name="to" fluid appendTo="body" dateFormat="d M yy" [ngModel]="to()" (ngModelChange)="set({ to: iso($event) })" /></div>
        </div>
        @if (wrong(); as wrong) { <p class="bad small" role="alert">{{ wrong }}</p> }
      </form>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="closed.emit()" />
        <p-button [label]="start() ? 'Start sprint' : 'Save'" [disabled]="!!wrong()" (onClick)="save()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.days { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }`],
})
export class SprintDialog {
  private readonly issues = inject(Issues);
  private readonly sprints = inject(Sprints);
  private readonly project = inject(Project);
  readonly sprint = input.required<Sprint>();
  readonly start = input(false);
  readonly closed = output<void>();
  protected readonly words = count;
  protected readonly iso = (date: Date | null): string | null => (date ? isoDay(date) : null);
  /** Starting it means today; the length stays what it was. */
  protected readonly draft = linkedSignal<Sprint>(() => {
    const sprint = this.sprint();
    if (!this.start()) return sprint;
    const length = sprint.from && sprint.to ? daysBetween(sprint.from, sprint.to) : 13;
    return { ...sprint, from: today(), to: addDays(today(), length) };
  });
  /** Computed, so the field gets another `Date` only when the day is another. */
  private readonly days = computed(() => [this.draft().from, this.draft().to] as const, { equal: (a, b) => String(a) === String(b) });
  protected readonly from = computed(() => dateOf(this.days()[0]));
  protected readonly to = computed(() => dateOf(this.days()[1]));
  protected readonly own = computed(() => this.issues.work().filter(({ sprint }) => sprint === this.sprint().id));
  protected readonly points = computed(() => pointsOf(this.own()));
  protected readonly usual = computed(() => {
    const last = this.sprints.closed().slice(-3).map(({ finished }) => finished ?? 0);
    return last.length ? Math.round(last.reduce((sum, own) => sum + own, 0) / last.length) : 0;
  });
  protected readonly wrong = computed(() => {
    const { name, from, to } = this.draft();
    if (!name.trim()) return 'A sprint needs a name.';
    if (!from || !to) return 'Choose the first and the last day.';
    return to <= from ? 'The last day has to be after the first.' : null;
  });

  protected set(patch: Partial<Sprint>): void {
    this.draft.update((draft) => ({ ...draft, ...patch }));
  }
  protected save(): void {
    if (this.wrong()) return;
    const sprint = { ...this.draft(), name: this.draft().name.trim(), state: this.start() ? ('running' as const) : this.draft().state };
    this.sprints.save(sprint);
    this.closed.emit();
    if (!this.start()) return;
    this.project.show('board');
    this.project.say(`${sprint.name} runs now`);
  }
}

const dateOf = (day: string | null): Date | null => (day ? new Date(`${day}T00:00`) : null);
