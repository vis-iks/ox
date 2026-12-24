import { Component, computed, inject, input } from '@angular/core';
import { OxMessage, OxMessageThread } from 'optimus-ext/message-thread';
import { Composer } from './composer';
import { runStarts } from './conversation';
import { MessageRow } from './message-row';
import { Messages } from './messages';
import { type ChatMessage, ME } from './model';
import { Places } from './places';
import { Typing } from './typing';
import { View } from './view';

/** One message with its answers, beside the channel. */
@Component({
  selector: 'ox-team-chat-thread',
  imports: [Composer, MessageRow, OxMessage, OxMessageThread, Typing],
  template: `
    <ox-message-thread [messages]="shown()" [me]="me" [highlight]="view.answerSpot()" ariaLabel="Messages in the thread">
      <ng-template [oxMessage]="shown()" let-message let-first="first"><ox-team-chat-message [message]="message" [inThread]="true" [lead]="first || starts().has(message.id)" /></ng-template>
    </ox-message-thread>
    <ox-team-chat-typing [key]="id()" />
    <ox-team-chat-composer [roomId]="places.roomId()" [rootId]="id()" [above]="answers()" placeholder="Answer" />
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    ox-message-thread { flex: 1; }
  `,
})
export class ThreadPanel {
  protected readonly messages = inject(Messages);
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  /** The message the thread hangs under. */
  readonly id = input.required<string>();
  protected readonly me = ME;
  private readonly root = computed(() => this.messages.shown().find((message) => message.id === this.id()));
  protected readonly answers = computed<readonly ChatMessage[]>(() => this.root()?.answers ?? []);
  protected readonly shown = computed<readonly ChatMessage[]>(() => (this.root() ? [this.root()!, ...this.answers()] : []));
  protected readonly starts = computed(() => runStarts(this.shown()));
}
