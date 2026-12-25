import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import type { Slot } from './day';
import { placeKind } from './kinds';
import { LOOK } from './look';
import { PictureView } from './parts';
import { Talk } from './talk';
import { firstName, lasting } from './words';
import { Desk } from './desk';

/** A stop in the plan: what it is, how long, what you noted, who wants it, and a small picture. */
@Component({
  selector: 'ox-trips-stop-row',
  imports: [ExclamationTriangleIcon, PictureView],
  template: `
    @let own = slot();
    <div class="text" (click)="onOpen.emit()">
      <span class="title">{{ own.title }}</span>
      <span class="muted small detail">{{ detail() }}</span>
      @if (problem()) { <span class="warn small line"><svg data-p-icon="exclamation-triangle" aria-hidden="true" />{{ problem() }}</span> }
      @if (own.stop.note) { <span class="small note">{{ own.stop.note }}</span> }
      @if (own.stop.votes.length || remarks()) {
        <span class="line small muted">
          @if (own.stop.votes.length) { <span class="line votes" [attr.title]="'Wanted by ' + voters()"><i class="pi pi-heart-fill" aria-hidden="true"></i>{{ own.stop.votes.length }}<span class="hidden">want this</span></span> }
          @if (remarks()) { <span class="line votes"><i class="pi pi-comment" aria-hidden="true"></i>{{ remarks() }}<span class="hidden">remarks</span></span> }
        </span>
      }
    </div>
    @if (own.place; as place) { <ox-trips-picture [of]="place.picture" (click)="onOpen.emit()" /> }
  `,
  styles: [LOOK, `
    :host { display: flex; gap: 0.75rem; }
    .text { display: grid; flex: 1; align-content: start; gap: 0.125rem; min-width: 0; cursor: pointer; }
    .title { padding-top: 0.125rem; font-weight: 500; line-height: 1.5; overflow-wrap: anywhere; }
    .detail { line-height: 1.4; }
    .note { overflow-wrap: anywhere; line-height: 1.4; }
    .warn svg { flex: none; width: 0.875rem; height: 0.875rem; }
    .votes { gap: 0.25rem; }
    .votes .pi { font-size: 0.75rem; }
    .pi-heart-fill { color: var(--p-pink-500); }
    ox-trips-picture { flex: none; width: 4.5rem; height: 3rem; border-radius: var(--p-content-border-radius); cursor: pointer; }
  `],
})
export class StopRow {
  private readonly desk = inject(Desk);
  private readonly talk = inject(Talk);
  readonly slot = input.required<Slot>();
  readonly problem = input<string | null>(null);
  readonly active = input(false, { transform: booleanAttribute });
  /** In a list, where there is no time yet. */
  readonly dayless = input(false, { transform: booleanAttribute });
  readonly onOpen = output<void>();
  protected readonly remarks = computed(() => this.talk.of(this.slot().stop.id).length);
  protected readonly voters = computed(() => this.slot().stop.votes.map((id) => firstName(this.desk.person(id).name)).join(', '));
  protected readonly detail = computed(() => {
    const { booking, place, stop, minutes } = this.slot();
    if (booking?.kind === 'plane') return [stop.part === 'to' ? 'You land here' : booking.by, booking.code].filter(Boolean).join(' · ');
    if (booking?.kind === 'hotel') return 'Check in';
    if (booking?.kind === 'car') return `Pick up ${booking.title.toLowerCase()}`;
    if (booking && booking.to) return [booking.by, booking.from.detail].filter(Boolean).join(' · ');
    const kind = booking ? booking.by : place ? placeKind(place.kind).name : '';
    return [kind, minutes ? lasting(minutes) : ''].filter(Boolean).join(' · ');
  });
}
