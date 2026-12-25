import { Component, booleanAttribute, input } from '@angular/core';
import type { Photo, Place } from './model';
import { Picture, PlaceLink } from './parts';

/** A picture with a name under it that leads somewhere: an album, a town, a thing. */
@Component({
  selector: 'ox-photos-cover',
  imports: [Picture, PlaceLink],
  template: `
    <a [oxPlace]="to()">
      <span class="picture" [class.wide]="wide()">@if (photo(); as own) { <ox-photos-picture [photo]="own" /> } @else { <i class="pi pi-images" aria-hidden="true"></i> }</span>
      <span class="name">{{ name() }}</span>@if (detail()) { <span class="detail">{{ detail() }}</span> }
    </a>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    a { display: grid; grid-template-columns: minmax(0, 1fr); color: inherit; text-decoration: none; border-radius: var(--p-border-radius-xl); }
    a:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 3px; }
    .picture { display: grid; place-items: center; aspect-ratio: 1; margin-bottom: 0.5rem; border-radius: var(--p-border-radius-xl); overflow: clip; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .picture i { font-size: 1.5rem; }
    .wide { aspect-ratio: 4 / 3; }
    ox-photos-picture { width: 100%; height: 100%; transition: scale 0.3s; }
    a:hover ox-photos-picture { scale: 1.04; }
    .name { font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
    .detail { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (prefers-reduced-motion: reduce) { ox-photos-picture { transition: none; } }
  `,
})
export class Cover {
  readonly to = input.required<Place>();
  readonly name = input.required<string>();
  readonly detail = input('');
  readonly photo = input<Photo>();
  readonly wide = input(false, { transform: booleanAttribute });
}
