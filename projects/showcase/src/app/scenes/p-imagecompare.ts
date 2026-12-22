import { Component } from '@angular/core';
import { ImageCompare } from '@openng/optimus-ui/imagecompare';
import { picture } from '../picture';

@Component({
  selector: 'sc-scene-p-imagecompare',
  imports: [ImageCompare],
  template: `
    <p-imagecompare>
      <ng-template #left><img [src]="summer" alt="Summer" /></ng-template>
      <ng-template #right><img [src]="winter" alt="Winter" /></ng-template>
    </p-imagecompare>
  `,
  styles: `
    p-imagecompare { display: block; width: 100%; aspect-ratio: 3 / 2; }
  `,
})
export class ImagecompareScene {
  readonly summer = picture(150);
  readonly winter = picture(230);
}
