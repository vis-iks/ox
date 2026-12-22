import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { NAV_RAIL_TRANSLATION_KEYS, OX_NAV_RAIL_IMPORTS } from './nav-rail';

@Component({
  imports: [OX_NAV_RAIL_IMPORTS],
  template: `
    <ox-nav-rail [drawerMode]="drawer()" [(open)]="open" [(collapsed)]="collapsed">
      <a oxNavRailBrand href="#"><b>N</b><span class="ox-nav-rail-hide">Northstar</span></a>
      <a oxNavItem href="#mail" class="mine" icon="pi pi-inbox" label="Mail" [badge]="unread()" badgeLabel="12 unread" active></a>
      <button type="button" oxNavItem label="Add"><i oxNavItemIcon class="own"></i></button>
    </ox-nav-rail>
  `,
})
class Host {
  readonly drawer = signal(false);
  readonly open = signal(false);
  readonly collapsed = signal(false);
  readonly unread = signal<number | null>(12);
}

async function render() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, el, mail: el.querySelector('a[oxNavItem]') as HTMLElement };
}

describe('OxNavRail', () => {
  it('lists links on your own elements, the current one marked', async () => {
    const { el, mail } = await render();
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Apps');
    expect(mail.getAttribute('aria-current')).toBe('page');
    expect(mail.classList).toContain('mine');
    expect(mail.querySelector('.pi-inbox')).not.toBeNull();
    expect(el.querySelector('button[oxNavItem] .own')).not.toBeNull();
    expect(el.querySelector('button[oxNavItem]')?.hasAttribute('aria-current')).toBe(false);
  });

  it('says what the badge means, and shows none at zero', async () => {
    const { fixture, host, mail } = await render();
    expect(mail.querySelector('.ox-nav-item-badge')?.getAttribute('aria-hidden')).toBe('true');
    expect(mail.querySelector('.ox-nav-item-spoken')?.textContent).toBe('12 unread');
    host.unread.set(0);
    await fixture.whenStable();
    expect(mail.querySelector('.ox-nav-item-badge')).toBeNull();
  });

  it('works without a frame: folds and opens by its own inputs', async () => {
    const { fixture, host, el, mail } = await render();
    (el.querySelector('.ox-nav-rail-toggle') as HTMLElement | null)?.click();
    host.drawer.set(true);
    host.open.set(true);
    await fixture.whenStable();
    expect(el.querySelector('ox-nav-rail')?.classList).toContain('ox-nav-rail-open');
    expect(el.querySelector('.ox-nav-rail-toggle')).toBeNull();
    mail.addEventListener('click', (event) => event.preventDefault());
    mail.click();
    expect(host.open()).toBe(false);
  });

  it("takes its texts from Optimus's translation", async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    TestBed.inject(Optimus).setTranslation({ aria: { [NAV_RAIL_TRANSLATION_KEYS.label]: 'Toepassingen' } } as never);
    expect((await render()).el.querySelector('nav')?.getAttribute('aria-label')).toBe('Toepassingen');
  });
});
