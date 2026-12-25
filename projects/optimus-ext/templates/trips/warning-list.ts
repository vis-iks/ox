import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Atlas } from './atlas';
import { Bookings } from './bookings';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Trip } from './model';
import { Plan } from './plan';
import { Trips } from './trips';
import type { Warning, WarningKind } from './warnings';
import { dayName, weekdayName } from './words';

const ICONS: Readonly<Record<WarningKind, string>> = { closed: 'pi pi-ban', early: 'pi pi-lock', shuts: 'pi pi-lock', late: 'pi pi-stopwatch', bed: 'pi pi-moon', long: 'pi pi-clock', hold: 'pi pi-hourglass' };

/** What will not work in the plan, each with what you can do about it. */
@Component({
  selector: 'ox-trips-warnings',
  imports: [Button],
  template: `
    <ul>
      @for (own of rows(); track own.warning.id) {
        <li>
          <i [class]="own.icon" aria-hidden="true"></i>
          <span class="text grow"><button type="button" class="plain link" (click)="show(own.warning)">{{ own.warning.text }}</button><span class="muted small">{{ own.day }}</span></span>
          @if (trips.mayEdit()) {
            <span class="line">
              @if (own.action; as action) { <p-button size="small" severity="secondary" [outlined]="true" [label]="action.label" (onClick)="action.run()" /> }
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Leave it as it is: ' + own.warning.text" title="Leave it as it is" (onClick)="plan.ignore(own.warning)" />
            </span>
          }
        </li>
      }
    </ul>
  `,
  styles: [LOOK, `
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; padding: 0.5rem 0; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li > .pi { color: light-dark(var(--p-orange-600), var(--p-orange-400)); }
    .text { display: grid; flex-basis: 12rem; line-height: 1.4; }
    .line { margin-inline-start: auto; }
  `],
})
export class WarningList {
  private readonly atlas = inject(Atlas);
  private readonly bookings = inject(Bookings);
  private readonly desk = inject(Desk);
  protected readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();

  protected readonly rows = computed(() => this.plan.warnings().map((warning) => ({ warning, icon: ICONS[warning.kind], day: dayName(warning.day), action: this.actionFor(warning) })));

  private actionFor(warning: Warning): { readonly label: string; readonly run: () => void } | null {
    const [trip, stop] = [this.trip(), this.plan.get(warning.stop)];
    if (warning.kind === 'bed') return { label: 'Add a bed', run: () => this.desk.booking.set({ kind: 'hotel', from: warning.day }) };
    if (warning.kind === 'hold') {
      const booking = this.bookings.get(stop?.booking);
      return booking ? { label: 'Confirm', run: () => this.bookings.confirm(booking) } : null;
    }
    if (!stop) return null;
    if (warning.kind === 'closed' && !stop.booking) {
      const better = this.plan.betterDays(trip, stop)[0];
      return better ? { label: `Move to ${weekdayName(better)}`, run: () => this.plan.moveTo(stop.id, better) } : null;
    }
    if (warning.kind === 'late') {
      const { ids } = this.plan.shortest(trip, warning.day);
      const now = this.plan.spotsOf(trip, warning.day).map((own) => own.stop.id);
      if (ids.join() !== now.join() && this.plan.lateness(trip, warning.day, ids) < this.plan.lateness(trip, warning.day, now)) return { label: 'Change the order', run: () => this.plan.sort(trip, warning.day) };
      return { label: 'Stay shorter before', run: () => this.plan.makeRoom(trip, stop) };
    }
    if (warning.kind === 'early' || warning.kind === 'shuts') return { label: 'Change the order', run: () => this.plan.sort(trip, warning.day) };
    return null;
  }

  protected show(warning: Warning): void {
    this.atlas.focus.set(warning.day);
    if (warning.stop) this.atlas.selected.set(warning.stop);
  }
}
