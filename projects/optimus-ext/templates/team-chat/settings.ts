import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Slider } from '@openng/optimus-ui/slider';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OX_SETTINGS_LAYOUT_IMPORTS, type OxSettingsGroup } from 'optimus-ext/settings-layout';
import { OxShortcutsList, type Shortcut } from 'optimus-ext/shortcuts';
import { Places } from './places';
import { Prefs } from './prefs';

const GROUPS: readonly OxSettingsGroup[] = [
  { label: 'You', items: [{ id: 'profile', label: 'Profile', icon: 'pi pi-user' }, { id: 'notify', label: 'Notifications', icon: 'pi pi-bell' }] },
  { label: 'App', items: [{ id: 'look', label: 'Messages', icon: 'pi pi-comments' }, { id: 'voice', label: 'Voice', icon: 'pi pi-microphone' }, { id: 'keys', label: 'Shortcuts', icon: 'pi pi-key' }] },
];
export const KEYS: readonly Shortcut[] = [
  { keys: ['Mod', 'K'], label: 'Go to a channel or person' },
  { keys: ['Mod', 'Shift', 'F'], label: 'Search messages' },
  { keys: ['Alt', 'Up'], label: 'Previous channel' },
  { keys: ['Alt', 'Down'], label: 'Next channel' },
  { keys: ['Mod', 'Shift', 'M'], label: 'Microphone on or off' },
  { keys: ['Up'], label: 'Edit your last message' },
  { keys: ['Escape'], label: 'Close what is open' },
];

/** Your own settings; everything is saved as you change it. */
@Component({
  selector: 'ox-team-chat-settings',
  imports: [FormsModule, InputText, OX_SETTINGS_LAYOUT_IMPORTS, OxShortcutsList, Select, SelectButton, Slider, Textarea, ToggleSwitch],
  template: `
    <ox-settings-layout label="Settings" [groups]="groups" [active]="open()" (onSelect)="open.set($event.item.id)">
      <h3 oxSettingsHeader>{{ title() }}</h3>
      @switch (open()) {
        @case ('profile') {
          <ox-setting-row heading="Name" description="What others see beside your messages."><input pInputText class="full" aria-label="Name" maxlength="40" [ngModel]="places.me().name" (ngModelChange)="places.setMe({ name: $event || 'You' })" /></ox-setting-row>
          <ox-setting-row heading="About you" description="Shown on your profile."><textarea pTextarea class="full" rows="3" aria-label="About you" maxlength="160" [ngModel]="places.me().about" (ngModelChange)="places.setMe({ about: $event })"></textarea></ox-setting-row>
        }
        @case ('notify') {
          <ox-setting-row heading="Tell me about" description="A muted channel never makes a sound."><p-select ariaLabel="Tell me about" appendTo="body" optionLabel="label" optionValue="value" [fluid]="true" [options]="notices" [ngModel]="prefs.notify()" (ngModelChange)="prefs.notify.set($event)" /></ox-setting-row>
        }
        @case ('look') {
          <ox-setting-row heading="Room between messages"><p-selectbutton ariaLabel="Room between messages" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="densities" [ngModel]="prefs.compact()" (ngModelChange)="prefs.compact.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Previews of links" description="Title and picture of the page under a message."><p-toggleswitch ariaLabel="Previews of links" [ngModel]="prefs.previews()" (ngModelChange)="prefs.previews.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Enter sends" description="Off, Enter starts a new line and Ctrl with Enter sends."><p-toggleswitch ariaLabel="Enter sends" [ngModel]="prefs.enterSends()" (ngModelChange)="prefs.enterSends.set($event)" /></ox-setting-row>
        }
        @case ('voice') {
          <ox-setting-row heading="Microphone"><p-select ariaLabel="Microphone" appendTo="body" [fluid]="true" [options]="microphones" [ngModel]="prefs.microphone()" (ngModelChange)="prefs.microphone.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Speakers"><p-select ariaLabel="Speakers" appendTo="body" [fluid]="true" [options]="speakers" [ngModel]="prefs.speaker()" (ngModelChange)="prefs.speaker.set($event)" /></ox-setting-row>
          <ox-setting-row heading="Volume" [description]="prefs.volume() + '%'"><p-slider class="volume" ariaLabel="Volume" [ngModel]="prefs.volume()" (ngModelChange)="prefs.volume.set($event)" /></ox-setting-row>
        }
        @case ('keys') { <ox-shortcuts-list [shortcuts]="keys" /> }
      }
    </ox-settings-layout>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    .full { width: 100%; box-sizing: border-box; }
    .volume { display: block; margin: 0.75rem 0.5rem; }
  `,
})
export class SettingsPage {
  protected readonly places = inject(Places);
  protected readonly prefs = inject(Prefs);
  readonly section = input('profile');
  protected readonly open = linkedSignal(() => this.section());
  protected readonly groups = GROUPS;
  protected readonly title = computed(() => GROUPS.flatMap((group) => group.items).find((item) => item.id === this.open())?.label);
  protected readonly keys = KEYS;
  protected readonly notices = [{ value: 'everything', label: 'Every message' }, { value: 'mentions', label: 'Mentions and direct messages' }, { value: 'nothing', label: 'Nothing' }];
  protected readonly densities = [{ value: false, label: 'Roomy' }, { value: true, label: 'Compact' }];
  protected readonly microphones = ['Built-in microphone', 'Headset'];
  protected readonly speakers = ['Built-in speakers', 'Headset'];
}
