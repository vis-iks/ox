import { TitleCasePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxSettingRow, OxSettingsItemTemplate, OxSettingsLayout, type OxSettingsGroup } from 'optimus-ext/settings-layout';

const GROUPS: readonly OxSettingsGroup[] = [
  { label: 'Account', items: [{ id: 'profile', label: 'Profile', icon: 'pi pi-user' }, { id: 'security', label: 'Security', icon: 'pi pi-lock' }] },
  { label: 'Workspace', items: [{ id: 'members', label: 'Members', icon: 'pi pi-users' }, { id: 'billing', label: 'Billing', icon: 'pi pi-credit-card' }] },
];

/**
 * Two-way sections
 * Sections without an `href` are buttons and `[(active)]` is the shown one. The header stays while the body scrolls.
 */
@Component({
  selector: 'ox-demo-settings-layout-basic',
  imports: [OxSettingsLayout, OxSettingRow, InputText, Select, FormsModule, TitleCasePipe],
  template: `
    <div style="display: flex; flex-direction: column; height: 22rem">
      <ox-settings-layout [groups]="groups" [(active)]="section" label="Settings">
        <h2 oxSettingsHeader style="margin: 0; font-size: 1rem">{{ section() | titlecase }}</h2>
        <ox-setting-row heading="Display name" description="Shown to your team."><input pInputText style="width: 100%" value="Ada Lovelace" aria-label="Display name" /></ox-setting-row>
        <ox-setting-row heading="Email" description="Used for sign-in and notices."><input pInputText style="width: 100%" value="ada@example.test" aria-label="Email" /></ox-setting-row>
        <ox-setting-row heading="Language"><p-select [options]="['English', 'Nederlands']" ngModel="English" [fluid]="true" ariaLabel="Language" /></ox-setting-row>
        <ox-setting-row heading="Time zone" description="Days start here."><input pInputText style="width: 100%" value="Europe/Amsterdam" aria-label="Time zone" /></ox-setting-row>
        <ox-setting-row heading="Theme" description="Follows your system by default."><p-select [options]="['System', 'Light', 'Dark']" ngModel="System" [fluid]="true" ariaLabel="Theme" /></ox-setting-row>
        <ox-setting-row heading="Density"><p-select [options]="['Comfortable', 'Compact']" ngModel="Comfortable" [fluid]="true" ariaLabel="Density" /></ox-setting-row>
      </ox-settings-layout>
    </div>
  `,
})
export class SettingsLayoutBasicDemo {
  readonly groups = GROUPS;
  readonly section = signal<string | null>('profile');
}

/**
 * Links
 * With an `href` on each section the navigation is real links: they open in a new tab, and `onSelect` lets an app route a plain click.
 */
@Component({
  selector: 'ox-demo-settings-layout-links',
  imports: [OxSettingsLayout, OxSettingRow, InputText, TitleCasePipe],
  template: `
    <div style="display: flex; flex-direction: column; height: 14rem">
      <ox-settings-layout [groups]="groups" [active]="section()" label="Settings" (onSelect)="pick($event.item.id, $event.originalEvent)">
        <h2 oxSettingsHeader style="margin: 0; font-size: 1rem">{{ section() | titlecase }}</h2>
        <ox-setting-row heading="Seats" description="Billed monthly."><input pInputText style="width: 100%" value="12" aria-label="Seats" /></ox-setting-row>
      </ox-settings-layout>
    </div>
  `,
})
export class SettingsLayoutLinksDemo {
  readonly groups: readonly OxSettingsGroup[] = GROUPS.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item, href: `#/settings?section=${item.id}` })) }));
  readonly section = signal<string | null>('members');
  protected pick(id: string, event: Event): void {
    event.preventDefault();
    this.section.set(id);
  }
}

/**
 * Items
 * `oxSettingsItem` draws what is inside a navigation item; the link or button around it stays.
 */
@Component({
  selector: 'ox-demo-settings-layout-items',
  imports: [OxSettingsLayout, OxSettingsItemTemplate],
  template: `
    <div style="display: flex; flex-direction: column; height: 10rem">
      <ox-settings-layout [groups]="groups" label="Settings">
        <ng-template oxSettingsItem let-item let-active="active"><i [class]="item.icon" aria-hidden="true"></i><span style="flex: 1">{{ item.label }}</span>@if (active) { <small>open</small> }</ng-template>
        <h2 oxSettingsHeader style="margin: 0; font-size: 1rem">Profile</h2>
      </ox-settings-layout>
    </div>
  `,
})
export class SettingsLayoutItemsDemo {
  readonly groups = GROUPS.slice(0, 1);
}
