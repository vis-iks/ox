import { Component } from '@angular/core';
import { Image } from '@openng/optimus-ui/image';
import { picture } from '../picture';

@Component({
  selector: 'sc-scene-p-image',
  imports: [Image],
  template: `
    <p-image [src]="image" alt="The harbour at dusk" [preview]="true" width="250" />
  `,
})
export class ImageScene {
  readonly image = picture(200);
}
