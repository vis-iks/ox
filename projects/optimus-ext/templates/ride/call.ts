import { Component, computed, effect, inject, model, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { OxNameColor } from 'optimus-ext/name-color';
import { Rides } from './rides';

/** A call with the driver. It rings, then a clock runs; your calling service goes where the timer is. */
@Component({
  selector: 'ox-ride-call',
  imports: [Avatar, Button, Dialog, OxNameColor],
  template: `
    <p-dialog modal [showHeader]="false" [style]="{ width: 'min(20rem, calc(100vw - 2rem))' }" [visible]="open()" (visibleChange)="open.set($event)">
      @if (rides.live()?.driver; as driver) {
        <div class="call">
          <p-avatar shape="circle" size="xlarge" [label]="driver.name.charAt(0)" [oxNameColor]="driver.name" aria-hidden="true" />
          <h2>{{ driver.name }}</h2>
          <span class="muted" role="status">{{ state() }}</span>
          <div class="keys">
            <p-button size="large" severity="secondary" [rounded]="true" [outlined]="!muted()" [icon]="muted() ? 'pi pi-volume-off' : 'pi pi-microphone'" [ariaLabel]="muted() ? 'Sound on' : 'Mute yourself'" (onClick)="muted.set(!muted())" />
            <p-button size="large" severity="danger" [rounded]="true" icon="pi pi-times" ariaLabel="Hang up" (onClick)="open.set(false)" />
            <p-button size="large" severity="secondary" [rounded]="true" [outlined]="!loud()" icon="pi pi-volume-up" [ariaLabel]="loud() ? 'Speaker off' : 'Speaker on'" (onClick)="loud.set(!loud())" />
          </div>
          <span class="muted small">Your number stays hidden.</span>
        </div>
      }
    </p-dialog>
  `,
  styles: `
    .call { display: grid; justify-items: center; gap: 0.5rem; padding-top: 1.5rem; text-align: center; }
    h2 { margin: 0.5rem 0 0; font-size: 1.25rem; font-weight: 600; }
    .muted { color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; }
    .small { font-size: 0.875rem; }
    .keys { display: flex; gap: 1.25rem; padding: 1.5rem 0 1rem; }
  `,
})
export class CallDialog {
  protected readonly rides = inject(Rides);
  readonly open = model(false);
  protected readonly muted = signal(false);
  protected readonly loud = signal(false);
  private readonly seconds = signal(0);
  protected readonly state = computed(() => (this.seconds() < 3 ? 'Calling…' : `${Math.floor((this.seconds() - 3) / 60)}:${String((this.seconds() - 3) % 60).padStart(2, '0')}`));

  constructor() {
    effect((onCleanup) => {
      if (!this.open()) return;
      this.seconds.set(0);
      const timer = setInterval(() => this.seconds.update((seconds) => seconds + 1), 1000);
      onCleanup(() => clearInterval(timer));
    });
  }
}
