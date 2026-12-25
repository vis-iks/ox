import { Component, computed, inject, linkedSignal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Broadcast } from './broadcast';
import { Channels } from './channels';
import { FORM_STYLES } from './form-styles';
import { AskForm, InfoForm, RaidForm } from './host-forms';
import { SettingsPage } from './settings';
import { ClipForm, ReportForm, ShareForm } from './share-forms';
import { GiftForm, SubscribeForm } from './support-forms';
import { type Dialog as Open, View } from './view';

/** Every dialog of the app in one window, so there is never more than one. */
@Component({
  selector: 'ox-live-stream-dialogs',
  imports: [AskForm, ButtonModule, ClipForm, Dialog, GiftForm, InfoForm, RaidForm, ReportForm, SettingsPage, ShareForm, SubscribeForm],
  template: `
    <p-dialog closeAriaLabel="Close" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [header]="title()" [style]="{ width: large() ? 'min(56rem, 94vw)' : 'min(28rem, 94vw)' }" [contentStyle]="large() ? { height: 'min(28rem, 75vh)' } : undefined" [visible]="view.dialog() !== null" (visibleChange)="$event || close()" [focusOnShow]="false" (onShow)="focus()">
      @switch (last()?.kind) {
        @case ('subscribe') { <ox-live-stream-subscribe [channelId]="channelId()" (done)="close()" /> }
        @case ('gift') { <ox-live-stream-gift [channelId]="channelId()" (done)="close()" /> }
        @case ('clip') { <ox-live-stream-clip [channelId]="channelId()" (done)="close()" /> }
        @case ('share') { <ox-live-stream-share [name]="named().name" [path]="named().path" (done)="close()" /> }
        @case ('report') { <ox-live-stream-report (done)="close()" /> }
        @case ('poll') { <ox-live-stream-ask [channelId]="channelId()" (done)="close()" /> }
        @case ('predict') { <ox-live-stream-ask [predict]="true" [channelId]="channelId()" (done)="close()" /> }
        @case ('raid') { <ox-live-stream-raid (done)="close()" /> }
        @case ('info') { <ox-live-stream-info (done)="close()" /> }
        @case ('settings') { <ox-live-stream-settings /> }
        @case ('end') {
          <div class="end">
            <p>{{ broadcast.channel().viewers }} people are watching. The stream is kept as a video on your channel.</p>
            <div class="foot"><p-button severity="secondary" [text]="true" label="Go on" (onClick)="close()" /><p-button severity="danger" label="End stream" (onClick)="broadcast.end(); close()" /></div>
          </div>
        }
      }
    </p-dialog>
  `,
  styles: `${FORM_STYLES} .end { display: grid; gap: 1.25rem; line-height: 1.5; }`,
})
export class Dialogs {
  protected readonly view = inject(View);
  protected readonly broadcast = inject(Broadcast);
  private readonly channels = inject(Channels);
  /** Stays while the window fades out, so it does not go empty first. */
  protected readonly last = linkedSignal<Open | null, Open | null>({ source: this.view.dialog, computation: (now, before) => now ?? before?.value ?? null });
  protected readonly large = computed(() => this.last()?.kind === 'settings');
  protected readonly channelId = computed(() => {
    const open = this.last();
    return open && 'channelId' in open ? open.channelId : '';
  });
  protected readonly named = computed(() => {
    const open = this.last();
    return { name: open && 'name' in open ? open.name : '', path: open && 'path' in open ? open.path : '' };
  });
  protected readonly title = computed(() => {
    const { name } = this.channels.of(this.channelId());
    const titles: Record<Open['kind'], string> = {
      subscribe: this.channels.subscriptions()[this.channelId()] ? 'Your subscription' : `Subscribe to ${name}`,
      gift: 'Give a subscription',
      clip: 'Make a clip',
      share: `Share ${this.named().name}`,
      report: `Report ${this.named().name}`,
      poll: 'New poll',
      predict: 'New prediction',
      raid: 'Take everybody along',
      info: 'About your stream',
      settings: 'Settings',
      end: 'End your stream?',
    };
    return titles[this.last()?.kind ?? 'share'];
  });

  /** The field marked as first, or the first field, or a button. */
  protected focus(): void {
    const inside = document.querySelector<HTMLElement>('.p-dialog-content');
    const first = inside?.querySelector<HTMLElement>('[data-first]') ?? inside?.querySelector<HTMLElement>('input:checked, input[type=text], textarea') ?? inside?.querySelector<HTMLElement>('button');
    first?.focus();
  }

  protected close(): void {
    this.view.dialog.set(null);
  }
}
