import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Dialog } from '@openng/optimus-ui/dialog';
import { ChannelForm, DeleteChannel, GroupForm } from './channel-forms';
import { ForwardForm, PollForm } from './message-forms';
import type { Dialog as Open } from './model';
import { ME } from './model';
import { Places } from './places';
import { SettingsPage } from './settings';
import { InviteForm, LeaveForm, SpaceForm } from './space-forms';
import { SpaceSettings } from './space-settings';
import { StatusForm } from './status-form';
import { View } from './view';

/** Every dialog of the app in one window, so there is never more than one. */
@Component({
  selector: 'ox-team-chat-dialogs',
  imports: [ChannelForm, DeleteChannel, Dialog, ForwardForm, GroupForm, InviteForm, LeaveForm, PollForm, SettingsPage, SpaceForm, SpaceSettings, StatusForm],
  template: `
    <p-dialog closeAriaLabel="Close" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [header]="title()" [style]="{ width: large() ? 'min(56rem, 94vw)' : 'min(27rem, 94vw)' }" [contentStyle]="large() ? { height: 'min(34rem, 75vh)' } : undefined" [visible]="view.dialog() !== null" (visibleChange)="$event || close()" [focusOnShow]="false" (onShow)="focus()">
      @switch (last()?.kind) {
        @case ('channel') { <ox-team-chat-channel-form [groupId]="channel().groupId" [roomId]="channel().roomId" (done)="close()" /> }
        @case ('delete-channel') { <ox-team-chat-delete-channel [roomId]="channel().roomId ?? ''" (done)="close()" /> }
        @case ('group') { <ox-team-chat-group-form (done)="close()" /> }
        @case ('space') { <ox-team-chat-space-form (done)="close()" /> }
        @case ('invite') { <ox-team-chat-invite /> }
        @case ('leave') { <ox-team-chat-leave (done)="close()" /> }
        @case ('status') { <ox-team-chat-status-form (done)="close()" /> }
        @case ('poll') { <ox-team-chat-poll-form [question]="question()" (done)="close()" /> }
        @case ('forward') { <ox-team-chat-forward-form [message]="message()!" (done)="close()" /> }
        @case ('settings') { <ox-team-chat-settings [section]="section()" /> }
        @case ('space-settings') { <ox-team-chat-space-settings [section]="section()" /> }
      }
    </p-dialog>
  `,
})
export class Dialogs {
  protected readonly view = inject(View);
  private readonly places = inject(Places);
  /** Stays while the window fades out, so it does not go empty first. */
  protected readonly last = linkedSignal<Open | null, Open | null>({ source: this.view.dialog, computation: (now, before) => now ?? before?.value ?? null });
  protected readonly large = computed(() => this.last()?.kind === 'settings' || this.last()?.kind === 'space-settings');
  protected readonly channel = computed(() => {
    const open = this.last();
    return { groupId: open?.kind === 'channel' ? open.groupId : '', roomId: open?.kind === 'channel' || open?.kind === 'delete-channel' ? open.roomId : undefined };
  });
  protected readonly section = computed(() => {
    const open = this.last();
    return open?.kind === 'settings' || open?.kind === 'space-settings' ? open.section : '';
  });
  protected readonly question = computed(() => {
    const open = this.last();
    return open?.kind === 'poll' ? (open.question ?? '') : '';
  });
  protected readonly message = computed(() => {
    const open = this.last();
    return open?.kind === 'forward' ? open.message : null;
  });
  protected readonly title = computed(() => {
    const space = this.places.space();
    const titles: Record<Open['kind'], string> = {
      channel: this.channel().roomId ? 'Edit channel' : 'New channel',
      'delete-channel': 'Delete channel?',
      group: 'New category',
      space: 'New space',
      invite: `Invite people to ${space?.name ?? 'your space'}`,
      leave: space?.ownerId === ME ? 'Delete space?' : 'Leave space?',
      status: 'Your status',
      poll: 'New poll',
      forward: 'Forward message',
      settings: 'Settings',
      'space-settings': space?.name ?? 'Space settings',
    };
    return titles[this.last()?.kind ?? 'channel'];
  });

  /** The field marked as first, or the first field, or a button: a switch above the name is not where you start. */
  protected focus(): void {
    const inside = document.querySelector<HTMLElement>('.p-dialog-content');
    const first = inside?.querySelector<HTMLElement>('[data-first]') ?? inside?.querySelector<HTMLElement>('input, textarea') ?? inside?.querySelector<HTMLElement>('button');
    first?.focus();
  }

  protected close(): void {
    this.view.dialog.set(null);
  }
}
