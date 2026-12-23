import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxTour, type OxTourStep } from 'optimus-ext/tour';

/**
 * Basic
 * Dims the page, cuts out the part each step points at (a CSS selector) and explains it in a card with Back, Next and Skip. `open` is two-way.
 */
@Component({
  selector: 'ox-demo-tour-basic',
  imports: [OxTour, ButtonModule],
  template: `
    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      <p-button label="Start the tour" (onClick)="touring.set(true)" />
      <p-button label="Share" severity="secondary" data-tour="share" />
      <p-button label="Export" severity="secondary" data-tour="export" />
    </div>
    <ox-tour [steps]="steps" [(open)]="touring" keyHints />
  `,
})
export class TourBasicDemo {
  readonly touring = signal(false);
  readonly steps: readonly OxTourStep[] = [
    { title: 'Welcome', text: 'A short walk through the toolbar.' },
    { target: '[data-tour=share]', title: 'Share', text: 'Invite people to this board.' },
    { target: '[data-tour=export]', title: 'Export', text: 'Download the board as a file.' },
  ];
}

/**
 * Spotlight
 * Without the card and the blocking layer only the part is highlighted, and the page stays usable; a click or Escape dismisses it.
 */
@Component({
  selector: 'ox-demo-tour-spotlight',
  imports: [OxTour, ButtonModule],
  template: `
    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
      <p-button label="Show me" (onClick)="touring.set(true)" />
      <p-button label="New project" severity="secondary" data-tour="new" />
    </div>
    <ox-tour [steps]="steps" [(open)]="touring" [showCard]="false" [blocking]="false" />
  `,
})
export class TourSpotlightDemo {
  readonly touring = signal(false);
  readonly steps: readonly OxTourStep[] = [{ target: '[data-tour=new]', title: 'New project', text: 'Start here.' }];
}
