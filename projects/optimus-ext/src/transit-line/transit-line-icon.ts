import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import { TRANSIT_GLYPHS, type TransitMode } from './transit-line-model';

/** A way to travel as an icon in the colour of the text, used the way Optimus's own SVG icons are; hidden from screen readers, so say the way to travel beside it. */
@Component({
  selector: 'svg[data-p-icon="ox-transit-mode"]',
  template: `
    <svg:path [attr.d]="glyph().fill" fill="currentColor" fill-rule="evenodd" />
    @if (glyph().stroke; as line) {
      <svg:path [attr.d]="line" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'p-icon', width: '14', height: '14', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
})
export class TransitModeIcon {
  /** Which way to travel. */
  readonly mode = input.required<TransitMode>();
  protected readonly glyph = computed(() => TRANSIT_GLYPHS[this.mode()] ?? TRANSIT_GLYPHS.other);
}
