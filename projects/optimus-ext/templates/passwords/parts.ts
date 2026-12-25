import { Component, Directive, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { Account } from './account';
import { SITE_LOOKS } from './data-sites';
import { Frame } from './frame';
import { domainOf } from './matching';
import type { Item, Place } from './model';
import { KINDS } from './names';

/** The address of a place: with a router this is your `routerLink`. */
export const hrefOf = ({ page, view, item, circle, send, part }: Place): string => `#/${[page, view, item ?? circle ?? send, part].filter(Boolean).join('/')}`;

/** A link to another place in the app. */
@Directive({ selector: 'a[oxPlace]', host: { '[attr.href]': 'href()', '(click)': 'go($event)' } })
export class PlaceLink {
  private readonly frame = inject(Frame);
  readonly oxPlace = input.required<Place>();
  protected readonly href = computed(() => hrefOf(this.oxPlace()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.frame.go(this.oxPlace());
  }
}

/** A small button with only an icon; the label says what it does. */
@Component({
  selector: 'ox-passwords-act',
  imports: [Button],
  template: `<p-button size="small" severity="secondary" [text]="true" [rounded]="true" [autofocus]="false" [icon]="icon()" [disabled]="disabled()" [ariaLabel]="label()" [title]="label()" (onClick)="press.emit($event)" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Act {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly press = output<MouseEvent>();
}

/** The picture of something you keep: the look of its site, the letters of its name, or the icon of its kind. */
@Component({
  selector: 'ox-passwords-picture',
  imports: [Avatar, OxNameColor],
  template: `
    @if (look(); as look) { <p-avatar class="site" [icon]="look.icon" [style.--hue]="'var(--p-' + look.hue + '-500)'" /> }
    @else if (letters()) { <p-avatar [label]="letters()" [oxNameColor]="item().name" /> }
    @else { <p-avatar [icon]="icon()" /> }
  `,
  styles: `
    :host { display: inline-flex; flex: none; --p-avatar-width: 2.25rem; --p-avatar-height: 2.25rem; --p-avatar-font-size: 0.875rem; --p-avatar-icon-size: 1rem; }
    :host(.small) { --p-avatar-width: 1.75rem; --p-avatar-height: 1.75rem; --p-avatar-font-size: 0.75rem; --p-avatar-icon-size: 0.875rem; }
    :host(.large) { --p-avatar-width: 3.25rem; --p-avatar-height: 3.25rem; --p-avatar-font-size: 1.25rem; --p-avatar-icon-size: 1.5rem; }
    .site { background: color-mix(in srgb, var(--hue) 18%, var(--p-content-background)); color: color-mix(in srgb, var(--hue) 65%, var(--p-text-color)); }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Picture {
  private readonly account = inject(Account);
  readonly item = input.required<Pick<Item, 'kind' | 'name' | 'sites'>>();
  private readonly onSite = computed(() => ['login', 'passkey'].includes(this.item().kind) && this.account.pictures());
  protected readonly look = computed(() => (this.onSite() ? SITE_LOOKS[domainOf(this.item().sites[0]?.address ?? '')] : undefined));
  protected readonly letters = computed(() => (this.onSite() ? this.item().name.split(/\s+/).filter((word) => /^[\p{L}\d]/u.test(word)).slice(0, 2).map((word) => word[0].toUpperCase()).join('') : ''));
  protected readonly icon = computed(() => KINDS[this.item().kind].icon);
}

/** Somebody you share with. */
@Component({
  selector: 'ox-passwords-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar decorative [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  readonly name = input.required<string>();
  readonly size = input<PersonAvatarSize>('normal');
}

/** A state in a word and a colour. */
@Component({ selector: 'ox-passwords-state', imports: [Tag], template: `<p-tag [severity]="$any(state().severity)" [value]="state().name" />`, styles: `:host { display: inline-flex; flex: none; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }` })
export class StateTag {
  readonly state = input.required<{ readonly name: string; readonly severity: string }>();
}
