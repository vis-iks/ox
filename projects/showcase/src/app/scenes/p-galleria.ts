import { Component } from '@angular/core';
import { GalleriaModule } from '@openng/optimus-ui/galleria';
import { picture } from '../picture';

@Component({
  selector: 'sc-scene-p-galleria',
  imports: [GalleriaModule],
  template: `
    <p-galleria [value]="images" [numVisible]="4" [containerStyle]="{ width: '100%' }">
      <ng-template #item let-image><img [src]="image" alt="" /></ng-template>
      <ng-template #thumbnail let-image><img class="thumb" [src]="image" alt="" /></ng-template>
    </p-galleria>
  `,
  styles: `
    img { display: block; width: 100%; }
    .thumb { width: 5rem; }
  `,
})
export class GalleriaScene {
  readonly images = [150, 185, 220, 255, 290].map(picture);
}
