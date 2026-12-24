import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { BaseIcon } from '@openng/optimus-ui/icons/baseicon';

/** The ways of travelling that have a drawing here; Optimus's icon font has a car only. */
export const DRAWN_MODES: readonly string[] = ['car', 'bike', 'foot', 'transit'];

/** A way of travelling, drawn as Optimus draws its own SVG icons: in the colour of the text. */
@Component({
  selector: 'svg[data-p-icon="ox-travel-mode"]',
  template: `
    @switch (mode()) {
      @case ('car') {
        <svg:path d="M5 17H3.8a1.3 1.3 0 0 1-1.3-1.3v-2.9a2 2 0 0 1 1.4-1.9L6 10.2l2.1-3.6a2 2 0 0 1 1.7-1h4.6a2 2 0 0 1 1.6.8l2.8 3.8 1.4.4a2 2 0 0 1 1.3 1.9v3.2a1.3 1.3 0 0 1-1.3 1.3H19M9 17h6M6 10.2h12.8" />
        <svg:circle cx="7" cy="17" r="2" />
        <svg:circle cx="17" cy="17" r="2" />
      }
      @case ('bike') {
        <svg:circle cx="5.5" cy="16.5" r="3.5" />
        <svg:circle cx="18.5" cy="16.5" r="3.5" />
        <svg:path d="M5.5 16.5 9 9.5h6.3M12 16.5H5.5M9 9.5l3 7 3.3-7M18.5 16.5l-4-10.5H17M7.5 7h3M9 9.5 8.5 7" />
      }
      @case ('foot') {
        <svg:circle cx="13.2" cy="4" r="1.5" />
        <svg:path d="M12.3 8.3 11 14l3.2 2.6 1 4.9M11 14l-1 3.6-2.8 3.9M12.3 8.3 8.6 10.2 7.6 13.6M12.3 8.3l2 2.9 3.2 1.2" />
      }
      @case ('transit') {
        <svg:rect x="5" y="3" width="14" height="14" rx="3" />
        <svg:path d="M5 10.5h14M12 3v7.5M8.5 13.8h.01M15.5 13.8h.01M8.2 17 6 21M15.8 17 18 21" />
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { viewBox: '0 0 24 24', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
})
export class OxTravelModeIcon extends BaseIcon {
  /** `car`, `bike`, `foot` or `transit`. */
  readonly mode = input.required<string>();
}
