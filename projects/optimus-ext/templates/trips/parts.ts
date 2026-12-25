import { Component, Directive, computed, inject, input } from '@angular/core';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import type { TransitMode } from 'optimus-ext/transit-line';
import { Desk } from './desk';
import type { Means, Picture, Whereabouts } from './model';
import { picture } from './pictures';

/** The address of a picture, drawn or your own. */
export const srcOf = (own: Picture): string => (typeof own === 'string' ? own : picture(own[0], own[1]));
/** The address of a place in the app: with a router this is your `routerLink`. */
export const hrefOf = ({ page, trip, tab, guide }: Whereabouts): string => `#/${[page, trip ?? guide, tab].filter(Boolean).join('/')}`;

/** A link to another place in the app. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly desk = inject(Desk);
  readonly oxPlace = input.required<Whereabouts>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.desk.place.set(this.oxPlace());
  }
}

/** Somebody who comes along. */
@Component({
  selector: 'ox-trips-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar decorative [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  readonly size = input<PersonAvatarSize>('normal');
  protected readonly name = computed(() => this.desk.person(this.id()).name);
}

/** A few of them together. */
@Component({
  selector: 'ox-trips-faces',
  imports: [OxAvatarStack],
  template: `<ox-avatar-stack size="small" [people]="people()" [max]="most()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Faces {
  private readonly desk = inject(Desk);
  readonly ids = input.required<readonly string[]>();
  readonly most = input(5);
  protected readonly people = computed(() => this.ids().map((id) => this.desk.person(id)));
}

/** The picture of a place or a trip. It says nothing that the text beside it does not. */
@Component({ selector: 'ox-trips-picture', template: `<img [src]="src()" [alt]="alt()" loading="lazy" draggable="false" />`, styles: `:host { position: relative; display: block; overflow: clip; } img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }` })
export class PictureView {
  readonly of = input.required<Picture>();
  readonly alt = input('');
  protected readonly src = computed(() => srcOf(this.of()));
}

const MODES: Readonly<Record<Means, TransitMode>> = { walk: 'walk', transit: 'metro', bike: 'bike', car: 'car' };
export const modeOf = (means: Means): TransitMode => MODES[means];
