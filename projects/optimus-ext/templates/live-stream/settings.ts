import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OX_SETTINGS_LAYOUT_IMPORTS, type OxSettingsGroup } from 'optimus-ext/settings-layout';
import { OxShortcutsList, type Shortcut } from 'optimus-ext/shortcuts';
import { Channels } from './channels';
import { Chat } from './chat';
import { Prefs, QUALITIES } from './prefs';

const GROUPS: readonly OxSettingsGroup[] = [{ items: [{ id: 'watch', label: 'Watching', icon: 'pi pi-play' }, { id: 'tell', label: 'Notifications', icon: 'pi pi-bell' }, { id: 'hidden', label: 'Hidden and blocked', icon: 'pi pi-eye-slash' }, { id: 'keys', label: 'Shortcuts', icon: 'pi pi-key' }] }];
const KEYS: readonly Shortcut[] = [
  { keys: ['K'], label: 'Play or pause' }, { keys: ['M'], label: 'Sound on or off' }, { keys: ['T'], label: 'Theatre' }, { keys: ['F'], label: 'Full screen' }, { keys: ['C'], label: 'Make a clip' }, { keys: ['/'], label: 'Search' }, { keys: ['Escape'], label: 'Close what is open' },
];

/** Your own settings; everything is saved as you change it. */
@Component({
  selector: 'ox-live-stream-settings',
  imports: [ButtonModule, FormsModule, OX_SETTINGS_LAYOUT_IMPORTS, OxShortcutsList, Select, ToggleSwitch],
  template: `
    <ox-settings-layout label="Settings" [groups]="groups" [active]="open()" (onSelect)="open.set($event.item.id)">
      <h3 oxSettingsHeader>{{ title() }}</h3>
      @switch (open()) {
        @case ('watch') {
          <ox-setting-row heading="Quality" description="Auto takes the best your line can carry."><p-select ariaLabel="Quality" appendTo="body" [fluid]="true" [options]="qualities" [ngModel]="prefs.quality()" (ngModelChange)="prefs.quality.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Keep watching in the corner" description="A stream goes on, small, when you open another page."><p-toggleswitch ariaLabel="Keep watching in the corner" [ngModel]="prefs.corner()" (ngModelChange)="prefs.corner.set($event)" /></ox-setting-row>
        }
        @case ('tell') {
          <ox-setting-row heading="Channels that go live" description="Only the ones you follow with the bell on."><p-toggleswitch ariaLabel="Channels that go live" [ngModel]="prefs.tellLive()" (ngModelChange)="prefs.tellLive.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Whispers" description="Off, they still wait for you under the envelope."><p-toggleswitch ariaLabel="Whispers" [ngModel]="prefs.whispers()" (ngModelChange)="prefs.whispers.set($event)" /></ox-setting-row>
        }
        @case ('hidden') {
          @for (item of hidden(); track item.name) {
            <ox-setting-row [heading]="item.name" [description]="item.why"><p-button size="small" severity="secondary" label="Show again" [ariaLabel]="'Show ' + item.name + ' again'" (onClick)="item.back()" /></ox-setting-row>
          } @empty { <p>Channels you are not interested in and people you block come here, so you can change your mind.</p> }
        }
        @case ('keys') { <ox-shortcuts-list [shortcuts]="keys" /> }
      }
    </ox-settings-layout>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    p { margin: 0; color: var(--p-text-muted-color); line-height: 1.5; }
  `,
})
export class SettingsPage {
  protected readonly prefs = inject(Prefs);
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  protected readonly groups = GROUPS;
  protected readonly keys = KEYS;
  protected readonly qualities = [...QUALITIES];
  protected readonly open = signal('watch');
  protected readonly title = computed(() => GROUPS[0].items.find((item) => item.id === this.open())?.label ?? '');
  protected readonly hidden = computed(() => [
    ...[...this.channels.hidden()].map((id) => ({ name: this.channels.of(id).name, why: 'Not in your lists', back: () => this.channels.hidden.update((all) => new Set([...all].filter((own) => own !== id))) })),
    ...[...this.chat.blocked()].map((name) => ({ name, why: 'Blocked in every chat', back: () => this.chat.unblock(name) })),
  ]);
}
