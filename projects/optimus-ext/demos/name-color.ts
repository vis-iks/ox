import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxNameColor } from 'optimus-ext/name-color';

/**
 * Basic
 * `oxNameColor` on an avatar gives each name one of six theme hues, the same every time, in light and dark.
 */
@Component({
  selector: 'ox-demo-name-color-basic',
  imports: [Avatar, OxNameColor],
  template: `
    <p-avatar label="AL" shape="circle" oxNameColor="Ada Lovelace" />
    <p-avatar label="GH" shape="circle" oxNameColor="Grace Hopper" />
    <p-avatar label="LT" shape="circle" oxNameColor="Linus Torvalds" />
  `,
})
export class NameColorBasicDemo {}

/**
 * Without a name
 * An empty or missing name leaves the avatar in its own colours.
 */
@Component({
  selector: 'ox-demo-name-color-none',
  imports: [Avatar, OxNameColor],
  template: `
    <p-avatar label="?" shape="circle" [oxNameColor]="null" />
    <p-avatar label="AL" shape="circle" [oxNameColor]="name" />
  `,
})
export class NameColorNoneDemo {
  readonly name = 'Ada Lovelace';
}
