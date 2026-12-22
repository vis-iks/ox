import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OX_FLOATING_TOOLBAR } from 'optimus-ext/floating-toolbar';

/**
 * Basic
 * A `p-toolbar` that floats over a surface at an edge of its nearest positioned ancestor, clear of it so the surface stays clickable.
 */
@Component({
  selector: 'ox-demo-floating-toolbar-basic',
  imports: [OX_FLOATING_TOOLBAR, Button],
  template: `
    <div style="position: relative; height: 200px; border: 1px dashed gray">
      <p-toolbar oxFloating oxFloatingPosition="bottom" ariaLabelledBy="stage-title">
        <p-button icon="pi pi-search-minus" [text]="true" ariaLabel="Zoom out" />
        <p-button icon="pi pi-search-plus" [text]="true" ariaLabel="Zoom in" />
      </p-toolbar>
    </div>
  `,
})
export class FloatingToolbarBasicDemo {}

/**
 * Corner and separator
 * `top-end` puts it in a corner (following the writing direction); a `ox-floating-toolbar-separator` span divides groups of controls.
 */
@Component({
  selector: 'ox-demo-floating-toolbar-corner',
  imports: [OX_FLOATING_TOOLBAR, Button],
  template: `
    <div style="position: relative; height: 200px; border: 1px dashed gray">
      <p-toolbar oxFloating oxFloatingPosition="top-end" ariaLabelledBy="stage-title">
        <p-button icon="pi pi-pencil" [text]="true" ariaLabel="Draw" />
        <p-button icon="pi pi-eraser" [text]="true" ariaLabel="Erase" />
        <span class="ox-floating-toolbar-separator"></span>
        <p-button icon="pi pi-undo" [text]="true" ariaLabel="Undo" />
      </p-toolbar>
    </div>
  `,
})
export class FloatingToolbarCornerDemo {}
