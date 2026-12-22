import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Slider } from '@openng/optimus-ui/slider';
import { OxPanZoom, OxPanZoomControls, type PanZoomController } from 'optimus-ext/pan-zoom';

/**
 * Basic
 * Drag the background to pan, turn the wheel or pinch to zoom, press `+` `-` `0` `F` (and the arrow keys) with the surface focused. The toolbar has zoom, fit and actual size. Give the surface a size.
 */
@Component({
  selector: 'ox-demo-pan-zoom-basic',
  imports: [OxPanZoom],
  template: `<ox-pan-zoom focusable ariaLabel="A drawing you can pan and zoom" style="height: 22rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)"><svg width="900" height="560" viewBox="0 0 900 560" aria-hidden="true" style="display: block; overflow: visible">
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
      </svg></ox-pan-zoom>`,
})
export class PanZoomBasicDemo {}

/**
 * Limits and no toolbar
 * `minZoom`, `maxZoom` and `controls`: here 50 % to 200 %, no toolbar, and the wheel left to scroll the page.
 */
@Component({
  selector: 'ox-demo-pan-zoom-limits',
  imports: [OxPanZoom],
  template: `<ox-pan-zoom [minZoom]="0.5" [maxZoom]="2" [controls]="false" [wheelZoom]="false" focusable ariaLabel="A drawing, 50 % to 200 %" style="height: 18rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)"><svg width="900" height="560" viewBox="0 0 900 560" aria-hidden="true" style="display: block; overflow: visible">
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
      </svg></ox-pan-zoom>`,
})
export class PanZoomLimitsDemo {}

/**
 * Template
 * `oxPanZoomControls` draws the toolbar from the state: here a slider and two buttons. Keys, wheel and pinch stay with the surface.
 */
@Component({
  selector: 'ox-demo-pan-zoom-template',
  imports: [OxPanZoom, OxPanZoomControls, Button, Slider, FormsModule],
  template: `
    <ox-pan-zoom focusable ariaLabel="A drawing with your own controls" style="height: 22rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)">
      <ng-template oxPanZoomControls let-pz let-percent="percent">
        <div style="display: flex; align-items: center; gap: 0.5rem; padding: 0.375rem 0.75rem; background: var(--p-content-background); border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius)">
          <p-slider [style]="{ width: '8rem' }" [min]="20" [max]="300" [ngModel]="percent" (onChange)="zoomTo(pz, $any($event).value)" aria-label="Zoom" />
          <span style="min-width: 3rem; text-align: end">{{ percent }}%</span>
          <p-button label="Fit" size="small" severity="secondary" (onClick)="pz.fit()" />
          <p-button label="100%" size="small" severity="secondary" (onClick)="pz.reset()" />
        </div>
      </ng-template>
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
    </ox-pan-zoom>
  `,
})
export class PanZoomTemplateDemo {
  protected zoomTo(pz: PanZoomController, percent: number): void {
    const k = percent / 100;
    const size = pz.size();
    pz.zoomBy(k / pz.view().k, { x: size.width / 2, y: size.height / 2 });
  }
}
