import { definePreset, Theme } from '@openng/optimus-ui-themes';
import { BaseStyle } from '@openng/optimus-ui/base';

type Components = Record<string, object | undefined>;

/**
 * The style of an extension component: an Optimus `BaseStyle` that brings its own design tokens.
 * Optimus asks a style for its component's CSS variables when the first one is drawn and again after
 * a change of preset. Optimus's own tokens are in the preset by then; these are added at that moment,
 * under what the preset says about the component, so a component works on any preset as it is, its
 * tokens are downloaded with it, and `components.ox…` in your preset still wins.
 */
export class OxStyle extends BaseStyle {
  /** The component's default tokens (`<name>-tokens.ts`). */
  tokens: object | undefined;

  override getComponentTheme = (params?: unknown): unknown => {
    this.addTokens();
    return Theme.getComponent(this.name, params);
  };

  private addTokens(): void {
    const name = this.name as string;
    const theme = Theme.theme as { preset?: { components?: Components } } | undefined;
    const own = theme?.preset?.components?.[name];
    if (!theme?.preset || !this.tokens || (own && completed.has(own))) return;
    const merged = (definePreset({ components: { [name]: this.tokens } }, { components: { [name]: own ?? {} } }) as { components: Components }).components[name] as object;
    completed.add(merged);
    // A new object: the preset may be a constant the app shares with others.
    theme.preset = { ...theme.preset, components: { ...theme.preset.components, [name]: merged } };
  }
}

/** Token sets that already hold a component's defaults. */
const completed = new WeakSet<object>();
