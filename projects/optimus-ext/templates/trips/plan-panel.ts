import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, untracked } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Atlas } from './atlas';
import { DaySection } from './day-section';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Trip } from './model';
import { Faces, PictureView } from './parts';
import { Plan } from './plan';
import { Trips } from './trips';
import { WarningList } from './warning-list';
import { away, count, isDay, span } from './words';

/** The plan beside the map: what the trip is, what will not work, the lists without a day, and every day. */
@Component({
  selector: 'ox-trips-plan-panel',
  imports: [Button, CdkDropListGroup, CdkScrollable, DaySection, Faces, PictureView, WarningList],
  template: `
    <div class="scroll" cdkScrollable>
      <div class="head">
        <ox-trips-picture [of]="trip().picture" />
        <div class="on">
          <h2>{{ trip().name }}</h2>
          <p class="line wrap">{{ when() }}<ox-trips-faces [ids]="trips.travellers(trip())" /></p>
        </div>
        @if (trips.owns()) { <p-button class="change" size="small" severity="secondary" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change the name, days and picture" title="Change the name, days and picture" (onClick)="desk.trip.set({ id: trip().id })" /> }
      </div>
      @if (trip().note) { <p class="muted note">{{ trip().note }}</p> }
      @if (plan.warnings().length) {
        <section class="warnings">
          <button type="button" class="plain line" [attr.aria-expanded]="warned()" (click)="warned.set(!warned())"><i class="pi pi-exclamation-triangle warn" aria-hidden="true"></i><strong class="grow">{{ things() }}</strong><i class="pi" [class.pi-chevron-down]="warned()" [class.pi-chevron-right]="!warned()" aria-hidden="true"></i></button>
          @if (warned()) { <ox-trips-warnings [trip]="trip()" /> }
        </section>
      }
      <div class="sections" cdkDropListGroup>
        @for (list of trip().lists; track list.id) { <ox-trips-day [trip]="trip()" [where]="list.id" /> }
        @for (day of trips.days(); track day) { <ox-trips-day [trip]="trip()" [where]="day" /> }
      </div>
      @if (trips.mayEdit()) {
        <div class="line wrap foot">
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-list" label="New list" (onClick)="atlas.renaming.set('')" />
          <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-compass" label="Ideas from guides" (onClick)="desk.place.set({ page: 'guides' })" />
          @if (!trip().from) { <p-button size="small" icon="pi pi-calendar" label="Pick the days" (onClick)="desk.trip.set({ id: trip().id })" /> }
        </div>
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: block; height: 100%; min-height: 0; }
    .scroll { box-sizing: border-box; height: 100%; padding: 1rem 1rem 4rem; overflow: auto; overscroll-behavior: contain; }
    .head { position: relative; border-radius: var(--p-content-border-radius); overflow: clip; }
    .head ox-trips-picture { height: 8.5rem; }
    .on { position: absolute; inset: auto 0 0; padding: 2.5rem 1rem 0.75rem; background: linear-gradient(transparent, rgb(0 0 0 / 65%)); color: #fff; }
    .on p { gap: 0.25rem 0.75rem; font-size: 0.875rem; }
    .change { position: absolute; inset: 0.5rem 0.5rem auto auto; }
    .note { margin-top: 0.75rem; }
    .warnings { margin-top: 1rem; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .warnings > .plain { width: 100%; gap: 0.75rem; }
    .warnings .pi-chevron-down, .warnings .pi-chevron-right { color: var(--p-text-muted-color); font-size: 0.75rem; }
    ox-trips-warnings { display: block; margin-top: 0.375rem; }
    .sections { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; margin-top: 0.75rem; }
    ox-trips-day + ox-trips-day { padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    .foot { margin-top: 1.5rem; }
  `],
})
export class PlanPanel {
  protected readonly atlas = inject(Atlas);
  protected readonly desk = inject(Desk);
  protected readonly plan = inject(Plan);
  protected readonly trips = inject(Trips);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly trip = input.required<Trip>();
  protected readonly warned = signal(false);
  protected readonly things = computed(() => `${count(this.plan.warnings().length, 'thing')} to look at`);
  protected readonly when = computed(() => {
    const [trip, phase] = [this.trip(), this.trips.phase(this.trip())];
    if (!trip.from || !trip.to) return this.plan.of(trip.id).length ? `An idea with ${count(this.plan.of(trip.id).length, 'place')}` : 'An idea, still empty';
    const days = span(trip.from, trip.to);
    return phase === 'coming' ? `${days} · ${away(trip.from, this.desk.today())}` : phase === 'now' ? `${days} · day ${this.trips.days().indexOf(this.desk.today()) + 1} of ${this.trips.days().length}` : `${days} · ${away(trip.to, this.desk.today())}`;
  });

  constructor() {
    // The day in focus comes to the top, and so does today when the trip is under way.
    let before: string | null = null;
    afterRenderEffect(() => {
      const [trip, focus] = [this.trip().id, this.atlas.focus()];
      const now = `${trip} ${focus}`;
      if (now === before) return;
      const first = before === null;
      before = now;
      const where = focus ?? (first && untracked(() => this.trips.phase(this.trip())) === 'now' ? untracked(() => this.desk.today()) : null);
      if (!where) return;
      if (isDay(where)) untracked(() => this.atlas.fold(where, false));
      const section = this.host.querySelector<HTMLElement>(`[data-where="${CSS.escape(where)}"]`);
      if (section) this.scrollTo(section, 0, first);
    });
    // What is chosen on the map comes into sight in the plan.
    afterRenderEffect(() => {
      const id = this.atlas.selected();
      if (!id) return;
      const row = this.host.querySelector<HTMLElement>(`[data-itinerary-marker="${CSS.escape(id)}"]`)?.closest<HTMLElement>('li');
      const [box, frame] = [row?.getBoundingClientRect(), this.host.getBoundingClientRect()];
      if (row && box && (box.top < frame.top || box.bottom > frame.bottom)) this.scrollTo(row, frame.height / 3);
    });
  }
  /** Scrolls the panel alone: the browser's own `scrollIntoView` moves the page around it as well. */
  private scrollTo(row: HTMLElement, above: number, jump = false): void {
    const panel = this.host.querySelector<HTMLElement>('.scroll')!;
    const top = panel.scrollTop + row.getBoundingClientRect().top - panel.getBoundingClientRect().top - above;
    panel.scrollTo({ top, behavior: jump || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
