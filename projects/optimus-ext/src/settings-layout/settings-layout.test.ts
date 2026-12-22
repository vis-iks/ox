import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxSettingRow, OxSettingsItemTemplate, OxSettingsLayout, type OxSettingsSelectEvent } from './settings-layout';
import { type OxSettingsGroup, currentSettingsSection, isPlainClick } from './settings-layout-model';

const GROUPS: readonly OxSettingsGroup[] = [
  { label: 'Account', items: [{ id: 'profile', label: 'Profile', icon: 'pi pi-user' }, { id: 'security', label: 'Security' }] },
  { items: [{ id: 'billing', label: 'Billing' }] },
];
const LINKED: readonly OxSettingsGroup[] = GROUPS.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item, href: `#/settings?section=${item.id}` })) }));

describe('settings layout model', () => {
  it('shows the active section, or the first when it is not one', () => {
    expect(currentSettingsSection(GROUPS, 'billing')).toBe('billing');
    expect(currentSettingsSection(GROUPS, 'nope')).toBe('profile');
    expect(currentSettingsSection(GROUPS, null)).toBe('profile');
    expect(currentSettingsSection([], 'a')).toBeNull();
  });

  it('takes a plain click and leaves a modified one to the browser', () => {
    expect(isPlainClick(new MouseEvent('click'))).toBe(true);
    expect(isPlainClick(new MouseEvent('click', { ctrlKey: true }))).toBe(false);
    expect(isPlainClick(new MouseEvent('click', { button: 1 }))).toBe(false);
  });
});

@Component({
  imports: [OxSettingsLayout, OxSettingRow],
  template: `
    <div style="display: flex; flex-direction: column; height: 24rem; width: 60rem">
      <ox-settings-layout [groups]="groups()" [(active)]="section" label="Settings" (onSelect)="selects.push($event)">
        <h2 oxSettingsHeader>{{ section() }}</h2>
        <ox-setting-row heading="Name" description="Shown to the team"><input id="name" /></ox-setting-row>
      </ox-settings-layout>
    </div>
  `,
})
class Host {
  readonly groups = signal<readonly OxSettingsGroup[]>(GROUPS);
  readonly section = signal<string | null>('security');
  readonly selects: OxSettingsSelectEvent[] = [];
}

@Component({
  imports: [OxSettingsLayout, OxSettingsItemTemplate],
  template: `
    <ox-settings-layout [groups]="groups" label="Settings">
      <ng-template oxSettingsItem let-item let-active="active"><em>{{ item.label }}{{ active ? '*' : '' }}</em></ng-template>
    </ox-settings-layout>
  `,
})
class SlotHost {
  readonly groups = GROUPS;
}

@Component({
  imports: [OxSettingsLayout],
  template: `<div style="display: flex; flex-direction: column; height: 20rem" [style.width]="width()"><ox-settings-layout [groups]="groups" label="Settings" /></div>`,
})
class WidthHost {
  readonly groups = GROUPS;
  readonly width = signal('60rem');
}

describe('OxSettingsLayout', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, host: fixture.componentInstance, root, item: (id: string) => root.querySelector<HTMLElement>(`[data-section="${id}"]`)! };
  };

  it('draws a navigation of grouped sections with the active one marked, and its header beside it', async () => {
    const { root, item } = await setup();
    expect(root.querySelector('nav')?.getAttribute('aria-label')).toBe('Settings');
    expect([...root.querySelectorAll('[data-section]')].map((element) => element.textContent?.trim())).toEqual(['Profile', 'Security', 'Billing']);
    expect(root.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Account');
    expect(item('security').getAttribute('aria-current')).toBe('true');
    expect(item('profile').getAttribute('aria-current')).toBeNull();
    expect(root.querySelector('.ox-settings-layout-header h2')?.textContent).toBe('security');
    expect(root.querySelector('.ox-settings-layout-body .ox-setting-row-title')?.textContent).toBe('Name');
    expect(root.querySelector('.ox-setting-row-description')?.textContent).toBe('Shown to the team');
  });

  it('works as plain two-way buttons without addresses', async () => {
    const { fixture, host, item } = await setup();
    expect(item('billing').tagName).toBe('BUTTON');
    item('billing').click();
    await fixture.whenStable();
    expect(host.section()).toBe('billing');
    expect(item('billing').getAttribute('aria-current')).toBe('true');
    expect(host.selects.map((select) => [select.item.id, select.href])).toEqual([['billing', null]]);
  });

  it('makes sections with an address links, reports a plain click and leaves a modified one alone', async () => {
    const { fixture, host, item } = await setup();
    host.groups.set(LINKED);
    await fixture.whenStable();
    const link = item('profile');
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('#/settings?section=profile');
    expect(link.getAttribute('aria-current')).toBeNull();
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
    expect(host.selects).toHaveLength(0);
    link.click();
    await fixture.whenStable();
    expect(host.selects.map((select) => select.href)).toEqual(['#/settings?section=profile']);
    expect(host.section()).toBe('profile');
    expect(item('profile').getAttribute('aria-current')).toBe('page');
  });

  it('shows the first section when active is not one of them', async () => {
    const { fixture, host, item } = await setup();
    host.section.set('gone');
    await fixture.whenStable();
    expect(item('profile').getAttribute('aria-current')).toBe('true');
  });

  it('lets a template draw the items', async () => {
    const fixture = TestBed.createComponent(SlotHost);
    await fixture.whenStable();
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('[data-section] em')].map((element) => element.textContent)).toEqual(['Profile*', 'Security', 'Billing']);
  });

  it('keeps the header while the body scrolls, and stacks by its own width, not the window', async () => {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(WidthHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const box = root.querySelector<HTMLElement>('.ox-settings-layout-box')!;
    expect(getComputedStyle(box).gridTemplateColumns.split(' ')).toHaveLength(2);
    fixture.componentInstance.width.set('30rem');
    await fixture.whenStable();
    expect(getComputedStyle(box).gridTemplateColumns.split(' ')).toHaveLength(1);
    expect(getComputedStyle(root.querySelector('.ox-settings-layout-body')!).overflowY).toBe('auto');
  });
});
