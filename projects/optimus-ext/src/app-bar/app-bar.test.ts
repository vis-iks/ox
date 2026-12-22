import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { APP_SHELL } from 'optimus-ext/app-shell';
import { OX_APP_BAR_IMPORTS } from './app-bar';
import { ONE_ROW, edgeFades, nextRows, scrollToShow } from './app-bar-model';

@Component({
  imports: [OX_APP_BAR_IMPORTS],
  // A wide desktop whatever window the test runs in.
  providers: [{ provide: APP_SHELL, useFactory: () => ({ collapsed: signal(false), navOpen: signal(false), phone: signal(false), narrow: signal(false) }) }],
  template: `
    <ox-app-bar [phone]="phone()" [menuButton]="false" [style.width.px]="width()">
      <div oxAppBarTitle><h1>Mail</h1></div>
      @if (tabs().length) {
        <nav oxAppBarTabs>
          @for (tab of tabs(); track tab) {
            <a href="#" [class.active]="tab === current()">{{ tab }}</a>
          }
        </nav>
      }
      <div oxAppBarActions><button type="button">New</button></div>
      <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="unread()" aria-label="Notifications"></button>
    </ox-app-bar>
  `,
})
class Host {
  readonly phone = signal(false);
  readonly width = signal(900);
  readonly tabs = signal<readonly string[]>(['Inbox', 'Sent']);
  readonly current = signal('Inbox');
  readonly unread = signal(0);
}

const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 150));

async function render(setup: (host: Host) => void = () => undefined) {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  setup(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  await settle();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, bar: el.querySelector('ox-app-bar') as HTMLElement };
}
const MANY = ['Everyone', 'Departments', 'Roles', 'Access requests', 'Invitations', 'Settings'];

describe('the bar model', () => {
  it('fades only an edge with more past it', () => {
    expect(edgeFades(0, 100, 100)).toEqual({ start: 0, end: 0 });
    expect(edgeFades(0, 100, 300)).toEqual({ start: 0, end: 20 });
    expect(edgeFades(200, 100, 300)).toEqual({ start: 20, end: 0 });
  });

  it('scrolls just enough to show the current tab', () => {
    const row = { scrollLeft: 50, clientWidth: 100 };
    expect(scrollToShow({ left: 80, right: 120 }, row)).toBe(50);
    expect(scrollToShow({ left: 10, right: 40 }, row)).toBe(0);
    expect(scrollToShow({ left: 200, right: 240 }, row)).toBe(160);
  });

  it('goes to two rows when tabs are cut off, and back only once the window grew by what was short', () => {
    const two = nextRows(ONE_ROW, 60, 1000);
    expect(two).toEqual({ stacked: true, fitsFrom: 1060 });
    expect(nextRows(two, 0, 1059)).toBe(two);
    expect(nextRows(two, 0, 1060)).toBe(ONE_ROW);
    expect(nextRows(ONE_ROW, 0, 1000)).toBe(ONE_ROW);
  });
});

describe('OxAppBar', () => {
  it('keeps tabs that fit on one row', async () => {
    const { bar } = await render();
    expect(bar.classList).not.toContain('ox-app-bar-stacked');
    expect(bar.offsetHeight).toBe(64);
  });

  it('gives tabs that do not fit a row of their own', async () => {
    const { bar } = await render((h) => (h.width.set(420), h.tabs.set(MANY)));
    expect(bar.classList).toContain('ox-app-bar-stacked');
    const strip = bar.querySelector('.ox-app-bar-tabs') as HTMLElement;
    expect(strip.getBoundingClientRect().top).toBeGreaterThanOrEqual((bar.querySelector('h1') as HTMLElement).getBoundingClientRect().bottom);
  });

  it('goes back to one row for another page without tabs', async () => {
    const { fixture, host, bar } = await render((h) => (h.width.set(420), h.tabs.set(MANY)));
    host.tabs.set([]);
    await fixture.whenStable();
    await settle();
    expect(bar.classList).not.toContain('ox-app-bar-stacked');
  });

  it('on a phone gives the title its place to the tabs, but keeps it for screen readers', async () => {
    const { bar } = await render((h) => h.phone.set(true));
    const title = bar.querySelector('.ox-app-bar-title') as HTMLElement;
    expect(title.offsetWidth).toBe(1);
    expect(getComputedStyle(title).display).not.toBe('none');
    expect(bar.querySelector('.ox-app-bar-menu')).toBeNull();
  });

  it('shows a count on its button, and none at zero', async () => {
    const { fixture, host, bar } = await render();
    expect(bar.querySelector('.ox-app-bar-button-badge')).toBeNull();
    host.unread.set(4);
    await fixture.whenStable();
    expect(bar.querySelector('.ox-app-bar-button-badge')?.textContent).toBe('4');
  });
});
