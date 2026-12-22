import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxAppBarButton } from 'optimus-ext/app-bar';
import { OxSwatches } from 'optimus-ext/swatches';
import { FIRST_LOOK, PRESETS, PRIMARIES, SURFACES, Theme, type Look } from './theme';

const named = (value: string, color: string) => ({ value, color, label: value.charAt(0).toUpperCase() + value.slice(1) });

/** The menu in the bar that changes the theme of the whole site, the examples in it included. */
@Component({
  selector: 'sc-theme-menu',
  imports: [Button, FormsModule, OxAppBarButton, OxSwatches, Popover, SelectButton],
  template: `
    <button type="button" oxAppBarButton icon="pi pi-palette" aria-label="Theme" aria-haspopup="dialog" (click)="menu.toggle($event)"></button>
    <p-popover #menu ariaLabel="Theme" styleClass="nx-menu">
      <div class="menu">
        <h2 id="sc-theme-preset">Theme</h2>
        <p-selectbutton size="small" [options]="presets" [allowEmpty]="false" ariaLabelledBy="sc-theme-preset" [ngModel]="look().preset" (ngModelChange)="set({ preset: $event })" />
        <h2 id="sc-theme-primary">Primary</h2>
        <ox-swatches [options]="primaries" ariaLabelledBy="sc-theme-primary" [ngModel]="look().primary" (ngModelChange)="set({ primary: $event })" />
        <h2 id="sc-theme-surface">Surface</h2>
        <ox-swatches [options]="surfaces" ariaLabelledBy="sc-theme-surface" [ngModel]="look().surface ?? 'default'" (ngModelChange)="set({ surface: $event === 'default' ? null : $event })" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" label="Reset" [disabled]="untouched()" (onClick)="set(first)" />
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: flex; align-items: center; }
    /* Takes no place in the bar. */
    p-popover { position: absolute; }
    .menu { display: grid; justify-items: start; gap: 0.5rem; width: 17.5rem; max-width: 100%; }
    h2 { margin: 0.5rem 0 0; font-size: 0.8125rem; font-weight: 600; }
    h2:first-child { margin-top: 0; }
    ox-swatches { max-width: 16rem; }
    p-button { margin: 0.25rem 0 0 -0.5rem; }
  `,
})
export class ThemeMenu {
  private readonly theme = inject(Theme);
  protected readonly look = this.theme.look;
  protected readonly first = FIRST_LOOK;
  protected readonly presets = [...PRESETS];
  protected readonly primaries = PRIMARIES.map((name) => named(name, `var(--p-${name}-500)`));
  protected readonly surfaces = [
    { value: 'default', label: 'Default', color: 'linear-gradient(135deg, var(--p-slate-300) 50%, var(--p-zinc-700) 50%)' },
    ...SURFACES.map((name) => named(name, `var(--p-${name}-500)`)),
  ];
  protected readonly untouched = computed(() => JSON.stringify(this.look()) === JSON.stringify(FIRST_LOOK));

  protected set(change: Partial<Look>): void {
    void this.theme.set(change);
  }
}
