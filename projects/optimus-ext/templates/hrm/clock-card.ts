import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Hours } from './hours';
import { LOOK } from './look';
import { PlaceLink } from './parts';
import { Staff } from './staff';
import { hours, mondayOf, signed, sum, today } from './words';

/** The clock: begin, take a break, stop, and how this week goes. */
@Component({
  selector: 'ox-hrm-clock',
  imports: [Button, PlaceLink],
  template: `
    <header><h2 class="sub grow">Your hours</h2><a class="link muted small" [oxPlace]="{ page: 'hours' }">This week</a></header>
    <div class="body">
      <p class="time number" role="timer">{{ text(day().worked) }}</p>
      <p class="muted small">{{ state() }}</p>
      <div class="line">
        @if (clock.going()) {
          <p-button size="small" severity="secondary" [outlined]="true" [icon]="clock.resting() ? 'pi pi-play' : 'pi pi-pause'" [label]="clock.resting() ? 'Go on' : 'Break'" (onClick)="clock.rest()" />
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-stop" label="Stop" (onClick)="clock.stop()" />
        } @else { <p-button size="small" icon="pi pi-play" label="Begin" (onClick)="clock.start()" /> }
      </div>
      <dl class="small"><dt>This week</dt><dd class="number">{{ text(week().worked + week().off) }} of {{ text(week().due) }}</dd><dt>Saved up</dt><dd class="number" [class.bad]="saved() < 0">{{ plus(saved()) }}</dd></dl>
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .body { display: grid; justify-items: start; gap: 0.5rem; padding: 1rem; }
    .time { font-size: 2rem; font-weight: 600; line-height: 1.1; }
    dl { display: grid; grid-template-columns: auto auto; justify-content: space-between; gap: 0.375rem 1rem; width: 100%; box-sizing: border-box; margin-top: 0.5rem; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    dt { color: var(--p-text-muted-color); }
    dd { text-align: end; }
  `],
  host: { class: 'box' },
})
export class ClockCard {
  protected readonly clock = inject(Hours);
  private readonly staff = inject(Staff);
  protected readonly text = hours;
  protected readonly plus = signed;
  private readonly days = computed(() => this.clock.week(this.staff.me(), mondayOf(today())));
  protected readonly day = computed(() => this.days().find(({ day }) => day === today())!);
  protected readonly week = computed(() => this.clock.sum(this.days()));
  protected readonly saved = computed(() => this.clock.balance(this.staff.me()));
  protected readonly state = computed(() => {
    const [going, resting] = [this.clock.going(), this.clock.resting()];
    if (resting) return `Break since ${resting}`;
    if (going) return `At work since ${going.from}`;
    const { why, due, shifts } = this.day();
    if (sum(shifts.map(() => 1))) return 'Done for now';
    return why ? `${why}: nothing to do today` : due ? `${hours(due)} to go today` : 'Today is not one of your days';
  });
}
