import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { TransitModeIcon } from 'optimus-ext/transit-line';
import { Atlas } from './atlas';
import { momentOf } from './day';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Trip } from './model';
import { PictureView, modeOf } from './parts';
import { Plan } from './plan';
import { Trips } from './trips';
import { MEANS_NAMES, addDays, count, distance, lasting, timeOf } from './words';

/** Where you are now, what comes next and when to leave for it. When the day is over it is about tomorrow. */
@Component({
  selector: 'ox-trips-now-card',
  imports: [Button, PictureView, TransitModeIcon],
  template: `
    @let own = view();
    <article class="box">
      <div class="now">
        <ox-trips-picture [of]="own.picture" />
        <div class="on"><p class="small">{{ own.when }}</p><h2>{{ own.title }}</h2>@if (own.about) { <p class="small about">{{ own.about }}</p> }</div>
      </div>
      @if (own.next; as next) {
        <div class="next">
          <div class="grow">
            <p class="muted small">{{ next.label }}</p>
            <p class="strong name">{{ next.title }}</p>
            <p class="line wrap">@if (next.means; as means) { <svg data-p-icon="ox-transit-mode" [mode]="mode(means)" /><span>{{ next.way }}</span> }<span [class.warn]="next.hurry" [class.strong]="next.hurry">{{ next.leave }}</span></p>
          </div>
          <span class="line wrap">
            <p-button size="small" icon="pi pi-map" label="Show the way" (onClick)="show(next.id)" />
            @if (trips.mayEdit() && !next.booked) { <p-button size="small" severity="secondary" [outlined]="true" label="Skip it" (onClick)="skip(next.id)" /> }
          </span>
        </div>
      }
    </article>
  `,
  styles: [LOOK, `
    .now { position: relative; }
    ox-trips-picture { height: 13rem; }
    .on { position: absolute; inset: auto 0 0; padding: 3rem 1.25rem 1rem; background: linear-gradient(transparent, rgb(0 0 0 / 70%)); color: #fff; }
    .on h2 { font-size: 1.5rem; }
    .about { max-width: 40rem; }
    .next { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; padding: 1rem 1.25rem; }
    .grow { flex-basis: 14rem; }
    .name { font-size: 1.125rem; }
  `],
})
export class NowCard {
  private readonly atlas = inject(Atlas);
  private readonly desk = inject(Desk);
  private readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  readonly trip = input.required<Trip>();
  protected readonly mode = modeOf;

  protected readonly view = computed(() => {
    const [trip, today, minute] = [this.trip(), this.desk.today(), this.desk.minute()];
    const day = this.plan.days().find((own) => own.day === today);
    const { current, next, leave, way } = momentOf(day?.slots ?? [], minute);
    if (current || next) {
      const left = (leave ?? 0) - minute;
      return {
        picture: (current ?? next)!.place?.picture ?? trip.picture,
        when: current ? `Now, until ${timeOf(current.end)}` : `Free until ${timeOf(leave ?? next!.start)}`,
        title: current?.title ?? (day?.name || 'Nothing to hurry for'), about: current?.stop.note || current?.place?.about || '',
        next: next && {
          id: next.stop.id, booked: !!next.booking, title: next.title, label: `Next, at ${timeOf(next.start)}`, means: way?.means ?? null, way: way ? `${lasting(way.minutes)} ${MEANS_NAMES[way.means].toLowerCase()}, ${distance(way.metres)}` : '',
          hurry: left < 15, leave: left > 0 ? `Leave at ${timeOf(leave!)}, in ${lasting(left)}` : left > -10 ? 'Leave now' : `You should have left at ${timeOf(leave!)}`,
        },
      };
    }
    const after = this.plan.days().find((own) => own.day === addDays(today, 1));
    const first = after?.slots[0];
    return {
      picture: first?.place?.picture ?? trip.picture, when: after ? 'Today is done. Tomorrow' : 'The last day', title: after ? after.name || count(after.slots.length, 'stop') : 'That was it', about: after ? `${count(after.slots.length, 'stop')}, from ${timeOf(first?.start ?? 540)}` : 'Write down what you want to remember.',
      next: first ? { id: first.stop.id, booked: true, title: first.title, label: `First, at ${timeOf(first.start)}`, means: null, way: '', hurry: false, leave: first.stop.note || first.place?.address || '' } : null,
    };
  });

  protected show(id: string): void {
    this.desk.open(this.trip().id);
    this.atlas.focus.set(this.plan.get(id)?.where ?? null);
    this.atlas.selected.set(id);
  }
  /** Off the day and into the first list, where it can be found again. */
  protected skip(id: string): void {
    const trip = this.trip();
    this.plan.moveTo(id, trip.lists[0]?.id ?? this.trips.addList(trip, 'Maybe'));
  }
}
