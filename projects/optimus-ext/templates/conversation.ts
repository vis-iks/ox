import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Badge } from '@openng/optimus-ui/badge';
import { type OxComposerReply, type OxComposerSubmit, OxMessageComposer } from 'optimus-ext/message-composer';
import { OxMessageThread, type ThreadAttachment, type ThreadMessage, type ThreadPerson } from 'optimus-ext/message-thread';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';

interface Conversation {
  readonly id: string;
  readonly name: string;
  readonly unread: number;
  readonly messages: readonly ThreadMessage[];
}

const ME = 'me';
const PEOPLE: readonly ThreadPerson[] = [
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
      { id: 'm4', authorId: 'ada', text: 'It is in the drawer at the front desk.', sentAt: ago(1), replyTo: { id: 'm3', author: 'Bo Janssen', text: 'Who has the key of the server room?' } },
    ],
  },
  { id: 'ada', name: 'Ada Vermeer', unread: 0, messages: [{ id: 'a1', authorId: 'ada', text: 'Lunch at half past twelve?', sentAt: ago(5) }, { id: 'a2', authorId: ME, text: 'Yes, see you there.', sentAt: ago(4) }] },
  { id: 'bo', name: 'Bo Janssen', unread: 0, messages: [] },
];

/**
 * Conversations: the list at the side with what is unread, the open one with its messages and a field
 * to answer. What was typed stays with its conversation. Replace `CONVERSATIONS` and `PEOPLE` with your
 * own data, and save in `send()` and `react()`.
 */
@Component({
  selector: 'ox-conversation-page',
  imports: [Avatar, Badge, OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, OxMessageComposer, OxMessageThread],
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .head { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    h2 { flex: 1; min-width: 0; margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
    .talk { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-message-thread { flex: 1; min-height: 0; }
    ox-message-composer { padding: 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .refused { margin: 0; padding: 0.5rem 1rem 0; color: var(--p-red-500); font-size: 0.8125rem; }
  `,
  template: `
    <ox-page-layout narrow="one" [(view)]="view">
      <nav oxPageSide aria-label="Conversations">
        <ul oxRowList>
          @for (item of conversations(); track item.id) {
            <li>
              <button type="button" oxRow [name]="item.name" [meta]="lastLine(item)" [selected]="item.id === openId()" (click)="show(item.id)">
                <p-avatar oxRowStart shape="circle" [label]="item.name.charAt(0)" aria-hidden="true" />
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
            <ox-message-thread [messages]="item.messages" [people]="people" [me]="me" [unread]="unreadAtOpen()" [highlight]="highlight()" [ariaLabel]="'Messages in ' + item.name" (onReply)="replyTo($event)" (onReact)="react($event)" (onQuoteOpen)="find($event)" (onAttachmentOpen)="openFile($event)" />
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
  readonly people = PEOPLE;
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
  private nextId = 0;

  readonly open = computed(() => this.conversations().find((item) => item.id === this.openId()) ?? this.conversations()[0]);
  readonly draft = computed(() => this.drafts()[this.openId()] ?? '');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.addresses.forEach((address) => URL.revokeObjectURL(address)));
  }

  lastLine(item: Conversation): string {
    const last = item.messages.at(-1);
    if (!last) return 'No messages yet';
    return last.text || (last.attachments ?? []).map((file) => file.name).join(', ');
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
    const sent: ThreadMessage = {
      id: `new-${this.nextId++}`,
      authorId: ME,
      text: message.text,
      sentAt: new Date().toISOString(),
      replyTo: quoted ? { id: quoted.id, author: this.nameOf(quoted), text: quoted.text } : null,
      attachments: message.files.map((file, index) => this.attach(file, index)),
    };
    this.change((item) => ({ ...item, messages: [...item.messages, sent] }));
    this.unreadAtOpen.set(0);
    this.reply.set(null);
    this.refused.set(null);
    this.type('');
  }

  replyTo(message: ThreadMessage): void {
    this.reply.set({ id: message.id, author: this.nameOf(message), text: message.text });
  }

  react({ message, emoji, on }: { readonly message: ThreadMessage; readonly emoji: string; readonly on: boolean }): void {
    const reactions = message.reactions ?? [];
    const current = reactions.find((reaction) => reaction.emoji === emoji);
    const count = (current?.count ?? 0) + (on ? 1 : -1);
    const changed = { ...current, emoji, count, mine: on };
    const next = current ? reactions.map((reaction) => (reaction === current ? changed : reaction)) : [...reactions, changed];
    this.change((item) => ({ ...item, messages: item.messages.map((own) => (own.id === message.id ? { ...own, reactions: next.filter((reaction) => reaction.count > 0) } : own)) }));
  }

  find(id: string): void {
    this.highlight.set({ id, at: Date.now() });
  }

  openFile(file: ThreadAttachment): void {
    if (file.url) window.open(file.url, '_blank', 'noopener');
  }

  private nameOf(message: ThreadMessage): string {
    return PEOPLE.find((person) => person.id === message.authorId)?.name ?? '';
  }

  private attach(file: File, index: number): ThreadAttachment {
    const url = URL.createObjectURL(file);
    this.addresses.push(url);
    return { id: `file-${this.nextId}-${index}`, name: file.name, kind: file.type.startsWith('image/') ? 'image' : 'file', url, size: file.size };
  }

  private change(edit: (item: Conversation) => Conversation): void {
    this.conversations.update((list) => list.map((item) => (item.id === this.openId() ? edit(item) : item)));
  }
}
