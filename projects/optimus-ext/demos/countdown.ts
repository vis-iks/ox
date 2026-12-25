import { Component, DestroyRef, inject, signal } from '@angular/core';
import { OxCountdown } from 'optimus-ext/countdown';

/**
 * Basic
 * The page owns the clock: it ticks `remaining` while `running`, and answers start, add time, reset and remove. `onFinish` fires once at zero.
 */
@Component({
  selector: 'ox-demo-countdown-basic',
  imports: [OxCountdown],
  template: `
    @if (shown()) {
      <ox-countdown
        label="Simmer"
        [duration]="600"
        [remaining]="remaining()"
        [running]="running()"
        (onToggle)="toggle()"
        (onExtend)="remaining.set(remaining() + $event)"
        (onReset)="reset()"
        (onDismiss)="shown.set(false)"
        (onFinish)="running.set(false)"
      />
    }
  `,
})
export class CountdownBasicDemo {
  readonly shown = signal(true);
  readonly remaining = signal(600);
  readonly running = signal(false);
  private readonly timer = signal<ReturnType<typeof setInterval> | undefined>(undefined);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer()));
  }

  toggle(): void {
    this.running.set(!this.running());
    clearInterval(this.timer());
    if (this.running()) this.timer.set(setInterval(() => this.remaining.update((left) => Math.max(0, left - 1)), 1000));
  }

  reset(): void {
    this.remaining.set(600);
  }
}

/**
 * Options
 * `step` sets the seconds the add button adds, `dismissible` false hides the remove button, and `formatter` changes how the time reads.
 */
@Component({
  selector: 'ox-demo-countdown-options',
  imports: [OxCountdown],
  template: `
    <ox-countdown label="Sprint review" [duration]="5400" [remaining]="1500" [step]="300" [dismissible]="false" [formatter]="minutes" />
  `,
})
export class CountdownOptionsDemo {
  readonly minutes = (seconds: number): string => `${Math.ceil(seconds / 60)} min`;
}
