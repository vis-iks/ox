import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { type CardDecided, OxCardStack } from 'optimus-ext/card-stack';

interface Profile {
  readonly id: string;
  readonly name: string;
  readonly city: string;
}

const PROFILES: readonly Profile[] = [
  { id: 'a', name: 'Maya, 29', city: 'Utrecht' },
  { id: 'b', name: 'Jonas, 34', city: 'Ghent' },
  { id: 'c', name: 'Sofia, 31', city: 'Lisbon' },
  { id: 'd', name: 'Idris, 27', city: 'Rotterdam' },
];

/**
 * Basic
 * Drag the top card right to like, left to pass, up for super (or use the arrow keys); the page removes the item on `decided`.
 */
@Component({
  selector: 'ox-demo-card-stack-basic',
  imports: [OxCardStack],
  template: `
    <ox-card-stack [items]="profiles()" [trackBy]="id" ariaLabel="Profiles" (decided)="remove($event)" style="width: 260px; height: 24rem">
      <ng-template let-profile>
        <strong>{{ profile.name }}</strong>
        <div>{{ profile.city }}</div>
      </ng-template>
      <p empty>No more profiles</p>
    </ox-card-stack>
  `,
})
export class CardStackBasicDemo {
  readonly profiles = signal(PROFILES);
  readonly id = (profile: Profile): string => profile.id;

  remove(event: CardDecided<Profile>): void {
    this.profiles.update((list) => list.filter((profile) => profile !== event.item));
  }
}

/**
 * Template and buttons
 * The card's content is your template; `top` says whether it is the top card. `decide()` sends the top card away from a button.
 */
@Component({
  selector: 'ox-demo-card-stack-template',
  imports: [Button, OxCardStack],
  template: `
    <ox-card-stack
      #stack
      [items]="profiles()"
      [trackBy]="id"
      ariaLabel="Profiles"
      nopeLabel="PASS"
      (decided)="remove($event)"
      style="width: 260px; height: 24rem"
    >
      <ng-template let-profile let-top="top">
        <strong>{{ profile.name }}</strong>
        <div>{{ profile.city }}</div>
        @if (top) {
          <small>Swipe me</small>
        }
      </ng-template>
      <p empty>All done</p>
    </ox-card-stack>
    <p-button size="small" severity="secondary" label="Pass" (onClick)="stack.decide('nope')" />
    <p-button size="small" severity="secondary" label="Like" (onClick)="stack.decide('like')" />
  `,
})
export class CardStackTemplateDemo {
  readonly profiles = signal(PROFILES);
  readonly id = (profile: Profile): string => profile.id;

  remove(event: CardDecided<Profile>): void {
    this.profiles.update((list) => list.filter((profile) => profile !== event.item));
  }
}
