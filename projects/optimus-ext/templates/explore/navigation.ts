import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { formatDistance } from 'optimus-ext/geo';
import { LOOK } from './look';
import { Trip, timeText } from './trip';

/** Following a way, turn by turn: what to do next on top, and how far it still is under it. */
@Component({
  selector: 'ox-explore-navigation',
  imports: [Button, ProgressBar],
  template: `
    @if (trip.next(); as next) {
      <div class="next" role="status">
        <i [class]="next.turn.icon" aria-hidden="true"></i>
        <span class="text"><strong>{{ trip.along() < 1 ? distance(next.metres) : 'Done' }}</strong><span>{{ next.turn.text }}</span></span>
      </div>
      <div class="left">
        <span class="text"><strong>{{ left().time }}</strong><span class="muted">{{ left().distance }} · there at {{ left().at }}</span></span>
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-step-backward" ariaLabel="Step before" (onClick)="trip.jump(next.index - 2)" />
        @if (trip.along() < 1) {
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="trip.moving() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="trip.moving() ? 'Pause' : 'Go on'" (onClick)="trip.move(!trip.moving())" />
        }
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-step-forward" ariaLabel="Next step" (onClick)="trip.jump(next.index)" />
        <p-button size="small" [severity]="trip.along() < 1 ? 'danger' : 'primary'" [label]="trip.along() < 1 ? 'Stop' : 'Close'" (onClick)="trip.stop()" />
      </div>
      <p-progressbar [value]="trip.along() * 100" [showValue]="false" [style]="{ height: '4px' }" aria-label="How far you are" />
    }
  `,
  styles: [LOOK, `
    :host { gap: 0; overflow: hidden; width: min(24rem, calc(100vw - 6rem)); border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-xl); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); color: var(--p-text-color); }
    .next { display: flex; align-items: center; gap: 1rem; padding: 0.875rem 1rem; background: var(--p-primary-color); color: var(--p-primary-contrast-color); }
    .next i { font-size: 1.5rem; }
    .next strong { font-size: 1.125rem; font-variant-numeric: tabular-nums; }
    .left { display: flex; align-items: center; gap: 0.25rem; padding: 0.625rem 0.75rem 0.625rem 1rem; }
    .left strong { font-variant-numeric: tabular-nums; }
    .muted { font-variant-numeric: tabular-nums; }
    p-progressbar { --p-progressbar-border-radius: 0; }
  `],
})
export class Navigation {
  protected readonly trip = inject(Trip);
  protected readonly distance = formatDistance;
  protected readonly left = computed(() => {
    const rest = 1 - this.trip.along();
    const seconds = (this.trip.answer()?.seconds ?? 0) * rest;
    const at = new Date(Date.now() + seconds * 1000);
    return { time: rest ? timeText(seconds) : 'You are there', distance: formatDistance((this.trip.answer()?.way.metres ?? 0) * rest), at: at.toTimeString().slice(0, 5) };
  });
}
