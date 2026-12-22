import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, signal } from '@angular/core';
import { OxReorderList, applyReorder, type ReorderMove } from 'optimus-ext/reorder-list';

interface Step {
  readonly id: string;
  readonly name: string;
}

/**
 * Basic
 * A CDK drop list whose items also move with Alt+Arrow keys, announced to screen readers. The list applies each move it is told about.
 */
@Component({
  selector: 'ox-demo-reorder-list-basic',
  imports: [CdkDropList, CdkDrag, OxReorderList],
  template: `
    <ul cdkDropList [oxReorderList]="ids()" (onReorder)="move($event)">
      @for (step of steps(); track step.id) {
        <li cdkDrag tabindex="0" [attr.data-reorder-label]="step.name">{{ step.name }}</li>
      }
    </ul>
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
