import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxIconPicker, OxIconPickerIcon, type IconSet } from 'optimus-ext/icon-picker';

/** A small set of PrimeIcons names, as the app might give its own. */
const PRIME_NAMES: readonly string[] = ['home', 'user', 'star', 'heart', 'bell', 'bookmark', 'calendar', 'camera', 'cog', 'envelope', 'file', 'flag', 'globe', 'key', 'map', 'search', 'tag', 'trash', 'wallet', 'wifi'];

const PRIME: IconSet = { id: 'prime', label: 'PrimeIcons', loadNames: () => Promise.resolve(PRIME_NAMES), suggestions: ['home', 'star', 'heart'] };

const EMOJI: IconSet = {
  id: 'emoji',
  label: 'Emoji',
  prefix: 'emoji:',
  loadNames: () => Promise.resolve(['smile', 'rocket', 'fire', 'tada', 'eyes', 'thumbsup']),
  tileSize: 22,
};

/**
 * Basic
 * One icon from a set the app gives. A set is a list of names loaded when it is first shown; the `oxIconPickerIcon` slot draws a name, so the picker knows no icon font. A form control.
 */
@Component({
  selector: 'ox-demo-icon-picker-basic',
  imports: [OxIconPicker, OxIconPickerIcon, FormsModule],
  template: `
    <ox-icon-picker [sets]="sets" [(ngModel)]="icon" placeholder="star">
      <ng-template oxIconPickerIcon let-name let-size="size"><i [class]="'pi pi-' + name" [style.font-size.px]="size" aria-hidden="true"></i></ng-template>
    </ox-icon-picker>
    <p>Value: {{ icon() ?? '–' }}</p>
  `,
})
export class IconPickerBasicDemo {
  readonly sets = [PRIME];
  readonly icon = signal<string | null>('bell');
}

/**
 * Compact
 * `compact` is just the icon in a square, for beside a title. Removing the icon is in the popup.
 */
@Component({
  selector: 'ox-demo-icon-picker-compact',
  imports: [OxIconPicker, OxIconPickerIcon, FormsModule],
  template: `
    <ox-icon-picker [sets]="sets" compact [(ngModel)]="icon">
      <ng-template oxIconPickerIcon let-name let-size="size"><i [class]="'pi pi-' + name" [style.font-size.px]="size" aria-hidden="true"></i></ng-template>
    </ox-icon-picker>
  `,
})
export class IconPickerCompactDemo {
  readonly sets = [PRIME];
  readonly icon = signal<string | null>('flag');
}

/**
 * Two sets
 * With more than one set a switch shows. A set's `prefix` tells its values apart (`emoji:rocket`), and it may bring its own `search`.
 */
@Component({
  selector: 'ox-demo-icon-picker-sets',
  imports: [OxIconPicker, OxIconPickerIcon, FormsModule],
  template: `
    <ox-icon-picker [sets]="sets" [(ngModel)]="icon">
      <ng-template oxIconPickerIcon let-name let-set="set" let-size="size">
        @if (set.id === 'emoji') {
          <span [style.font-size.px]="size" aria-hidden="true">{{ emoji[name] }}</span>
        } @else {
          <i [class]="'pi pi-' + name" [style.font-size.px]="size" aria-hidden="true"></i>
        }
      </ng-template>
    </ox-icon-picker>
    <p>Value: {{ icon() ?? '–' }}</p>
  `,
})
export class IconPickerSetsDemo {
  readonly sets = [PRIME, EMOJI];
  readonly emoji: Record<string, string> = { smile: '🙂', rocket: '🚀', fire: '🔥', tada: '🎉', eyes: '👀', thumbsup: '👍' };
  readonly icon = signal<string | null>('emoji:rocket');
}
