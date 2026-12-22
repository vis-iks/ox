import { Component, signal } from '@angular/core';
import { DragDropModule } from '@openng/optimus-ui/dragdrop';

@Component({
  selector: 'sc-scene-p-dragdrop',
  imports: [DragDropModule],
  template: `
    <ul>
      @for (person of ashore(); track person) { <li pDraggable (onDragStart)="dragged = person">{{ person }}</li> }
    </ul>
    <ul pDroppable (onDrop)="board()">
      @for (person of aboard(); track person) { <li>{{ person }}</li> }
    </ul>
  `,
  styles: `
    :host { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    ul { display: grid; align-content: start; gap: 0.5rem; min-height: 9rem; box-sizing: border-box; margin: 0; padding: 0.75rem; border: 1px dashed var(--p-content-border-color); border-radius: var(--p-content-border-radius); list-style: none; }
    li { padding: 0.5rem 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    [pDraggable] { cursor: grab; }
  `,
})
export class DragdropScene {
  dragged = '';
  readonly ashore = signal(['Femke Jansen', 'Ruben Smit']);
  readonly aboard = signal(['Ines Carvalho']);

  board(): void {
    this.ashore.update((people) => people.filter((person) => person !== this.dragged));
    this.aboard.update((people) => [...people, this.dragged]);
  }
}
