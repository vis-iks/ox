import { Component, computed, inject } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxMessage, OxMessageEmpty, OxMessageThread } from 'optimus-ext/message-thread';
import { Composer } from './composer';
import { MessageRow } from './message-row';
import { Messages } from './messages';
import { type ChatMessage, ME } from './model';
import { Face } from './parts';
import { Places } from './places';
import { Typing } from './typing';
import { View } from './view';

/** After this long somebody's next message gets their name and picture again. */
const RUN = 7 * 60_000;
/** The messages that start a run of their own, though the person before them is the same. */
export function runStarts(messages: readonly ChatMessage[]): ReadonlySet<string> {
  return new Set(messages.filter((message, i) => message.replyTo !== undefined || message.forwarded !== undefined || i === 0 || Date.parse(message.sentAt) - Date.parse(messages[i - 1].sentAt) > RUN).map((message) => message.id));
}

/** The messages of the open channel or conversation, with the field under them. */
@Component({
  selector: 'ox-team-chat-conversation',
  imports: [ButtonModule, Composer, Face, MessageRow, OxMessage, OxMessageEmpty, OxMessageThread, Typing],
  template: `
    <!-- A list of one, so each channel gets its own field and place to scroll. -->
    @for (room of open(); track room.id) {
      @let id = room.id;
      <ox-message-thread [messages]="shown()" [me]="me" [unread]="messages.newCount()" [highlight]="view.spot()" [hasOlder]="messages.hasOlder()" [loadingOlder]="messages.loadingOlder()" [ariaLabel]="'Messages in ' + places.nameOf(id)" (onLoadOlder)="messages.loadOlder()">
        <ng-template [oxMessage]="shown()" let-message let-first="first"><ox-team-chat-message [message]="message" [lead]="first || starts().has(message.id)" /></ng-template>
        <ng-template oxMessageEmpty>
          <div class="start">
            @if (direct()) {
              <ox-team-chat-face [id]="id" size="4rem" />
              <h3>{{ places.nameOf(id) }}</h3>
              <p>{{ places.person(id).about }}. This is the start of your conversation.</p>
              <p-button size="small" severity="secondary" icon="pi pi-face-smile" label="Say hello" (onClick)="messages.send(id, { html: '<p>👋</p>' })" />
            } @else {
              <i class="pi pi-hashtag" aria-hidden="true"></i>
              <h3>Welcome to {{ places.nameOf(id) }}</h3>
              <p>{{ places.room()?.topic || 'Nobody has said anything yet.' }}</p>
              <p-button size="small" severity="secondary" icon="pi pi-user-plus" label="Invite people" (onClick)="view.dialog.set({ kind: 'invite' })" />
            }
          </div>
        </ng-template>
      </ox-message-thread>
      <ox-team-chat-typing [key]="id" />
      <ox-team-chat-composer [roomId]="id" [above]="shown()" [placeholder]="'Message ' + places.nameOf(id)" />
    }
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; }
    ox-message-thread { flex: 1; }
    .start { display: grid; justify-items: center; gap: 0.5rem; margin: auto; padding: 2rem; text-align: center; }
    .start > .pi { font-size: 2rem; color: var(--p-text-muted-color); }
    h3, p { margin: 0; }
    p { max-width: 26rem; margin-bottom: 0.5rem; color: var(--p-text-muted-color); }
  `,
})
export class Conversation {
  protected readonly messages = inject(Messages);
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly me = ME;
  protected readonly open = computed(() => [{ id: this.places.roomId() }]);
  protected readonly shown = this.messages.shown;
  protected readonly starts = computed(() => runStarts(this.shown()));
  protected readonly direct = computed(() => this.places.room()?.kind === 'person');
}
