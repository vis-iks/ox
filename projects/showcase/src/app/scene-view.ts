import { NgComponentOutlet } from '@angular/common';
import { Component, input, resource } from '@angular/core';
import type { Scene } from './scenes';

/** Downloads a scene and runs it. */
@Component({
  selector: 'sc-scene-view',
  imports: [NgComponentOutlet],
  template: `
    @if (component.hasValue()) {
      <ng-container *ngComponentOutlet="component.value()" />
    } @else if (component.error()) {
      <p>This example could not be loaded. Reload the page to try again.</p>
    }
  `,
  styles: ':host { display: block; min-width: 0; }',
})
export class SceneView {
  readonly scene = input.required<Scene>();
  protected readonly component = resource({ params: () => this.scene(), loader: ({ params }) => params.load() });
}
