import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMediaScrubber, type ScrubberSpan } from 'optimus-ext/media-scrubber';
import { OxSparkline } from 'optimus-ext/sparkline';
import { clock } from './history';
import { Playback } from './playback';

/** Plays a day: the speed over the hours with the scrubber right under it, the alarms on it, and how fast it goes. Over the map, or in the panel on a phone. */
@Component({
  selector: 'ox-fleet-playback',
  imports: [Button, OxMediaScrubber, OxSparkline],
  template: `
    <section aria-label="Playback">
      <div class="line">
        <p-button severity="secondary" [text]="true" [rounded]="true" size="small" icon="pi pi-step-backward" ariaLabel="The trip before" (onClick)="jump(-1)" />
        <p-button [rounded]="true" [icon]="day.playing() ? 'pi pi-pause' : 'pi pi-play'" [ariaLabel]="day.playing() ? 'Pause' : 'Play'" (onClick)="day.toggle()" />
        <p-button severity="secondary" [text]="true" [rounded]="true" size="small" icon="pi pi-step-forward" ariaLabel="The next trip" (onClick)="jump(1)" />
        <span class="now"><strong>{{ time(day.minute()) }}</strong><span>{{ what() }}</span></span>
        <p-button size="small" severity="secondary" [text]="true" [label]="day.pace() * 60 + '×'" [ariaLabel]="'Plays ' + day.pace() * 60 + ' times as fast, press for faster'" (onClick)="faster()" />
      </div>
      <div class="chart">
        <ox-sparkline kind="area" [values]="day.speeds()" [domain]="[0, 65]" [label]="'Speed of ' + day.vehicle().name + ' over the day'" />
        <i [style.left.%]="part()" aria-hidden="true"></i>
      </div>
      <ox-media-scrubber ariaLabel="Time of the day" [min]="day.span()[0]" [max]="day.span()[1]" [value]="day.minute()" [valueText]="time(day.minute())" [largeStep]="15" [spans]="spans()" (onSeek)="day.minute.set($event)" />
      <div class="ends"><span>{{ time(day.span()[0]) }}</span><span>{{ time(day.span()[1]) }}</span></div>
    </section>
  `,
  styles: `
    :host { display: block; }
    section { box-sizing: border-box; width: 100%; padding: 0.625rem 1rem 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-xl); background: var(--p-content-background); color: var(--p-text-color); }
    :host([oxCorner]) { width: min(38rem, 100%); margin-bottom: 1.75rem; }
    :host([oxCorner]) section { width: min(38rem, calc(100vw - 2rem)); box-shadow: var(--p-overlay-popover-shadow); }
    .line { display: flex; align-items: center; gap: 0.25rem; }
    .now { display: grid; flex: 1; min-width: 0; padding-inline: 0.5rem; }
    .now strong { font-size: 1.125rem; font-weight: 600; line-height: 1.2; }
    .now span { overflow: hidden; color: var(--p-text-muted-color); font-size: 0.875rem; text-overflow: ellipsis; white-space: nowrap; }
    .now, .ends { font-variant-numeric: tabular-nums; }
    .chart { position: relative; height: 2.5rem; margin-top: 0.5rem; }
    /* A sparkline keeps 3 of its 100 units free on both sides: this puts its first and last value on the ends of the scrubber. */
    .chart ox-sparkline { display: block; width: 106.383%; height: 100%; margin-inline-start: -3.191%; }
    .chart i { position: absolute; inset-block: 0; width: 2px; margin-inline-start: -1px; background: var(--p-text-color); opacity: 0.6; }
    ox-media-scrubber { display: block; }
    .ends { margin-top: 0.25rem; display: flex; justify-content: space-between; color: var(--p-text-muted-color); font-size: 0.75rem; }
  `,
})
export class PlaybackBar {
  protected readonly day = inject(Playback);
  protected readonly time = clock;
  protected readonly part = computed(() => ((this.day.minute() - this.day.span()[0]) / (this.day.span()[1] - this.day.span()[0])) * 100);
  protected readonly what = computed(() => {
    const here = this.day.here();
    if (!here) return '';
    return here.driving ? `${here.speed} km/h to ${here.trip.to}` : `At ${here.part ? here.trip.to : here.trip.from}`;
  });
  protected readonly spans = computed<readonly ScrubberSpan[]>(() => [
    ...this.day.trips().map((trip) => ({ id: trip.id, from: trip.start, to: trip.end, color: 'var(--p-primary-300)' })),
    ...this.day.events().filter((own) => own.minute >= this.day.span()[0] && own.minute <= this.day.span()[1]).map((own) => ({ id: own.id, from: own.minute, to: own.minute + 2, color: 'var(--p-red-500)' })),
  ]);

  protected jump(by: 1 | -1): void {
    const [minute, starts] = [this.day.minute(), this.day.trips().map((trip) => trip.start)];
    const next = by > 0 ? starts.find((start) => start > minute + 0.5) : starts.filter((start) => start < minute - 1.5).at(-1);
    this.day.minute.set(next ?? this.day.span()[by > 0 ? 1 : 0]);
  }

  protected faster(): void {
    const paces = [2, 4, 10, 30];
    this.day.pace.set(paces[(paces.indexOf(this.day.pace()) + 1) % paces.length]);
  }
}
