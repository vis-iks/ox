import { Component } from '@angular/core';
import { AnimateOnScroll } from '@openng/optimus-ui/animateonscroll';

@Component({
  selector: 'sc-scene-p-animateonscroll',
  imports: [AnimateOnScroll],
  template: `
    <div class="box">
      @for (stop of stops; track stop) { <p pAnimateOnScroll enterClass="sc-enter" [once]="true">{{ stop }}</p> }
    </div>
  `,
  styles: `
    .box { height: 12rem; overflow: auto; }
    p { margin: 0 0 1rem; padding: 1.25rem; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); color: var(--p-highlight-color); }
    :host ::ng-deep .sc-enter { animation: sc-enter 500ms ease-out; }
    @keyframes sc-enter { from { opacity: 0; transform: translateX(3rem); } }
  `,
})
export class AnimateonscrollScene {
  readonly stops = ['Harlingen', 'Vlieland', 'Terschelling', 'Ameland', 'Schiermonnikoog'];
}
