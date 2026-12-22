import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxMessageAvatar, OxMessageText, OxMessageThread, type ThreadMessage, type ThreadPerson } from 'optimus-ext/message-thread';

const NOW = Date.parse('2026-12-15T12:00:00Z');
const PEOPLE: readonly ThreadPerson[] = [
  { id: 'me', name: 'You' },
  { id: 'ada', name: 'Ada' },
  { id: 'grace', name: 'Grace' },
];
const MESSAGES: readonly ThreadMessage[] = [
  { id: 'm1', authorId: 'ada', text: 'The release branch is cut.', sentAt: '2026-12-14T16:05:00Z' },
  { id: 'm2', authorId: 'ada', text: 'Can someone check the changelog?', sentAt: '2026-12-14T16:06:00Z', reactions: [{ emoji: '👀', count: 2, mine: false, people: ['Grace', 'Bo'] }] },
  { id: 'm3', authorId: 'me', text: 'On it.', sentAt: '2026-12-14T16:20:00Z', edited: true },
  { id: 's1', authorId: 'grace', text: 'Grace joined the thread', sentAt: '2026-12-15T08:00:00Z', system: true },
  { id: 'm4', authorId: 'grace', text: 'Looks good to me. One typo in the second item.', sentAt: '2026-12-15T09:12:00Z', replyTo: { id: 'm2', author: 'Ada', text: 'Can someone check the changelog?' } },
  { id: 'm5', authorId: 'me', text: 'Fixed, thanks.', sentAt: '2026-12-15T09:30:00Z', reactions: [{ emoji: '👍', count: 1, mine: true }] },
  { id: 'm6', authorId: 'ada', text: 'Removed message', sentAt: '2026-12-15T10:00:00Z', deleted: true },
  { id: 'm7', authorId: 'ada', text: 'Here is the export.', sentAt: '2026-12-15T10:05:00Z', attachments: [{ id: 'f1', name: 'changelog.pdf', kind: 'file', size: 183_000 }] },
];

/**
 * Basic
 * A divider per day, the viewer's messages on the right, a name and initial at the start of a run, system notes in the middle, quotes, reactions (press one to add or take back yours) and Reply and React on hover or focus. It is controlled: `onReact` and `onReply` report, you change the list.
 */
@Component({
  selector: 'ox-demo-message-thread-basic',
  imports: [OxMessageThread],
  template: `<ox-message-thread [messages]="messages()" [people]="people" me="me" [now]="now" timeZone="UTC" [unread]="2" style="height: 26rem" (onReact)="react($event)" />`,
})
export class MessageThreadBasicDemo {
  readonly people = PEOPLE;
  readonly now = NOW;
  readonly messages = signal(MESSAGES);

  react({ message, emoji, on }: { message: ThreadMessage; emoji: string; on: boolean }): void {
    this.messages.update((list) =>
      list.map((own) => {
        if (own.id !== message.id) return own;
        const rest = (own.reactions ?? []).filter((reaction) => reaction.emoji !== emoji);
        const current = (own.reactions ?? []).find((reaction) => reaction.emoji === emoji);
        const count = (current?.count ?? 0) + (on ? 1 : -1);
        return { ...own, reactions: count > 0 ? [...rest, { emoji, count, mine: on }] : rest };
      }),
    );
  }
}

/**
 * Two people
 * `showAuthors` off leaves out the name and avatar, for a conversation of two; `interactive` off makes the thread read-only.
 */
@Component({
  selector: 'ox-demo-message-thread-pair',
  imports: [OxMessageThread],
  template: `<ox-message-thread [messages]="messages" [people]="people" me="me" [now]="now" timeZone="UTC" [showAuthors]="false" [interactive]="false" style="height: 20rem" />`,
})
export class MessageThreadPairDemo {
  readonly people = PEOPLE;
  readonly now = NOW;
  readonly messages = MESSAGES.filter((message) => message.authorId !== 'grace' && !message.system);
}

/**
 * State
 * `stateTemplate` (or `oxMessageState`) stands in place of the messages while they load or fail; the scroll area stays. `oxMessageEmpty` replaces the text for no messages.
 */
@Component({
  selector: 'ox-demo-message-thread-state',
  imports: [OxMessageThread, ButtonModule],
  template: `
    <ng-template #failedState>
      <p role="alert">Could not load the messages.</p>
      <p-button label="Try again" size="small" severity="secondary" (onClick)="failed.set(false)" />
    </ng-template>
    <ox-message-thread [messages]="failed() ? [] : messages" [people]="people" me="me" [now]="now" [stateTemplate]="failed() ? failedState : null" style="height: 16rem" />
    <p-button label="Fail again" size="small" severity="secondary" (onClick)="failed.set(true)" />
  `,
})
export class MessageThreadStateDemo {
  readonly people = PEOPLE;
  readonly now = NOW;
  readonly messages = MESSAGES.slice(0, 3);
  readonly failed = signal(true);
}

/**
 * Template
 * `oxMessageText` draws the text of a message (here with emphasis), `oxMessageAvatar` the avatar of a run, and `oxMessageBubble` (not shown) everything inside a bubble. The bubble, its corners and colour, the actions and the reactions stay. A composer is yours to put under the thread.
 */
@Component({
  selector: 'ox-demo-message-thread-template',
  imports: [OxMessageThread, OxMessageText, OxMessageAvatar, ButtonModule, InputText],
  template: `
    <ox-message-thread [messages]="messages()" [people]="people" me="me" [now]="now" timeZone="UTC" style="height: 22rem">
      <ng-template oxMessageAvatar let-view>
        <span aria-hidden="true" style="font-size: 1.5rem">{{ view.author === 'Ada' ? '🦊' : '🐙' }}</span>
      </ng-template>
      <ng-template oxMessageText let-view>
        <span><strong>{{ view.message.text.split('.')[0] }}.</strong>{{ view.message.text.slice(view.message.text.indexOf('.') + 1) }}</span>
      </ng-template>
    </ox-message-thread>
    <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem">
      <input pInputText #draft style="flex: 1" aria-label="Message" (keydown.enter)="send(draft)" />
      <p-button label="Send" size="small" (onClick)="send(draft)" />
    </div>
  `,
})
export class MessageThreadTemplateDemo {
  readonly people = PEOPLE;
  readonly now = NOW;
  readonly messages = signal(MESSAGES.filter((message) => !message.deleted));

  send(input: HTMLInputElement): void {
    const text = input.value.trim();
    if (!text) return;
    this.messages.update((list) => [...list, { id: `n${list.length}`, authorId: 'me', text, sentAt: new Date(NOW).toISOString() }]);
    input.value = '';
  }
}
