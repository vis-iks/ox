import { Component, computed, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { SplitButton } from '@openng/optimus-ui/splitbutton';
import { OxTimeRange } from 'optimus-ext/time-range';
import { Clock, REFRESHES } from './clock';

export const refreshName = (seconds: number): string => (!seconds ? 'Off' : seconds < 60 ? `${seconds} s` : `${seconds / 60} min`);

/** The time that is shown, for all panels at once, and how often it is refreshed. */
@Component({
  selector: 'ox-monitoring-time',
  imports: [Button, OxTimeRange, SplitButton],
  template: `
    @if (clock.closer()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-undo" ariaLabel="Back to the time before" title="Back to the time before" (onClick)="clock.back()" /> }
    <div class="group">
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-chevron-left" ariaLabel="Earlier" title="Earlier" (onClick)="clock.shift(-1)" />
      <ox-time-range [value]="clock.range()" [now]="clock.now()" locale="en-GB" [showZone]="clock.zone() === 'UTC'" (onChange)="clock.set($event)" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-chevron-right" ariaLabel="Later" title="Later" [disabled]="clock.live()" (onClick)="clock.shift(1)" />
      <p-button class="more" size="small" severity="secondary" [text]="true" icon="pi pi-search-minus" ariaLabel="Show more time" title="Show more time" (onClick)="clock.widen()" />
    </div>
    <p-splitbutton size="small" severity="secondary" [outlined]="true" icon="pi pi-refresh" [label]="clock.refresh() ? every() : ''" [model]="choices()" [buttonProps]="{ ariaLabel: 'Refresh now' }" expandAriaLabel="How often it is refreshed" appendTo="body" (onClick)="clock.tick()" />
  `,
  styles: `
    :host { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0.5rem; min-width: 0; }
    .group { display: inline-flex; align-items: center; min-width: 0; }
    /* On a phone the range has a line of its own. */
    @container (max-width: 30rem) { :host { display: contents; } .group { order: 1; flex: 1 0 100%; justify-content: space-between; } .more { display: none; } }
  `,
})
export class TimeTools {
  protected readonly clock = inject(Clock);
  protected readonly every = computed(() => refreshName(this.clock.refresh()));
  protected readonly choices = computed<MenuItem[]>(() => REFRESHES.map((seconds) => ({ label: seconds ? `Every ${refreshName(seconds)}` : 'Not by itself', icon: this.clock.refresh() === seconds ? 'pi pi-check' : 'pi', command: () => this.clock.refresh.set(seconds) })));
}
