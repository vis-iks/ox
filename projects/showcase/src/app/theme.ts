import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { Optimus } from '@openng/optimus-ui/config';
import { definePreset } from '@openng/optimus-ui-themes';
import type { Preset } from '@openng/optimus-ui-themes/types';

const DARK_KEY = 'ox-showcase-dark';
const LOOK_KEY = 'ox-showcase-theme';
/** A stage shows a component in a frame of its own, whose light or dark is the stage's and not the site's. */
const IN_FRAME = location.href.startsWith(new URL('frame/', document.baseURI).href);

/** Optimus's own presets. */
export const PRESETS = ['Aura', 'Material', 'Lara', 'Nora'] as const;
export const PRIMARIES = ['emerald', 'green', 'lime', 'yellow', 'amber', 'orange', 'red', 'rose', 'pink', 'fuchsia', 'purple', 'violet', 'indigo', 'blue', 'sky', 'cyan', 'teal'] as const;
export const SURFACES = ['slate', 'gray', 'zinc', 'neutral', 'stone'] as const;

export interface Look {
  readonly preset: (typeof PRESETS)[number];
  readonly primary: (typeof PRIMARIES)[number];
  /** `null` is the preset's own: slate in light, zinc in dark. */
  readonly surface: (typeof SURFACES)[number] | null;
}
export const FIRST_LOOK: Look = { preset: 'Aura', primary: 'emerald', surface: null };

const LOAD: Readonly<Record<Look['preset'], () => Promise<{ default: Preset }>>> = {
  Aura: () => import('@openng/optimus-ui-themes/aura'),
  Material: () => import('@openng/optimus-ui-themes/material'),
  Lara: () => import('@openng/optimus-ui-themes/lara'),
  Nora: () => import('@openng/optimus-ui-themes/nora'),
};
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const shades = (color: string): Record<number, string> => Object.fromEntries(SHADES.map((shade) => [shade, `{${color}.${shade}}`]));

/** What was saved, as far as it still exists. */
function readLook(text: string | null): Look {
  try {
    const saved = JSON.parse(text ?? '{}') as Partial<Look>;
    return {
      preset: PRESETS.find((one) => one === saved.preset) ?? FIRST_LOOK.preset,
      primary: PRIMARIES.find((one) => one === saved.primary) ?? FIRST_LOOK.primary,
      surface: SURFACES.find((one) => one === saved.surface) ?? null,
    };
  } catch {
    return FIRST_LOOK;
  }
}

const startDark = (): boolean => {
  if (IN_FRAME) return new URLSearchParams(location.search).get('dark') === 'true';
  const saved = localStorage.getItem(DARK_KEY);
  return saved === null ? matchMedia('(prefers-color-scheme: dark)').matches : saved === 'true';
};

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly optimus = inject(Optimus);
  readonly dark = signal(startDark());
  readonly look = signal(readLook(localStorage.getItem(LOOK_KEY)));

  constructor() {
    effect(() => document.documentElement.classList.toggle('app-dark', this.dark()));
    effect(() => {
      if (!IN_FRAME) localStorage.setItem(DARK_KEY, String(this.dark()));
    });
    // Told to the other pages of the site only: this is how the frames follow the site's theme.
    const follow = (event: StorageEvent): void => {
      if (event.key === LOOK_KEY) void this.show(readLook(event.newValue));
    };
    addEventListener('storage', follow);
    inject(DestroyRef).onDestroy(() => removeEventListener('storage', follow));
  }

  /** Before the first page is drawn: the saved theme, when it is not the one the site starts with. */
  async start(): Promise<void> {
    const look = this.look();
    if (JSON.stringify(look) !== JSON.stringify(FIRST_LOOK)) await this.show(look);
  }

  async set(change: Partial<Look>): Promise<void> {
    const look = { ...this.look(), ...change };
    localStorage.setItem(LOOK_KEY, JSON.stringify(look));
    await this.show(look);
  }

  private async show(look: Look): Promise<void> {
    this.look.set(look);
    const { default: base } = await LOAD[look.preset]();
    // A later choice was faster to load.
    if (this.look() !== look) return;
    const surface = look.surface && { surface: { 0: '#ffffff', ...shades(look.surface) } };
    const preset = definePreset(base, { semantic: { primary: shades(look.primary), ...(surface && { colorScheme: { light: surface, dark: surface } }) } } as Preset);
    this.optimus.setThemeConfig({ theme: { preset, options: { darkModeSelector: '.app-dark' } } });
  }
}
