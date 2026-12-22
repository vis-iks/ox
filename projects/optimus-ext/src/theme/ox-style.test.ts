import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { definePreset, Theme, usePreset } from '@openng/optimus-ui-themes';
import type { Preset } from '@openng/optimus-ui-themes/types';
import Aura from '@openng/optimus-ui-themes/aura';
import Lara from '@openng/optimus-ui-themes/lara';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxKbd } from 'optimus-ext/kbd';
import { OxKpi } from 'optimus-ext/kpi';
import { OxNameColor } from 'optimus-ext/name-color';
import { kbdTokens } from '../kbd/kbd-tokens';

@Component({ selector: 'ox-style-host', imports: [OxKbd], template: `<ox-kbd [keys]="['K']" />` })
class Host {}

@Component({
  selector: 'ox-order-host',
  imports: [Avatar, OxCopyField, OxKpi, OxNameColor],
  template: `
    <ox-kpi label="Passengers" value="3" [trend]="[1, 2, 3]" />
    <ox-copy-field value="x" ariaLabel="x" />
    <p-avatar label="AL" [oxNameColor]="'Ada Lovelace'" />
  `,
})
class OrderHost {}

/** The kbd component's variables on the page, as one string. */
const variables = (): string => [...document.head.querySelectorAll('style')].map((style) => style.textContent ?? '').filter((css) => css.includes('--p-oxkbd-')).join('\n');
const render = async (preset: object): Promise<void> => {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset } })] });
  await TestBed.createComponent(Host).whenStable();
};

describe('OxStyle', () => {
  it('brings the component its tokens on a plain preset, and leaves that preset as it was', async () => {
    await render(Aura);
    expect(variables()).toContain('--p-oxkbd-');
    expect((Aura as { components: object }).components).not.toHaveProperty('oxkbd');
  });

  it('keeps what the preset says about the component', async () => {
    const [group, token] = Object.entries(kbdTokens).flatMap(([key, value]) => Object.keys(value).map((name) => [key, name]))[0];
    await render(definePreset(Aura, { components: { oxkbd: { [group]: { [token]: '123px' } } } } as Preset));
    expect(variables()).toContain('123px');
    const own = (Theme.theme as { preset: { components: Record<string, object> } }).preset.components['oxkbd'];
    expect(Object.keys(own)).toEqual(Object.keys(kbdTokens));
  });

  it('looks the same whichever component loads its style first', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(OrderHost);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const look = () =>
      ['.ox-kpi-trend', '.ox-copy-field-input', '.ox-name-color'].map((part) => {
        const { width, paddingRight, backgroundColor } = getComputedStyle(host.querySelector(part) as Element);
        return { part, width, paddingRight, backgroundColor };
      });
    const before = look();
    const styles = [...document.head.querySelectorAll('style[data-optimus-style-id$="-style"]')];
    document.head.append(...[...styles].reverse());
    const after = look();
    document.head.append(...styles);
    expect(after).toEqual(before);
  });

  it('brings them again after a change of preset', async () => {
    await render(Aura);
    usePreset(Lara);
    expect(variables()).toContain('--p-oxkbd-');
    expect((Theme.theme as { preset: { components: object } }).preset.components).toHaveProperty('oxkbd');
  });
});
