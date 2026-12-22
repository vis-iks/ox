import { Directive, InjectionToken, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { nameColorHue, type NameColorHue } from './name-color-hue';
import { NameColorStyle } from './name-color-style';

const NAME_COLOR_INSTANCE = new InjectionToken<OxNameColor>('NAME_COLOR_INSTANCE');

/**
 * A colour a name always maps to, for an avatar with a label: the same name gets the same hue from the
 * theme's palette, in light and dark and under every preset, so a person keeps their colour across
 * pages. Without a name (or with an empty one) the avatar keeps its own colours.
 *
 * ```html
 * <p-avatar label="AL" shape="circle" [oxNameColor]="'Ada Lovelace'" />
 * ```
 *
 * Reads `--ox-name-color` from the element for anything that should match (a ring, a cursor).
 */
@Directive({
  selector: 'p-avatar[oxNameColor]',
  providers: [NameColorStyle, { provide: NAME_COLOR_INSTANCE, useExisting: OxNameColor }, { provide: PARENT_INSTANCE, useExisting: OxNameColor }],
  host: { '[class]': "cx('root')" },
})
export class OxNameColor extends BaseComponent {
  componentName = 'OxNameColor';
  _componentStyle = inject(NameColorStyle);
  /** The Optimus avatar this decorates; the directive needs nothing private from it. */
  readonly avatar = inject(Avatar, { self: true });

  /** What the colour is picked from: a person's name, an id. */
  readonly oxNameColor = input<string | null | undefined>(null);

  readonly hue = computed<NameColorHue | null>(() => {
    const name = this.oxNameColor();
    return name ? nameColorHue(name) : null;
  });
}
