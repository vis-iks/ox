import { Component } from '@angular/core';
import { Carousel } from '@openng/optimus-ui/carousel';
import { picture } from '../picture';

@Component({
  selector: 'sc-scene-p-carousel',
  imports: [Carousel],
  template: `
    <p-carousel [value]="trips" [numVisible]="3" [numScroll]="1" [responsiveOptions]="[{ breakpoint: '600px', numVisible: 1, numScroll: 1 }]">
      <ng-template #item let-trip><figure><img [src]="trip.image" [alt]="" /><figcaption>{{ trip.name }}</figcaption></figure></ng-template>
    </p-carousel>
  `,
  styles: `
    figure { margin: 0 0.5rem; }
    img { display: block; width: 100%; border-radius: var(--p-content-border-radius); }
    figcaption { margin-top: 0.5rem; text-align: center; }
  `,
})
export class CarouselScene {
  readonly trips = ['Vlieland', 'Terschelling', 'Ameland', 'Texel', 'Griend'].map((name, i) => ({ name, image: picture(150 + i * 35) }));
}
