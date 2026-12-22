import { Injectable } from '@angular/core';
import { NAME_COLOR_HUES, type NameColorHue } from './name-color-hue';
import { OxStyle } from 'optimus-ext/theme';
import { nameColorTokens } from './name-color-tokens';

/**
 * The CSS of `p-avatar[oxNameColor]`: each hue class sets `--ox-name-color` (also usable by a ring or a
 * cursor that should match), and the avatar gets a faint tint of it with an ink between the hue and the
 * text colour, so the initials keep their contrast in light and in dark.
 */
const style = `
  /* Two classes: the colours of p-avatar can load after this. */
  .p-avatar.ox-name-color { background: color-mix(in srgb, var(--ox-name-color) dt('oxnamecolor.tint'), transparent); color: color-mix(in srgb, var(--ox-name-color) dt('oxnamecolor.ink'), var(--p-text-color)); }
${NAME_COLOR_HUES.map((hue) => `  .ox-name-color-${hue} { --ox-name-color: dt('oxnamecolor.${hue}.color'); }`).join('\n')}
`;

const classes = {
  root: ({ instance }: { instance: { hue(): NameColorHue | null } }) => {
    const hue = instance.hue();
    return hue ? `ox-name-color ox-name-color-${hue}` : '';
  },
};

@Injectable()
export class NameColorStyle extends OxStyle {
  override name = 'oxnamecolor';
  override tokens = nameColorTokens;
  override style = style;
  override classes = classes;
}
