import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_ACCOUNT_MENU_IMPORTS } from './account-menu';

@Component({
  imports: [OX_ACCOUNT_MENU_IMPORTS],
  template: `
    <button type="button" id="elsewhere">Elsewhere</button>
    <ox-account-menu name="Robin de Vries" detail="Editor" [(open)]="open">
      <button type="button" oxAccountMenuItem label="Appearance" value="Dark" opens="dialog" (click)="chosen.push('appearance')"></button>
      <div oxAccountMenuRow><input type="checkbox" /></div>
      <div oxAccountMenuGroup><a oxAccountMenuItem href="#" label="Sign out" (click)="$event.preventDefault(); chosen.push('out')"></a></div>
    </ox-account-menu>
  `,
})
class Host {
  readonly open = signal(false);
  readonly chosen: string[] = [];
}

const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

async function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const button = el.querySelector('.ox-account-menu-button') as HTMLElement;
  const key = async (name: string) => {
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    await frame();
  };
  return { fixture, host: fixture.componentInstance, el, button, key, items: () => [...el.querySelectorAll<HTMLElement>('[role="menuitem"]')] };
}

describe('OxAccountMenu', () => {
  it('says whose it is and what it opens', async () => {
    const { fixture, host, el, button } = await render();
    expect(button.textContent?.trim()).toBe('Robin de Vries');
    expect(button.getAttribute('aria-label')).toBe('Account menu of Robin de Vries');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    host.open.set(true);
    await fixture.whenStable();
    expect(el.querySelector('[role="menu"]')?.textContent).toContain('Editor');
    expect(el.querySelector('[role="menuitem"]')?.getAttribute('aria-haspopup')).toBe('dialog');
    expect(el.querySelector('.ox-account-menu-value')?.textContent).toBe('Dark');
  });

  it('is walked with the arrow keys, and Escape gives the focus back', async () => {
    const { host, button, key, items } = await render();
    button.focus();
    await key('ArrowDown');
    expect(host.open()).toBe(true);
    expect(document.activeElement).toBe(items()[0]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(items()[1]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(items()[0]);
    await key('End');
    expect(document.activeElement).toBe(items()[1]);
    await key('Escape');
    expect(host.open()).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('closes on a choice and on a click elsewhere, not on a control in a row', async () => {
    const { fixture, host, el, items } = await render();
    host.open.set(true);
    await fixture.whenStable();
    (el.querySelector('input') as HTMLElement).click();
    expect(host.open()).toBe(true);
    items()[0].click();
    expect(host.chosen).toEqual(['appearance']);
    expect(host.open()).toBe(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    (el.querySelector('#elsewhere') as HTMLElement).click();
    expect(host.open()).toBe(false);
  });
});
