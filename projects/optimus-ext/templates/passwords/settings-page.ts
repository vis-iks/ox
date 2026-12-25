import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { type OxSettingsGroup, OX_SETTINGS_LAYOUT_IMPORTS } from 'optimus-ext/settings-layout';
import { Account } from './account';
import { Frame } from './frame';
import { LOOK } from './look';
import { MATCHES } from './names';
import { SettingsAccount } from './settings-account';
import { SettingsDevices } from './settings-devices';
import { SettingsExport } from './settings-export';
import { SettingsImport } from './settings-import';
import { SettingsLock } from './settings-lock';
import { SettingsSteps } from './settings-steps';

const GROUPS: readonly OxSettingsGroup[] = [
  { label: 'You', items: [{ id: 'account', label: 'Account', icon: 'pi pi-user' }, { id: 'steps', label: 'Two steps', icon: 'pi pi-mobile' }, { id: 'devices', label: 'Devices', icon: 'pi pi-desktop' }] },
  { label: 'This app', items: [{ id: 'lock', label: 'Locking', icon: 'pi pi-lock' }, { id: 'filling', label: 'Filling in', icon: 'pi pi-pencil' }] },
  { label: 'Your data', items: [{ id: 'import', label: 'Import', icon: 'pi pi-upload' }, { id: 'export', label: 'Export', icon: 'pi pi-download' }] },
];

/** Everything about you and this app. A change counts right away. */
@Component({
  selector: 'ox-passwords-settings',
  imports: [FormsModule, OX_SETTINGS_LAYOUT_IMPORTS, Select, SettingsAccount, SettingsDevices, SettingsExport, SettingsImport, SettingsLock, SettingsSteps, ToggleSwitch],
  template: `
    <ox-settings-layout label="Settings" [groups]="groups" [active]="open()" (activeChange)="frame.go({ page: 'settings', part: $event ?? undefined })">
      <h2 oxSettingsHeader>{{ title() }}</h2>
      @switch (open()) {
        @case ('steps') { <ox-passwords-settings-steps /> }
        @case ('devices') { <ox-passwords-settings-devices /> }
        @case ('lock') { <ox-passwords-settings-lock /> }
        @case ('filling') {
          <ox-setting-row heading="Offer a login on" description="For a new address. Each login can have its own."><p-select fluid size="small" appendTo="body" ariaLabel="Offer a login on" optionLabel="name" optionValue="id" [options]="$any(matches)" [ngModel]="account.match()" (ngModelChange)="account.match.set($event)"><ng-template #item let-own><span class="two-lines"><span>{{ own.name }}</span><span class="muted small">{{ own.detail }}</span></span></ng-template></p-select></ox-setting-row>
          <ox-setting-row heading="Pictures of sites" description="They come through our server, so it learns which sites you use."><p-toggleswitch ariaLabel="Pictures of sites" [ngModel]="account.pictures()" (ngModelChange)="account.pictures.set($event)" /></ox-setting-row>
        }
        @case ('import') { <ox-passwords-settings-import /> }
        @case ('export') { <ox-passwords-settings-export /> }
        @default { <ox-passwords-settings-account /> }
      }
    </ox-settings-layout>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); height: 100%; min-height: 0; }`],
})
export class SettingsPage {
  protected readonly account = inject(Account);
  protected readonly frame = inject(Frame);
  protected readonly groups = GROUPS;
  protected readonly matches = Object.entries(MATCHES).filter(([id]) => id !== 'pattern' && id !== 'never').map(([id, own]) => ({ id, ...own }));
  protected readonly open = computed(() => this.frame.place().part ?? 'account');
  protected readonly title = computed(() => GROUPS.flatMap(({ items }) => items).find(({ id }) => id === this.open())?.label ?? '');
}
