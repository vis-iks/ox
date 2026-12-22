import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Rating } from '@openng/optimus-ui/rating';

@Component({
  selector: 'sc-scene-p-rating',
  imports: [FormsModule, Rating],
  template: `
    <p-rating [(ngModel)]="stars" />
  `,
})
export class RatingScene {
  readonly stars = signal(4);
}
