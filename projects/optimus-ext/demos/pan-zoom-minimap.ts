import { Component } from '@angular/core';
import { OxPanZoom } from 'optimus-ext/pan-zoom';
import { OxPanZoomMinimap } from 'optimus-ext/pan-zoom-minimap';

const BOXES = [
  { id: 'intake', x: 30, y: 60, width: 140, height: 80 },
  { id: 'review', x: 330, y: 60, width: 140, height: 80 },
  { id: 'publish', x: 640, y: 60, width: 140, height: 80 },
  { id: 'revise', x: 330, y: 260, width: 140, height: 80 },
  { id: 'archive', x: 640, y: 260, width: 140, height: 80, tone: 'var(--p-amber-500)' },
];

/**
 * Basic
 * Put `ox-pan-zoom-minimap` inside the surface with one rectangle per thing in the world; the frame shows what is visible, and a press or drag on it moves the view. A button in the toolbar hides it.
 */
@Component({
  selector: 'ox-demo-pan-zoom-minimap-basic',
  imports: [OxPanZoom, OxPanZoomMinimap],
  template: `
    <ox-pan-zoom focusable ariaLabel="A drawing with an overview" style="height: 22rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)">
      <svg width="900" height="560" viewBox="0 0 900 560" aria-hidden="true" style="display: block; overflow: visible">
        <path d="M170 100 H330 M470 100 H640 M170 100 V300 H330 M470 300 H640 M640 100 V300" fill="none" stroke="var(--p-text-muted-color)" stroke-width="2" />
        <g fill="var(--p-content-background)" stroke="var(--p-primary-color)" stroke-width="2">
          <rect x="30" y="60" width="140" height="80" rx="8" />
          <rect x="330" y="60" width="140" height="80" rx="8" />
          <rect x="640" y="60" width="140" height="80" rx="8" />
          <rect x="330" y="260" width="140" height="80" rx="8" />
          <rect x="640" y="260" width="140" height="80" rx="8" />
        </g>
        <g fill="var(--p-text-color)" font-size="18" text-anchor="middle">
          <text x="100" y="106">Intake</text>
          <text x="400" y="106">Review</text>
          <text x="710" y="106">Publish</text>
          <text x="400" y="306">Revise</text>
          <text x="710" y="306">Archive</text>
        </g>
      </svg>
      <ox-pan-zoom-minimap [items]="boxes" />
    </ox-pan-zoom>
  `,
})
export class PanZoomMinimapBasicDemo {
  readonly boxes = BOXES;
}
