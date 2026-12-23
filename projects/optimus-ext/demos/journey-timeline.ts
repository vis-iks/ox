import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type JourneyLeg, OxJourneyTimeline, OxJourneyTimelineActions, OxJourneyTimelineDetails } from 'optimus-ext/journey-timeline';

const LEGS: readonly JourneyLeg[] = [
  {
    mode: 'walk',
    from: { name: 'Coolsingel 40', time: { planned: '08:09' } },
    to: { name: 'Rotterdam Centraal', time: { planned: '08:16' } },
    durationMin: 7,
    distance: 540,
  },
  {
    mode: 'metro',
    line: 'E',
    color: '#003a78',
    headsign: 'Den Haag Centraal',
    operator: 'RET',
    from: { name: 'Rotterdam Centraal', time: { planned: '08:18', delay: 4 }, platform: 'D', plannedPlatform: 'D' },
    to: { name: 'Den Haag Centraal', time: { planned: '08:43', delay: 4 }, note: 'Exit on the right' },
    stops: [
      { name: 'Melanchthonweg', time: { planned: '08:23', delay: 4 } },
      { name: 'Pijnacker Centrum', time: { planned: '08:29', delay: 4 } },
      { name: 'Forepark', time: { planned: '08:37', delay: 4 } },
    ],
    durationMin: 25,
    crowding: 1,
  },
  {
    mode: 'walk',
    from: { name: 'Den Haag Centraal', time: { planned: '08:47' } },
    to: { name: 'Den Haag Centraal', time: { planned: '08:51' } },
    durationMin: 4,
    distance: 320,
    waitMin: 6,
  },
  {
    mode: 'train',
    line: 'Sprinter',
    headsign: 'Utrecht Centraal',
    operator: 'NS 5037',
    from: { name: 'Den Haag Centraal', time: { planned: '08:57', delay: 0 }, platform: '12', plannedPlatform: '11' },
    to: { name: 'Utrecht Centraal', time: { planned: '09:35', delay: 2 }, platform: '18', plannedPlatform: '18', note: 'Exit on the left' },
    stops: [
      { name: 'Zoetermeer', time: { planned: '09:08', delay: 1 }, platform: '2', plannedPlatform: '2' },
      { name: 'Gouda', time: { planned: '09:17', delay: 2 }, platform: '8', plannedPlatform: '8' },
    ],
    durationMin: 40,
    crowding: 3,
    alerts: ['Fewer carriages than usual'],
    facts: [
      { label: 'Carriages', value: '4' },
      { label: 'Seats', value: '215' },
      { label: 'Bicycles', value: '8' },
    ],
    amenities: [
      { label: 'Wi-Fi', icon: 'pi pi-wifi' },
      { label: 'Power sockets', icon: 'pi pi-bolt' },
      { label: 'Toilet', short: 'WC' },
    ],
  },
];

/**
 * Basic
 * A walk, a metro, another walk and a train from another platform than planned, with `showSummary` above them. Press a ride to see its stops in between, its facts and what it has on board.
 */
@Component({
  selector: 'ox-demo-journey-timeline-basic',
  imports: [OxJourneyTimeline],
  styles: `:host { display: block; max-width: 36rem; }`,
  template: `<ox-journey-timeline [legs]="legs" showSummary />`,
})
export class JourneyTimelineBasicDemo {
  readonly legs = LEGS;
}

/**
 * Your own details
 * `oxJourneyTimelineDetails` adds your own part to a leg with `details` set: here the train's carriages, and the way to walk.
 */
@Component({
  selector: 'ox-demo-journey-timeline-details',
  imports: [OxJourneyTimeline, OxJourneyTimelineDetails],
  styles: `
    :host { display: block; max-width: 36rem; }
    ol { display: grid; gap: 0.25rem; margin: 0; padding-inline-start: 1.25rem; }
    svg { display: block; width: 100%; max-width: 30rem; }
    .body { fill: var(--p-amber-400); }
    .band { fill: var(--p-blue-700); }
    .window { fill: var(--p-sky-100); }
    .door { fill: var(--p-blue-900); }
    .under { fill: var(--p-surface-500); }
    text { fill: var(--p-text-muted-color); font-size: 9px; text-anchor: middle; }
  `,
  template: `
    <ox-journey-timeline [legs]="legs" stopsOpen>
      <ng-template oxJourneyTimelineDetails let-leg>
        @if (leg.mode === 'walk') {
          <ol>
            @for (step of steps; track step) {
              <li>{{ step }}</li>
            }
          </ol>
        } @else {
          <svg viewBox="0 0 306 54" role="img" aria-label="Four carriages, first class in the front one">
            @for (carriage of ['1st', '2nd', '2nd', '2nd']; track $index; let i = $index) {
              <g [attr.transform]="'translate(' + i * 77 + ' 0)'">
                <rect class="under" x="8" y="31" width="14" height="5" rx="2.5" />
                <rect class="under" x="53" y="31" width="14" height="5" rx="2.5" />
                <path class="body" [attr.d]="i === 0 ? 'M16 4H72a3 3 0 0 1 3 3V32H3a3 3 0 0 1-3-3C1 17 6 4 16 4Z' : i === 3 ? 'M3 4H59c10 0 15 13 16 25a3 3 0 0 1-3 3H0V7a3 3 0 0 1 3-3Z' : 'M3 4H72a3 3 0 0 1 3 3V32H0V7a3 3 0 0 1 3-3Z'" />
                <rect class="band" [attr.x]="i === 0 ? 12 : 0" y="10" [attr.width]="i === 0 || i === 3 ? 63 : 75" height="10" />
                @for (x of [25, 34, 43]; track x) {
                  <rect class="window" [attr.x]="x" y="12" width="7" height="6" rx="1" />
                }
                <rect class="door" x="15" y="10" width="7" height="20" rx="1" />
                <rect class="door" x="53" y="10" width="7" height="20" rx="1" />
                <text x="37.5" y="50">{{ carriage }}</text>
              </g>
            }
          </svg>
        }
      </ng-template>
    </ox-journey-timeline>
  `,
})
export class JourneyTimelineDetailsDemo {
  readonly steps = ['Leave by the main exit', 'Cross the square to the left', 'Follow the signs to platforms 8 to 12'];
  readonly legs: readonly JourneyLeg[] = [
    { ...LEGS[2], from: { name: 'Prins Bernhardviaduct 1', time: { planned: '08:47' } }, details: true },
    { ...LEGS[3], details: true },
  ];
}

/**
 * A trip under way
 * `live` marks the stops that are behind and the next one; `stopsOpen` shows them all from the start.
 */
@Component({
  selector: 'ox-demo-journey-timeline-live',
  imports: [OxJourneyTimeline],
  styles: `:host { display: block; max-width: 36rem; }`,
  template: `<ox-journey-timeline [legs]="legs" stopsOpen />`,
})
export class JourneyTimelineLiveDemo {
  readonly legs: readonly JourneyLeg[] = [
    {
      mode: 'tram',
      line: '2',
      headsign: 'Nieuw Sloten',
      operator: 'GVB',
      from: { name: 'Centraal Station', time: { planned: '14:02', delay: 0 }, live: 'passed' },
      to: { name: 'Museumplein', time: { planned: '14:16', delay: 3 } },
      stops: [
        { name: 'Dam', time: { planned: '14:05', delay: 1 }, live: 'passed' },
        { name: 'Koningsplein', time: { planned: '14:08', delay: 2 }, live: 'next' },
        { name: 'Prinsengracht', time: { planned: '14:10' }, cancelled: true },
        { name: 'Leidseplein', time: { planned: '14:12', delay: 3 } },
      ],
      durationMin: 14,
    },
  ];
}

/**
 * Changes and actions
 * A change on the same platform with a wait, a cancelled ride, and a button of your own on each ride.
 */
@Component({
  selector: 'ox-demo-journey-timeline-own',
  imports: [Button, OxJourneyTimeline, OxJourneyTimelineActions],
  styles: `:host { display: block; max-width: 36rem; }`,
  template: `
    <ox-journey-timeline [legs]="legs">
      <ng-template oxJourneyTimelineActions let-leg let-index="index">
        <p-button icon="pi pi-map" size="small" rounded [text]="true" [severity]="onMap() === index ? 'primary' : 'secondary'" [ariaLabel]="'Show line ' + leg.line + ' on the map'" (onClick)="onMap.set(index)" />
      </ng-template>
    </ox-journey-timeline>
  `,
})
export class JourneyTimelineOwnDemo {
  readonly onMap = signal(0);
  readonly legs: readonly JourneyLeg[] = [
    {
      mode: 'bus',
      line: '44',
      headsign: 'Zuidplein',
      from: { name: 'Mathenesserlaan', time: { planned: '08:33', delay: 0 } },
      to: { name: 'Rotterdam Centraal', time: { planned: '08:41', delay: 0 } },
      durationMin: 8,
    },
    {
      mode: 'train',
      line: 'Intercity',
      headsign: 'Leeuwarden',
      operator: 'NS 527',
      from: { name: 'Rotterdam Centraal', time: { planned: '08:50' }, platform: '13' },
      to: { name: 'Utrecht Centraal', time: { planned: '09:27' }, platform: '11' },
      durationMin: 37,
      transferMin: 3,
      transferNote: 'Change on the same platform',
      waitMin: 6,
      cancelled: true,
    },
  ];
}
