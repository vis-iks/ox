import { Component, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { OxMessage, OxMessageEmpty, OxMessageThread, type ThreadMessage } from 'optimus-ext/message-thread';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const NAMES: Readonly<Record<string, string>> = { ada: 'Ada', grace: 'Grace' };
const MESSAGES: readonly ThreadMessage[] = [
  { id: 'm1', authorId: 'ada', text: 'The release branch is cut.', sentAt: '2026-12-14T16:05:00Z' },
  { id: 'm2', authorId: 'ada', text: 'Can someone check the changelog?', sentAt: '2026-12-14T16:06:00Z' },
  { id: 'm3', authorId: 'me', text: 'On it.', sentAt: '2026-12-14T16:20:00Z' },
  { id: 's1', authorId: 'grace', text: 'Grace joined the thread', sentAt: '2026-12-15T08:00:00Z', system: true },
  { id: 'm4', authorId: 'grace', text: 'Looks good to me. One typo in the second item.', sentAt: '2026-12-15T09:12:00Z' },
  { id: 'm5', authorId: 'me', text: 'Fixed, thanks.', sentAt: '2026-12-15T09:30:00Z' },
  { id: 'm6', authorId: 'ada', text: 'Then I will tag it this afternoon.', sentAt: '2026-12-15T10:05:00Z' },
];
const timeOf = (message: ThreadMessage): string => message.sentAt.slice(11, 16);

/**
 * Basic
 * A divider per day, one where the new messages start, and a note from the system. `oxMessage` draws each message, here as an `ox-message-bubble`; `mine`, `first` and `last` say whose it is and where it stands in a run by one author.
 */
@Component({
  selector: 'ox-demo-message-thread-basic',
  imports: [Avatar, OxMessage, OxMessageBubble, OxMessageThread],
  template: `
    <ox-message-thread [messages]="messages" me="me" [now]="now" timeZone="UTC" [unread]="1" style="height: 26rem">
      <ng-template [oxMessage]="messages" let-message let-mine="mine" let-first="first" let-last="last">
        <ox-message-bubble [text]="message.text ?? ''" [mine]="mine" [first]="first" [last]="last" [author]="names[message.authorId]" [meta]="time(message)">
          @if (!mine) {
            <p-avatar oxBubbleAvatar shape="circle" [label]="names[message.authorId].charAt(0)" aria-hidden="true" />
          }
        </ox-message-bubble>
      </ng-template>
    </ox-message-thread>
  `,
})
export class MessageThreadBasicDemo {
  readonly messages = MESSAGES;
  readonly names = NAMES;
  readonly now = NOW;
  readonly time = timeOf;
}

/**
 * Loading and failing
 * `oxMessageEmpty` stands there while there are no messages: what it shows is yours, such as an error with a button to try again.
 */
@Component({
  selector: 'ox-demo-message-thread-empty',
  imports: [Button, OxMessage, OxMessageBubble, OxMessageEmpty, OxMessageThread],
  template: `
    <ox-message-thread [messages]="messages()" me="me" [now]="now" timeZone="UTC" style="height: 16rem">
      <ng-template [oxMessage]="messages()" let-message let-mine="mine" let-first="first" let-last="last">
        <ox-message-bubble [text]="message.text ?? ''" [mine]="mine" [first]="first" [last]="last" [meta]="time(message)" />
      </ng-template>
      <ng-template oxMessageEmpty>
        <div role="alert" style="display: grid; justify-items: center; gap: 0.75rem; margin: auto">
          The messages could not be loaded.
          <p-button label="Try again" size="small" severity="secondary" (onClick)="messages.set(all)" />
        </div>
      </ng-template>
    </ox-message-thread>
  `,
})
export class MessageThreadEmptyDemo {
  readonly all = MESSAGES.slice(0, 3);
  readonly messages = signal<readonly ThreadMessage[]>([]);
  readonly now = NOW;
  readonly time = timeOf;
}
