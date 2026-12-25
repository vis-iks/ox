import { Component, ElementRef, afterRenderEffect, computed, inject, input, output, signal } from '@angular/core';
import { Leaves } from './leaves';
import { LOOK } from './look';
import type { Leave, Person } from './model';
import { Office } from './office';
import { PersonLink } from './parts';
import { Staff } from './staff';
import { daysOf, longDay, monthOf, span, today, weekday, weekdayName } from './words';

interface Bar {
  readonly leave: Leave;
  readonly from: number;
  readonly to: number;
  readonly name: string;
  readonly icon: string;
  readonly hue: string;
  /** Begins before this month, or goes on after it. */
  readonly open: string;
}

/** A month: a row for everybody, a bar for each leave. Drag over the days in a row to ask for them. */
@Component({
  selector: 'ox-hrm-leave-calendar',
  imports: [PersonLink],
  template: `
    <div class="grid" role="table" [attr.aria-label]="'Leave in ' + month()" [style.--days]="days().length" (pointermove)="over($event)" (pointerup)="drop()" (pointercancel)="drag.set(null)" (keydown.escape)="drag.set(null)">
      <div class="row head" role="row">
        <span class="name small muted" role="columnheader">Name</span>
        @for (day of days(); track day.day; let at = $index) { <span class="day" role="columnheader" [class.off]="day.off" [class.now]="day.day === now" [style.grid-column]="at + 2" [attr.aria-label]="day.full" [title]="day.why ?? day.full"><span>{{ day.word }}</span><span class="number">{{ at + 1 }}</span></span> }
      </div>
      @for (group of groups(); track group.id) {
        <div class="row team" role="row">
          <span class="name strong small" role="rowheader">{{ group.name }}</span>
          @for (day of group.days; track $index; let at = $index) { @if (day.short) { <span class="tight" role="cell" [style.grid-column]="at + 2" [title]="day.short"><span aria-hidden="true">{{ day.there }}</span><span class="hidden">{{ day.short }}</span></span> } }
        </div>
        @for (row of group.rows; track row.person.id) {
          <div class="row person" role="row" [class.may]="row.may" (pointerdown)="row.may && begin($event, row.person)">
            <span class="name" role="rowheader"><ox-hrm-person small [id]="row.person.id" /></span>
            @for (day of days(); track day.day; let at = $index) { <span class="cell" aria-hidden="true" [class.off]="day.off || !row.person.days.includes(day.at)" [class.now]="day.day === now" [style.grid-column]="at + 2" [attr.data-day]="day.day"></span> }
            @if (drag(); as own) { @if (own.person === row.person.id) { <span class="drag" aria-hidden="true" [style.grid-column]="column(own.a, own.b)"></span> } }
            @for (bar of row.bars; track bar.leave.id) {
              <button type="button" role="cell" class="bar" [class]="bar.open" [class.asked]="bar.leave.state === 'asked'" [style.--hue]="'var(--p-' + bar.hue + '-500)'" [style.grid-column]="bar.from + ' / ' + bar.to" [attr.aria-label]="row.person.name + ', ' + bar.name + ', ' + words(bar.leave) + (bar.leave.state === 'asked' ? ', not decided yet' : '')" [title]="bar.name + ', ' + words(bar.leave)" (pointerdown)="$event.stopPropagation()" (click)="picked.emit(bar.leave)"><i [class]="bar.icon" aria-hidden="true"></i><span>{{ bar.name }}</span></button>
            }
          </div>
        }
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; min-height: 0; overflow: auto; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .grid { min-width: calc(11rem + var(--days) * 1.875rem); }
    .row { display: grid; grid-template-columns: 11rem repeat(var(--days), minmax(1.875rem, 1fr)); grid-template-rows: 2.5rem; align-items: stretch; }
    .row > * { grid-row: 1; }
    .row + .row { border-top: 1px solid var(--p-content-border-color); }
    .name { position: sticky; left: 0; z-index: 2; display: flex; grid-column: 1; align-items: center; min-width: 0; padding-inline: 0.75rem; border-inline-end: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
    .head { position: sticky; top: 0; z-index: 3; background: var(--p-content-background); box-shadow: 0 1px 0 var(--p-content-border-color); }
    .day { display: grid; place-content: center; justify-items: center; color: var(--p-text-muted-color); font-size: 0.75rem; line-height: 1.3; }
    .day .number { color: var(--p-text-color); font-size: 0.8125rem; font-weight: 500; }
    .day.now .number { display: grid; min-width: 1.25rem; height: 1.25rem; place-content: center; border-radius: 1rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color); }
    .team { grid-template-rows: 1.875rem; background: color-mix(in srgb, var(--p-content-hover-background) 70%, var(--p-content-background)); }
    .team .name { background: inherit; border: 0; }
    .tight { display: grid; align-self: center; justify-self: center; width: 1.25rem; height: 1.25rem; place-content: center; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-red-500) 18%, transparent); color: light-dark(var(--p-red-700), var(--p-red-300)); font-size: 0.75rem; font-weight: 600; }
    .cell { border-inline-start: 1px solid color-mix(in srgb, var(--p-content-border-color) 60%, transparent); }
    .off { background: color-mix(in srgb, var(--p-content-hover-background) 80%, transparent); }
    .cell.now { background: color-mix(in srgb, var(--p-primary-color) 9%, transparent); }
    .may { cursor: cell; touch-action: pan-x pan-y; }
    .may:hover .cell:hover { background: var(--p-highlight-background); }
    .bar { z-index: 1; display: flex; align-self: center; align-items: center; gap: 0.375rem; min-width: 0; height: 1.75rem; margin-inline: 2px; padding: 0 0.4375rem; border: 1px solid color-mix(in srgb, var(--hue) 45%, transparent); border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--hue) 18%, var(--p-content-background)); color: var(--p-text-color); font: inherit; font-size: 0.8125rem; text-align: start; overflow: hidden; cursor: pointer; }
    .bar:hover { background: color-mix(in srgb, var(--hue) 30%, var(--p-content-background)); }
    .bar span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bar i { flex: none; color: var(--hue); font-size: 0.8125rem; }
    .asked { border-style: dashed; background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--hue) 14%, var(--p-content-background)) 0 6px, var(--p-content-background) 6px 12px); }
    .before { margin-inline-start: 0; border-start-start-radius: 0; border-end-start-radius: 0; border-inline-start-width: 0; }
    .after { margin-inline-end: 0; border-start-end-radius: 0; border-end-end-radius: 0; border-inline-end-width: 0; }
    .drag { z-index: 1; align-self: center; height: 1.75rem; margin-inline: 2px; border-radius: var(--p-content-border-radius); background: var(--p-primary-color); opacity: 0.35; pointer-events: none; }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 40rem) { .row { grid-template-columns: 8.5rem repeat(var(--days), 1.875rem); } .name { padding-inline: 0.5rem; } }
  `],
})
export class LeaveCalendar {
  private readonly leaves = inject(Leaves);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  /** `YYYY-MM`. */
  readonly month = input.required<string>();
  readonly people = input.required<readonly Person[]>();
  readonly picked = output<Leave>();
  protected readonly now = today();
  protected readonly words = (leave: Leave): string => span(leave.from, leave.to) + (leave.half ? `, only the ${leave.half}` : '');
  protected readonly drag = signal<{ readonly person: string; readonly a: string; readonly b: string } | null>(null);

  protected readonly days = computed(() => daysOf(this.month()).map((day) => {
    const why = this.office.free().get(day);
    return { day, at: weekday(day), word: weekdayName(day).slice(0, 2), off: weekday(day) > 5 || !!why, why, full: longDay(day) };
  }));
  protected readonly groups = computed(() => this.office.teams().map((team) => {
    const people = this.people().filter((own) => own.team === team.id);
    return { ...team, rows: people.map((person) => ({ person, may: this.staff.may('work', person.id), bars: this.bars(person) })), days: this.days().map(({ day, off }) => this.there(team.id, team.least, day, off)) };
  }).filter(({ rows }) => rows.length));

  constructor() {
    // This month opens at today when it does not fit; another one at its beginning.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const now = this.month() === monthOf(this.now) ? host.querySelector<HTMLElement>('.head .now') : null;
      host.scrollLeft = now ? now.offsetLeft - host.clientWidth / 2 : 0;
    });
  }

  private bars(person: Person): readonly Bar[] {
    const days = this.days();
    const [first, last] = [days[0].day, days.at(-1)!.day];
    return this.leaves.standing().filter((own) => own.person === person.id && own.from <= last && own.to >= first).map((leave) => {
      const { name, icon, hue } = this.leaves.kindFor(leave);
      const at = (day: string): number => Number(day.slice(8, 10)) + 1;
      return { leave, name, icon, hue, from: leave.from < first ? 2 : at(leave.from), to: (leave.to > last ? days.length + 1 : at(leave.to)) + 1, open: `${leave.from < first ? 'before' : ''} ${leave.to > last ? 'after' : ''}` };
    });
  }
  /** How many of a whole team are there; the rows can be fewer when there is a filter. */
  private there(team: string, least: number, day: string, off: boolean): { readonly there: number; readonly short: string | null } {
    if (off || day < this.now) return { there: 0, short: null };
    const due = this.staff.at(day).filter((own) => own.team === team && own.days.includes(weekday(day)));
    const away = new Set(this.leaves.away(day, true).map(({ person }) => person));
    const there = due.filter(({ id }) => !away.has(id)).length;
    return { there, short: due.length && there < least ? `${longDay(day)}: ${there} of ${due.length} there, ${least} are needed` : null };
  }

  protected begin(event: PointerEvent, person: Person): void {
    const day = this.dayAt(event);
    if (event.button || !day) return;
    event.preventDefault();
    this.drag.set({ person: person.id, a: day, b: day });
  }
  protected over(event: PointerEvent): void {
    const own = this.drag();
    const day = own && this.dayAt(event);
    if (own && day && day !== own.b) this.drag.set({ ...own, b: day });
  }
  protected drop(): void {
    const own = this.drag();
    this.drag.set(null);
    if (own) this.office.asking.set({ person: own.person, from: own.a < own.b ? own.a : own.b, to: own.a < own.b ? own.b : own.a });
  }
  /** The day under the pointer, also when the pointer is on another row. */
  private dayAt(event: PointerEvent): string | null {
    return document.elementsFromPoint(event.clientX, event.clientY).map((own) => (own as HTMLElement).dataset?.['day']).find(Boolean) ?? null;
  }
  protected column(a: string, b: string): string {
    const [from, to] = [Number(a.slice(8, 10)), Number(b.slice(8, 10))].sort((x, y) => x - y);
    return `${from + 1} / ${to + 2}`;
  }
}
