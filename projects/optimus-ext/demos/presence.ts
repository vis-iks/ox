import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { AvatarGroup } from '@openng/optimus-ui/avatargroup';
import { OxPresence, type OxPresencePerson } from 'optimus-ext/presence';

const PEOPLE: readonly OxPresencePerson[] = [
  { id: 'ada', name: 'Ada Lovelace', active: true },
  { id: 'grace', name: 'Grace Hopper' },
  { id: 'ada', name: 'Ada Lovelace' },
  { id: 'linus', name: 'Linus Torvalds' },
  { id: 'ines', name: 'Ines Costa', active: true },
  { id: 'olu', name: 'Olu Bakare' },
];

/**
 * Basic
 * Who has the page open: each person once (two tabs are one person), the first `oxPresenceMax` shown and the rest folded into a `+N` that names them. A ring marks who is active.
 */
@Component({
  selector: 'ox-demo-presence-basic',
  imports: [AvatarGroup, Avatar, OxPresence],
  template: `
    <p-avatar-group [oxPresence]="people" [oxPresenceMax]="3" #presence="oxPresence">
      @for (person of presence.shown(); track person.id) {
        <span [class]="presence.itemClass(person)"><p-avatar [label]="person.name.charAt(0)" shape="circle" /></span>
      }
      @if (presence.hidden().length) {
        <p-avatar [class]="presence.moreClass" [label]="presence.moreLabel()" [ariaLabel]="presence.moreSummary()" shape="circle" />
      }
    </p-avatar-group>
  `,
})
export class PresenceBasicDemo {
  readonly people = PEOPLE;
}
