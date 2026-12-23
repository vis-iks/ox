import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, signal } from '@angular/core';
import { OxReorderList, applyReorder, type ReorderMove } from 'optimus-ext/reorder-list';

interface Step {
  readonly id: string;
  readonly name: string;
}

/**
 * Basic
 * A CDK drop list whose items drag up and down only, and also move with Alt+Arrow keys, announced to screen readers. The list applies each move it is told about.
 */
@Component({
  selector: 'ox-demo-reorder-list-basic',
  imports: [CdkDropList, CdkDrag, OxReorderList],
  template: `
    <ul cdkDropList [oxReorderList]="ids()" (onReorder)="move($event)">
      @for (step of steps(); track step.id) {
        <li cdkDrag tabindex="0" [attr.data-reorder-label]="step.name"><i class="pi pi-bars" aria-hidden="true"></i>{{ step.name }}</li>
      }
    </ul>
  `,
  styles: `
    ul { max-width: 24rem; margin: 0; padding: var(--p-list-padding); border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: var(--p-list-option-padding); border-radius: var(--p-list-option-border-radius); background: var(--p-content-background); color: var(--p-text-color); list-style: none; cursor: grab; }
    li:hover { background: var(--p-content-hover-background); }
    li:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    li i { color: var(--p-text-muted-color); }
    .cdk-drag-preview { box-shadow: 0 0 0 1px var(--p-content-border-color), var(--p-overlay-navigation-shadow); }
    .cdk-drag-placeholder { opacity: 0.4; }
    .cdk-drag-animating, .cdk-drop-list-dragging li:not(.cdk-drag-placeholder) { transition: transform 0.2s; }
  `,
})
export class ReorderListBasicDemo {
  readonly steps = signal<readonly Step[]>([
    { id: 'boil', name: 'Boil the water' },
    { id: 'pasta', name: 'Cook the pasta' },
    { id: 'sauce', name: 'Warm the sauce' },
    { id: 'serve', name: 'Serve' },
  ]);
  readonly ids = computed(() => this.steps().map((step) => step.id));

  move(move: ReorderMove): void {
    this.steps.update((steps) => applyReorder(steps, move));
  }
}
