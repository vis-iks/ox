import { Component, signal } from '@angular/core';
import { type ChannelGroup, OxChannelEnd, OxChannelList } from 'optimus-ext/channel-list';

/**
 * Basic
 * Bold with a dot is new, a count is how often you were named, and a muted channel is faint. Fold a group: what is new stays.
 */
@Component({
  selector: 'ox-demo-channel-list-basic',
  imports: [OxChannelList],
  template: `<ox-channel-list style="max-width: 16rem" [groups]="groups" [(selectedId)]="open" />`,
})
export class ChannelListBasicDemo {
  readonly open = signal<string | null>('general');
  readonly groups: readonly ChannelGroup[] = [
    {
      id: 'team',
      label: 'Team',
      channels: [
        { id: 'general', name: 'general', icon: 'pi pi-hashtag' },
        { id: 'design', name: 'design', icon: 'pi pi-hashtag', unread: true, mentions: 2 },
        { id: 'releases', name: 'releases', icon: 'pi pi-hashtag', unread: true },
        { id: 'random', name: 'random', icon: 'pi pi-hashtag', unread: true, muted: true },
      ],
    },
    { id: 'people', label: 'People', channels: [{ id: 'ada', name: 'Ada Vermeer', icon: 'pi pi-user', unread: true }, { id: 'bo', name: 'Bo Janssen', icon: 'pi pi-user' }] },
  ];
}

/**
 * Template
 * `oxChannelEnd` draws the end of a row: here how many people are in a call.
 */
@Component({
  selector: 'ox-demo-channel-list-template',
  imports: [OxChannelEnd, OxChannelList],
  template: `
    <ox-channel-list style="max-width: 16rem" ariaLabel="Calls" [groups]="groups">
      <ng-template oxChannelEnd let-channel>
        @if (inCall[channel.id]; as count) {
          <small>{{ count }} in the call</small>
        }
      </ng-template>
    </ox-channel-list>
  `,
})
export class ChannelListTemplateDemo {
  readonly inCall: Readonly<Record<string, number>> = { standup: 4 };
  readonly groups: readonly ChannelGroup[] = [{ id: 'calls', channels: [{ id: 'standup', name: 'Stand-up', icon: 'pi pi-volume-up' }, { id: 'coffee', name: 'Coffee', icon: 'pi pi-volume-up' }] }];
}
