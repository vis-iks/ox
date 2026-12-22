import { Component, signal, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxDockBottom, OxDockLayout, OxDockLeft, OxDockRight, type DockCollapsed, DOCK_NONE_COLLAPSED } from 'optimus-ext/dock-layout';
import { OxDockHandle } from 'optimus-ext/dock-splitter';

const FRAME = 'height: 22rem; border: 1px solid var(--p-content-border-color)';
const PAD = 'padding: 0.75rem';

/**
 * Basic
 * A stage with a dock on each side. Drag a splitter or focus it and use the arrow keys, Home and End; Enter or a double click folds the dock, and `[(collapsed)]` lets the page do it too.
 */
@Component({
  selector: 'ox-demo-dock-layout-basic',
  imports: [OxDockLayout, OxDockLeft, OxDockRight, OxDockBottom, ButtonModule],
  template: `
    <div style="${FRAME}">
      <ox-dock-layout #docks [(collapsed)]="collapsed" [leftWidth]="{ size: 200, min: 140, max: 320 }" [bottomHeight]="{ size: 100, min: 60, max: 200 }">
        <div oxDockLeft style="${PAD}">Layers</div>
        <div style="display: grid; flex: 1; place-content: center; gap: 0.75rem; justify-items: center">
          <span>The stage</span>
          <p-button size="small" severity="secondary" [outlined]="true" label="Fold or open the left dock" (onClick)="docks.toggle('left')" />
        </div>
        <div oxDockRight style="${PAD}">Properties</div>
        <div oxDockBottom style="${PAD}">Timeline</div>
      </ox-dock-layout>
    </div>
  `,
})
export class DockLayoutBasicDemo {
  readonly collapsed = signal<DockCollapsed>(DOCK_NONE_COLLAPSED);
}

/**
 * Workspaces
 * `applyPreset` glides the docks to an arrangement (a workspace) and resolves when it is final. The layout stores nothing: `onCommit` says when to keep the arrangement, and `[sizes]` gives a stored one back.
 */
@Component({
  selector: 'ox-demo-dock-layout-workspaces',
  imports: [OxDockLayout, OxDockLeft, OxDockRight, OxDockBottom, ButtonModule],
  template: `
    <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem">
      <p-button size="small" severity="secondary" label="Layout" (onClick)="docks()?.applyPreset({ sizes: { left: 220, right: 300 }, collapsed: { left: false, right: false, bottom: true } })" />
      <p-button size="small" severity="secondary" label="Animate" (onClick)="docks()?.applyPreset({ sizes: { bottom: 200 }, collapsed: { left: true, right: true, bottom: false } })" />
    </div>
    <div style="${FRAME}">
      <ox-dock-layout [sizes]="{ left: 240 }" (onCommit)="kept.set($event.sizes.left + ' px kept')">
        <div oxDockLeft style="${PAD}">Layers</div>
        <div style="flex: 1; padding: 1rem">The stage. Left dock: {{ kept() }}</div>
        <div oxDockRight style="${PAD}">Properties</div>
        <div oxDockBottom style="${PAD}">Timeline</div>
      </ox-dock-layout>
    </div>
  `,
})
export class DockLayoutWorkspacesDemo {
  readonly docks = viewChild(OxDockLayout);
  readonly kept = signal('nothing');
}

/**
 * Template
 * `oxDockHandle` draws a grip in every splitter; the role, the keys and the names stay the layout's. `hideAll` leaves the stage alone.
 */
@Component({
  selector: 'ox-demo-dock-layout-template',
  imports: [OxDockLayout, OxDockLeft, OxDockRight, OxDockHandle, ButtonModule],
  template: `
    <p-button size="small" severity="secondary" [label]="bare() ? 'Show the docks' : 'Hide the docks'" (onClick)="bare.set(!bare())" />
    <div style="${FRAME}; margin-top: 0.5rem">
      <ox-dock-layout [hideAll]="bare()" [leftWidth]="{ size: 200, min: 140, max: 320 }">
        <div oxDockLeft style="${PAD}">Layers</div>
        <div style="flex: 1; padding: 1rem">The stage.</div>
        <div oxDockRight style="${PAD}">Properties</div>
        <ng-template oxDockHandle let-view><i class="pi pi-ellipsis-v" style="font-size: 0.75rem" [style.rotate]="view.axis === 'y' ? '90deg' : null" aria-hidden="true"></i></ng-template>
      </ox-dock-layout>
    </div>
  `,
})
export class DockLayoutTemplateDemo {
  readonly bare = signal(false);
}
