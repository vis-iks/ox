import { Component, signal } from '@angular/core';
import { OxDockSplitter } from 'optimus-ext/dock-splitter';

/**
 * Basic
 * The handle between two panels of your own. It reports the size a drag or a key asks for; you apply it. Dragged under half the minimum it asks to fold.
 */
@Component({
  selector: 'ox-demo-dock-splitter-basic',
  imports: [OxDockSplitter],
  template: `
    <div style="display: flex; height: 8rem; border: 1px solid var(--p-content-border-color)">
      @if (!folded()) {
        <div style="padding: 0.75rem" [style.width.px]="size()">Panel, {{ size() }} px</div>
      }
      <ox-dock-splitter
        [size]="size()"
        [min]="120"
        [max]="320"
        [collapsed]="folded()"
        label="Resize the panel"
        [valueText]="size() + ' pixels'"
        (onChange)="size.set($event.size); folded.set($event.collapsed)"
      />
      <div style="flex: 1; padding: 0.75rem">The rest</div>
    </div>
  `,
})
export class DockSplitterBasicDemo {
  readonly size = signal(200);
  readonly folded = signal(false);
}
