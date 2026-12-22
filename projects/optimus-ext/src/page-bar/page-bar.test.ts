import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_PAGE_BAR_IMPORTS, type PageToolbarNarrow } from './page-bar';

@Component({
  imports: [OX_PAGE_BAR_IMPORTS],
  template: `
    <div style="width: 900px">
      <header oxPaneBar class="mine">
        <i oxBarIcon class="pi pi-truck" aria-hidden="true"></i>
        <h3 oxBarTitle>{{ title() }}</h3>
        <span oxBarCount>12</span>
        <div oxBarActions><button type="button">Add</button><button type="button">More</button></div>
      </header>
      <div oxPageToolbar [narrow]="narrow()">
        <input oxBarSearch type="search" aria-label="Search" />
        <button type="button">Filter</button>
        <span oxBarSpacer></span>
        <span #place oxBarSlot></span>
        <button type="button" id="last">Sort</button>
      </div>
    </div>
  `,
})
class Host {
  readonly title = signal('Suppliers');
  readonly narrow = signal<PageToolbarNarrow>('scroll');
}

async function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const find = (selector: string) => el.querySelector<HTMLElement>(selector)!;
  return { fixture, host: fixture.componentInstance, find, pane: find('[oxPaneBar]'), toolbar: find('[oxPageToolbar]') };
}

/** Whether the test window is a phone's width, where the toolbar is one scrolling row. */
const phone = matchMedia('(max-width: 48rem)').matches;

describe('oxPaneBar and oxPageToolbar', () => {
  it('styles elements of your own, beside their own classes, on a page of any kind', async () => {
    const { pane, toolbar } = await render();
    expect([...pane.classList]).toEqual(expect.arrayContaining(['mine', 'ox-pane-bar']));
    expect(getComputedStyle(pane).display).toBe('flex');
    expect(pane.getBoundingClientRect().height).toBeGreaterThanOrEqual(40);
    expect(toolbar.getBoundingClientRect().height).toBeGreaterThanOrEqual(51);
    expect(pane.getAttribute('role')).toBeNull();
  });

  it('gives a title one size at any level and cuts a long one', async () => {
    const { host, fixture, find, pane } = await render();
    const title = find('[oxBarTitle]');
    expect(getComputedStyle(title).fontSize).toBe('15px');
    expect(getComputedStyle(title).margin).toBe('0px');
    const height = pane.getBoundingClientRect().height;
    host.title.set('A very long name '.repeat(30));
    await fixture.whenStable();
    expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
    expect(title.getBoundingClientRect().height).toBeLessThan(height);
  });

  it('puts the actions, and what follows a spacer, at the end', async () => {
    const { find, pane, toolbar } = await render();
    const end = (element: HTMLElement) => element.getBoundingClientRect().right;
    expect(Math.round(end(pane) - end(find('[oxBarActions]')))).toBe(12);
    if (!phone) expect(Math.round(end(toolbar) - end(find('#last')))).toBe(16);
  });

  it('shows a slot only while something is in it', async () => {
    const { find } = await render();
    const slot = find('[oxBarSlot]');
    expect(getComputedStyle(slot).display).toBe('none');
    slot.append(document.createElement('b'));
    expect(getComputedStyle(slot).display).toBe('flex');
  });

  it('is one scrolling row on a phone, or wraps', async () => {
    const { host, fixture, toolbar } = await render();
    expect(toolbar.classList).toContain('ox-page-toolbar-scroll');
    expect(getComputedStyle(toolbar).flexWrap).toBe(phone ? 'nowrap' : 'wrap');
    host.narrow.set('wrap');
    await fixture.whenStable();
    expect(toolbar.classList).not.toContain('ox-page-toolbar-scroll');
    expect(getComputedStyle(toolbar).flexWrap).toBe('wrap');
  });
});
