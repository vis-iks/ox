import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, type AppShellChrome, type AppShellContent } from 'optimus-ext/app-shell';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';

@Component({
  imports: [OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OX_APP_BAR_IMPORTS],
  template: `
    <ox-app-shell [(collapsed)]="collapsed" [(navOpen)]="navOpen" [chrome]="chrome()" [content]="content()" [phoneQuery]="phone()" [narrowQuery]="narrow()">
      <ox-nav-rail oxAppShellNav label="Apps"><a oxNavItem href="#a" label="Mail"></a><a oxNavItem href="#b" label="Calendar" active></a></ox-nav-rail>
      <ox-app-bar oxAppShellBar><h1 oxAppBarTitle>Calendar</h1></ox-app-bar>
      <p>Page</p>
    </ox-app-shell>
  `,
})
class Host {
  readonly collapsed = signal(false);
  readonly navOpen = signal(false);
  readonly chrome = signal<AppShellChrome>('full');
  readonly content = signal<AppShellContent>('column');
  readonly phone = signal('not all');
  readonly narrow = signal('not all');
}

const frames = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done))));

async function render(setup: (host: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, find: <T extends HTMLElement>(css: string) => el.querySelector<T>(css) as T };
}

describe('OxAppShell', () => {
  it('puts the drawer beside the bar, and the page in main', async () => {
    const { find } = await render();
    expect(find('main').textContent).toContain('Page');
    expect(find('.ox-app-shell-body > ox-app-bar')).not.toBeNull();
    expect(find('ox-nav-rail').getBoundingClientRect().right).toBeLessThanOrEqual(find('.ox-app-shell-body').getBoundingClientRect().left + 1);
    expect(find('.ox-app-bar-menu')).toBeNull();
  });

  it('folds the drawer to icons with its button, and keeps the names readable', async () => {
    const { fixture, host, find } = await render();
    find('.ox-nav-rail-toggle').click();
    await fixture.whenStable();
    expect(host.collapsed()).toBe(true);
    expect(find('ox-nav-rail').classList).toContain('ox-nav-rail-compact');
    expect(getComputedStyle(find('.ox-nav-item-label')).display).not.toBe('none');
    expect(find('a[oxNavItem]').title).toBe('Mail');
  });

  it('on a phone opens the drawer from the bar, with the focus on the current link and the page out of reach', async () => {
    const { fixture, host, el, find } = await render((h) => (h.phone.set('all'), h.narrow.set('all')));
    expect(getComputedStyle(find('ox-nav-rail')).visibility).toBe('hidden');
    find('.ox-app-bar-menu').click();
    await fixture.whenStable();
    await frames();
    expect(host.navOpen()).toBe(true);
    expect(find('.ox-app-shell-body').hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(el.querySelectorAll('a[oxNavItem]')[1]);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    await fixture.whenStable();
    await frames();
    expect(host.navOpen()).toBe(false);
    expect(document.activeElement).toBe(find('.ox-app-bar-menu'));
  });

  it('closes a phone drawer on the backdrop and on a link', async () => {
    const { fixture, host, find } = await render((h) => (h.phone.set('all'), h.navOpen.set(true)));
    find('.ox-app-shell-backdrop').click();
    expect(host.navOpen()).toBe(false);
    await fixture.whenStable();
    host.navOpen.set(true);
    await fixture.whenStable();
    find('a[oxNavItem]').addEventListener('click', (event) => event.preventDefault());
    find('a[oxNavItem]').click();
    expect(host.navOpen()).toBe(false);
  });

  it('fades or leaves out the frame, and lets a page fill the window', async () => {
    const { fixture, host, find } = await render((h) => h.chrome.set('none'));
    expect(getComputedStyle(find('ox-nav-rail')).display).toBe('none');
    expect(getComputedStyle(find('ox-app-bar')).display).toBe('none');
    host.chrome.set('quiet');
    host.content.set('bleed');
    await fixture.whenStable();
    expect(find('ox-app-shell').classList).toContain('ox-app-shell-quiet');
    expect(getComputedStyle(find('main')).padding).toBe('0px');
    expect(Math.round(find('.ox-app-shell-body').getBoundingClientRect().height)).toBe(window.innerHeight);
  });
});
