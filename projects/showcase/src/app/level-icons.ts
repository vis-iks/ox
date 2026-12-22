import { Component, input } from '@angular/core';
import { BaseIcon } from '@openng/optimus-ui/icons/baseicon';
import type { LevelId } from './taxonomy';

/*
 * Icons of our own, made as Optimus makes its own: an `svg` with `data-p-icon`, 14 by 14, in the
 * colour of the text. They grow from the mark of OX: one O, an O with another bonded to it, and an O
 * with bonds all round.
 */

@Component({
  selector: 'svg[data-p-icon="atom"]',
  template: `<svg:circle cx="7" cy="7" r="4" stroke="currentColor" stroke-width="2.4" />`,
})
export class AtomIcon extends BaseIcon {}

@Component({
  selector: 'svg[data-p-icon="molecule"]',
  template: `
    <svg:path d="M7.5 5.4a3.9 3.9 0 1 0 1.4 1.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    <svg:circle cx="11.2" cy="3" r="2.1" fill="currentColor" />
  `,
})
export class MoleculeIcon extends BaseIcon {}

@Component({
  selector: 'svg[data-p-icon="organism"]',
  template: `
    <svg:path d="M7 5V2M8.9 8.6l2.7 1.9M5.1 8.6l-2.7 1.9" stroke="currentColor" stroke-width="1.1" />
    <svg:circle cx="7" cy="7.3" r="2.2" stroke="currentColor" stroke-width="1.8" />
    <svg:circle cx="7" cy="1.8" r="1.6" fill="currentColor" />
    <svg:circle cx="12" cy="10.9" r="1.6" fill="currentColor" />
    <svg:circle cx="2" cy="10.9" r="1.6" fill="currentColor" />
  `,
})
export class OrganismIcon extends BaseIcon {}

/** The icon of a level. */
@Component({
  selector: 'sc-level-icon',
  imports: [AtomIcon, MoleculeIcon, OrganismIcon],
  template: `
    @switch (level()) {
      @case ('atoms') { <svg data-p-icon="atom" aria-hidden="true"></svg> }
      @case ('molecules') { <svg data-p-icon="molecule" aria-hidden="true"></svg> }
      @case ('organisms') { <svg data-p-icon="organism" aria-hidden="true"></svg> }
    }
  `,
  styles: ':host { display: inline-flex; flex: none; }',
})
export class LevelIcon {
  readonly level = input.required<LevelId>();
}
