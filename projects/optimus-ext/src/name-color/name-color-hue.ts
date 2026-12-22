/** The six palette hues a name maps to; each is a key of the `oxnamecolor` tokens and a `--p-<hue>-500` variable. */
export const NAME_COLOR_HUES = ['blue', 'green', 'amber', 'pink', 'violet', 'cyan'] as const;
export type NameColorHue = (typeof NAME_COLOR_HUES)[number];

/** The same name always gets the same hue (a 31-multiplier string hash, so the colour never changes between releases). */
export function nameColorHue(name: string): NameColorHue {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return NAME_COLOR_HUES[hash % NAME_COLOR_HUES.length];
}
