import { Component, computed, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { Channels } from './channels';
import { Chat } from './chat';
import { Tool } from './parts';
import { Prefs } from './prefs';
import { type Dialog, View } from './view';

/** How the chat looks for you; and for moderators, who may write in it. */
@Component({
  selector: 'ox-live-stream-chat-settings',
  imports: [ButtonModule, FormsModule, OxFocusBack, Popover, Select, SelectButton, ToggleSwitch, Tool],
  template: `
    <ox-live-stream-tool icon="pi pi-cog" label="Chat settings" (click)="popover().toggle($event)" />
    <p-popover #panel ariaLabel="Chat settings">
      <div class="panel">
        <strong>How it looks</strong>
        <div class="row"><span>Letters</span><p-selectbutton size="small" ariaLabel="Letters" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="sizes" [ngModel]="prefs.size()" (ngModelChange)="prefs.size.set($event)" /></div>
        <label class="row"><span>Time beside messages</span><p-toggleswitch ariaLabel="Time beside messages" [ngModel]="prefs.times()" (ngModelChange)="prefs.times.set($event)" /></label>
        <label class="row"><span>Badges</span><p-toggleswitch ariaLabel="Badges" [ngModel]="prefs.badges()" (ngModelChange)="prefs.badges.set($event)" /></label>
        <label class="row"><span>Every other line shaded</span><p-toggleswitch ariaLabel="Every other line shaded" [ngModel]="prefs.stripes()" (ngModelChange)="prefs.stripes.set($event)" /></label>
        @if (moderates()) {
          <strong class="second">Who may write</strong>
          <div class="row"><span>Slow mode</span><p-select size="small" ariaLabel="Slow mode" appendTo="body" optionLabel="label" optionValue="value" [options]="waits" [ngModel]="chat.modes().slow" (ngModelChange)="set('slow', $event)" /></div>
          <label class="row"><span>Followers only</span><p-toggleswitch ariaLabel="Followers only" [ngModel]="chat.modes().followers" (ngModelChange)="set('followers', $event)" /></label>
          <label class="row"><span>Subscribers only</span><p-toggleswitch ariaLabel="Subscribers only" [ngModel]="chat.modes().subscribers" (ngModelChange)="set('subscribers', $event)" /></label>
          <label class="row"><span>Emotes only</span><p-toggleswitch ariaLabel="Emotes only" [ngModel]="chat.modes().emotes" (ngModelChange)="set('emotes', $event)" /></label>
          <div class="buttons">
            <p-button size="small" severity="secondary" icon="pi pi-chart-bar" label="Poll" (onClick)="open('poll')" />
            <p-button size="small" severity="secondary" icon="pi pi-question-circle" label="Prediction" (onClick)="open('predict')" />
            <p-button size="small" severity="secondary" icon="pi pi-eraser" label="Clear" (onClick)="clear()" />
          </div>
        }
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: inline-flex; }
    .panel { display: grid; gap: 0.5rem; width: 19rem; }
    strong { font-weight: 600; }
    .second { margin-top: 0.5rem; padding-top: 0.875rem; border-top: 1px solid var(--p-content-border-color); }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 2.25rem; }
    .buttons { display: flex; gap: 0.5rem; margin-top: 0.25rem; }
  `,
})
export class ChatSettings {
  protected readonly chat = inject(Chat);
  protected readonly prefs = inject(Prefs);
  private readonly channels = inject(Channels);
  private readonly view = inject(View);
  protected readonly popover = viewChild.required(Popover);
  protected readonly moderates = computed(() => this.channels.moderates(this.chat.channelId() ?? ''));
  protected readonly sizes = [{ value: 'small', label: 'Small' }, { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }];
  protected readonly waits = [{ value: 0, label: 'Off' }, { value: 5, label: '5 seconds' }, { value: 10, label: '10 seconds' }, { value: 30, label: '30 seconds' }, { value: 120, label: '2 minutes' }];

  protected set(mode: 'slow' | 'followers' | 'subscribers' | 'emotes', value: number | boolean): void {
    this.chat.setModes({ [mode]: value });
    const names = { slow: 'Slow mode', followers: 'Followers only', subscribers: 'Subscribers only', emotes: 'Emotes only' };
    this.chat.tell(this.chat.channelId() ?? '', `${names[mode]} is ${value ? (mode === 'slow' ? `on: ${value} seconds between messages` : 'on') : 'off'}`);
  }

  protected open(kind: Extract<Dialog, { channelId: string }>['kind']): void {
    this.popover().hide();
    this.view.dialog.set({ kind, channelId: this.chat.channelId() ?? '' });
  }

  protected clear(): void {
    this.popover().hide();
    this.view.undo('The chat is empty', this.chat.clear());
  }
}
