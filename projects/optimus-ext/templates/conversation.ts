import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { type OxComposerReply, type OxComposerSubmit, OxMessageComposer } from 'optimus-ext/message-composer';
import { OxMessage, OxMessageThread, type ThreadMessage } from 'optimus-ext/message-thread';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';
import { OxReactionPicker, OxReactions, type Reaction, type ReactionEvent, withReaction } from 'optimus-ext/reactions';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';

interface Person {
  readonly id: string;
  readonly name: string;
}

interface Attachment {
  readonly id: string;
  readonly name: string;
  readonly image: boolean;
  readonly url: string;
  /** Bytes. */
  readonly size: number;
}

interface ChatMessage extends ThreadMessage {
  readonly text: string;
  readonly reactions?: readonly Reaction[];
  /** The message this one answers. */
  readonly quote?: { readonly id: string; readonly author: string; readonly text: string } | null;
  readonly files?: readonly Attachment[];
}

interface Conversation {
  readonly id: string;
  readonly name: string;
  readonly unread: number;
  readonly messages: readonly ChatMessage[];
}

const ME = 'me';
const PEOPLE: readonly Person[] = [
  { id: ME, name: 'You' },
  { id: 'ada', name: 'Ada Vermeer' },
  { id: 'bo', name: 'Bo Janssen' },
];
const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();
const CONVERSATIONS: readonly Conversation[] = [
  {
    id: 'move',
    name: 'Office move',
    unread: 2,
    messages: [
      { id: 'm1', authorId: 'ada', text: 'The movers come on Thursday at eight.', sentAt: ago(27) },
      { id: 'm2', authorId: ME, text: 'I will open the doors.', sentAt: ago(26), reactions: [{ emoji: '👍', count: 2, mine: false, people: ['Ada Vermeer', 'Bo Janssen'] }] },
      { id: 'm3', authorId: 'bo', text: 'Who has the key of the server room?', sentAt: ago(2) },
      { id: 'm4', authorId: 'ada', text: 'It is in the drawer at the front desk.', sentAt: ago(1), quote: { id: 'm3', author: 'Bo Janssen', text: 'Who has the key of the server room?' } },
    ],
  },
  { id: 'ada', name: 'Ada Vermeer', unread: 0, messages: [{ id: 'a1', authorId: 'ada', text: 'Lunch at half past twelve?', sentAt: ago(5) }, { id: 'a2', authorId: ME, text: 'Yes, see you there.', sentAt: ago(4) }] },
  { id: 'bo', name: 'Bo Janssen', unread: 0, messages: [] },
];

/** `850 kB`, `1.2 MB`. */
export function sizeText(bytes: number): string {
  return bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} kB`;
}

/**
 * Conversations: the list at the side with what is unread, the open one with its messages and a field
 * to answer. A message can quote another, carry files and get reactions. What was typed stays with its conversation. Replace `CONVERSATIONS` and `PEOPLE` with your
 * own data, and save in `send()` and `react()`.
 */
@Component({
  selector: 'ox-conversation-page',
  imports: [Badge, Button, DatePipe, OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, OxMessage, OxMessageBubble, OxMessageComposer, OxMessageThread, OxPersonAvatar, OxReactionPicker, OxReactions],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .head { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    h2 { flex: 1; min-width: 0; margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
    .talk { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-message-thread { flex: 1; min-height: 0; }
    ox-message-composer { padding: 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .quote { display: grid; padding: 0; padding-inline-start: 0.5rem; border: 0; border-inline-start: 2px solid var(--p-primary-color); background: none; color: var(--p-text-muted-color); font: inherit; text-align: start; cursor: pointer; }
    .quote:hover { color: var(--p-text-color); }
    .quote strong { font-weight: 500; }
    .quote span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .picture { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; overflow: hidden; cursor: zoom-in; }
    .picture img { display: block; width: 100%; max-width: 18rem; max-height: 14rem; object-fit: cover; }
    .quote:focus-visible, .picture:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: var(--p-focus-ring-offset); box-shadow: var(--p-focus-ring-shadow); }
    .refused { margin: 0; padding: 0.5rem 1rem 0; color: var(--p-red-500); font-size: 0.8125rem; }
  `,
  template: `
    <ox-page-layout narrow="one" [(view)]="view">
      <nav oxPageSide aria-label="Conversations">
        <ul oxRowList>
          @for (item of conversations(); track item.id) {
            <li>
              <button type="button" oxRow [name]="item.name" [meta]="lastLine(item)" [selected]="item.id === openId()" (click)="show(item.id)">
                <ox-person-avatar oxRowStart decorative [name]="item.name" />
                @if (item.unread > 0) {
                  <p-badge [value]="item.unread" [attr.aria-label]="item.unread + ' unread'" />
                }
              </button>
            </li>
          }
        </ul>
      </nav>
      <section oxPageMain flush [attr.aria-label]="open().name">
        <div class="talk">
          <header class="head">
            <button type="button" oxPageBack aria-label="Back to the conversations"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
            <h2>{{ open().name }}</h2>
          </header>
          @for (item of [open()]; track item.id) {
            <ox-message-thread [messages]="item.messages" [me]="me" [unread]="unreadAtOpen()" [highlight]="highlight()" [ariaLabel]="'Messages in ' + item.name">
              <ng-template [oxMessage]="item.messages" let-message let-mine="mine" let-first="first" let-last="last">
                <ox-message-bubble [text]="message.text" [mine]="mine" [first]="first" [last]="last" [author]="nameOf(message)" [meta]="(message.sentAt | date: 'HH:mm') ?? ''">
                  @if (!mine) {
                    <ox-person-avatar oxBubbleAvatar decorative [name]="nameOf(message)" />
                  }
                  @if (message.quote; as quote) {
                    <button type="button" class="quote" [attr.aria-label]="'Go to the message by ' + quote.author" (click)="find(quote.id)">
                      <strong>{{ quote.author }}</strong>
                      <span>{{ quote.text }}</span>
                    </button>
                  }
                  @for (file of message.files; track file.id) {
                    @if (file.image) {
                      <button type="button" class="picture" (click)="openFile(file)"><img [src]="file.url" [alt]="file.name" /></button>
                    } @else {
                      <p-button icon="pi pi-file" severity="secondary" size="small" [outlined]="true" [label]="file.name + ', ' + size(file.size)" (onClick)="openFile(file)" />
                    }
                  }
                  <ox-reaction-picker oxBubbleActions [reactions]="message.reactions ?? []" (onReact)="react(message, $event)" />
                  <p-button oxBubbleActions icon="pi pi-reply" severity="secondary" size="small" [text]="true" [rounded]="true" ariaLabel="Reply" (onClick)="replyTo(message)" />
                  @if (message.reactions?.length) {
                    <ox-reactions oxBubbleFooter [reactions]="message.reactions" (onReact)="react(message, $event)" />
                  }
                </ox-message-bubble>
              </ng-template>
            </ox-message-thread>
            @if (refused(); as name) {
              <p class="refused" role="alert">{{ name }} is too large to send.</p>
            }
            <ox-message-composer [people]="mentions" [value]="draft()" (valueChange)="type($event)" [replyTo]="reply()" (onCancelReply)="reply.set(null)" (onRefuse)="refused.set($event.name)" (onSend)="send($event)" />
          }
        </div>
      </section>
    </ox-page-layout>
  `,
})
export class ConversationPage {
  readonly me = ME;
  readonly size = sizeText;
  readonly mentions = PEOPLE.filter((person) => person.id !== ME).map((person) => ({ value: person.id, label: person.name }));
  readonly conversations = signal(CONVERSATIONS.map((item, index) => (index === 0 ? { ...item, unread: 0 } : item)));
  readonly openId = signal(CONVERSATIONS[0].id);
  readonly view = signal<'side' | 'main'>('side');
  /** How many were unread when the conversation was opened: where its "new" line stands. */
  readonly unreadAtOpen = signal(CONVERSATIONS[0].unread);
  readonly reply = signal<OxComposerReply | null>(null);
  readonly refused = signal<string | null>(null);
  readonly highlight = signal<{ readonly id: string; readonly at: number } | null>(null);
  private readonly drafts = signal<Readonly<Record<string, string>>>({});
  private readonly addresses: string[] = [];
  private readonly nextId = signal(0);

  readonly open = computed(() => this.conversations().find((item) => item.id === this.openId()) ?? this.conversations()[0]);
  readonly draft = computed(() => this.drafts()[this.openId()] ?? '');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.addresses.forEach((address) => URL.revokeObjectURL(address)));
  }

  lastLine(item: Conversation): string {
    const last = item.messages.at(-1);
    if (!last) return 'No messages yet';
    return last.text || (last.files ?? []).map((file) => file.name).join(', ');
  }

  show(id: string): void {
    this.view.set('main');
    if (id === this.openId()) return;
    this.unreadAtOpen.set(this.conversations().find((item) => item.id === id)?.unread ?? 0);
    this.reply.set(null);
    this.refused.set(null);
    this.highlight.set(null);
    this.openId.set(id);
    this.change((item) => ({ ...item, unread: 0 }));
  }

  type(text: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [this.openId()]: text }));
  }

  send(message: OxComposerSubmit): void {
    const quoted = this.open().messages.find((own) => own.id === message.replyTo);
    const sent: ChatMessage = {
      id: `new-${this.next()}`,
      authorId: ME,
      text: message.text,
      sentAt: new Date().toISOString(),
      quote: quoted ? { id: quoted.id, author: this.nameOf(quoted), text: quoted.text } : null,
      files: message.files.map((file, index) => this.attach(file, index)),
    };
    this.change((item) => ({ ...item, messages: [...item.messages, sent] }));
    this.unreadAtOpen.set(0);
    this.reply.set(null);
    this.refused.set(null);
    this.type('');
  }

  replyTo(message: ChatMessage): void {
    this.reply.set({ id: message.id, author: this.nameOf(message), text: message.text });
  }

  react(message: ChatMessage, event: ReactionEvent): void {
    const reactions = withReaction(message.reactions ?? [], event);
    this.change((item) => ({ ...item, messages: item.messages.map((own) => (own.id === message.id ? { ...own, reactions } : own)) }));
  }

  find(id: string): void {
    this.highlight.set({ id, at: Date.now() });
  }

  openFile(file: Attachment): void {
    window.open(file.url, '_blank', 'noopener');
  }

  nameOf(message: ChatMessage): string {
    return PEOPLE.find((person) => person.id === message.authorId)?.name ?? '';
  }

  private attach(file: File, index: number): Attachment {
    const url = URL.createObjectURL(file);
    this.addresses.push(url);
    return { id: `file-${this.nextId()}-${index}`, name: file.name, image: file.type.startsWith('image/'), url, size: file.size };
  }

  private change(edit: (item: Conversation) => Conversation): void {
    this.conversations.update((list) => list.map((item) => (item.id === this.openId() ? edit(item) : item)));
  }

  private next(): number {
    const own = this.nextId();
    this.nextId.set(own + 1);
    return own;
  }
}
