import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { AvatarGroup } from '@openng/optimus-ui/avatargroup';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { type OxComposerSubmit, OxComposerField, OxMessageComposer } from 'optimus-ext/message-composer';
import { OxMessage, OxMessageThread } from 'optimus-ext/message-thread';
import { OxNameColor } from 'optimus-ext/name-color';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OxRichText, OxRichTextView, richTextToPlain } from 'optimus-ext/rich-text';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { PhotoStore } from './store';
import { type Chat, type ChatMessage, since } from './types';

/** Conversations: a photo that was sent along opens, a double click likes, and what you typed stays with its conversation. */
@Component({
  selector: 'ox-photo-messages',
  imports: [Avatar, AvatarGroup, Badge, Button, DatePipe, FormsModule, InputText, OX_PAGE_LAYOUT_IMPORTS, OX_ROW_LIST_IMPORTS, OxComposerField, OxEmptyState, OxItemPicker, OxMessage, OxMessageBubble, OxMessageComposer, OxMessageThread, OxNameColor, OxRichText, OxRichTextView],
  template: `
    <ox-page-layout narrow="one" [(view)]="view">
      <nav oxPageSide aria-label="Conversations">
        <div class="top">
          <input pInputText type="search" pSize="small" [fluid]="true" placeholder="Search" aria-label="Search" [(ngModel)]="text" />
          <ox-item-picker label="New message" iconOnly icon="pi pi-pencil" multiple [items]="people()" [(selected)]="chosen" />
        </div>
        @if (chosen().length) {<div class="start"><p-button size="small" [fluid]="true" [label]="'Write to ' + chosen().length + (chosen().length === 1 ? ' person' : ' people')" (onClick)="start()" /></div>}
        <ul oxRowList>
          @for (chat of chats(); track chat.id) {
            <li>
              <button type="button" oxRow [name]="store.nameOf(chat)" [meta]="store.typing() === chat.id ? 'Writes…' : lastLine(chat)" [selected]="chat.id === store.chatId()" (click)="open(chat.id)">
                @if (chat.people.length > 1) {
                  <p-avatar-group oxRowStart aria-hidden="true">@for (id of chat.people.slice(0, 2); track id) {<p-avatar shape="circle" [label]="store.person(id).name.charAt(0)" [oxNameColor]="store.person(id).name" />}</p-avatar-group>
                } @else {
                  <p-avatar oxRowStart shape="circle" [label]="store.nameOf(chat).charAt(0)" [oxNameColor]="store.nameOf(chat)" aria-hidden="true" />
                }
                @if (chat.unread) {<p-badge [value]="chat.unread" [attr.aria-label]="chat.unread + ' unread'" />} @else if (chat.muted) {<i class="pi pi-bell-slash muted" role="img" aria-label="Muted"></i>}
              </button>
            </li>
          }
        </ul>
      </nav>
      <section oxPageMain flush [attr.aria-label]="store.chat() ? store.nameOf(store.chat()!) : 'No conversation'">
        @for (chat of store.chat() ? [store.chat()!] : []; track chat.id) {
          <header>
            <button type="button" oxPageBack aria-label="Back to the conversations"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
            <button type="button" class="name" (click)="store.visit(chat.people[0])">{{ store.nameOf(chat) }}</button>
            <p-button size="small" severity="secondary" [text]="true" [icon]="chat.muted ? 'pi pi-bell-slash' : 'pi pi-bell'" [ariaLabel]="chat.muted ? 'Messages come in again' : 'Mute'" (onClick)="store.changeChat(chat.id, { muted: !chat.muted })" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete the conversation" (onClick)="store.dropChat(chat)" />
          </header>
          <ox-message-thread [messages]="chat.messages" [me]="store.me" ariaLabel="Messages">
            <ng-template [oxMessage]="chat.messages" let-message let-mine="mine" let-first="first" let-last="last">
              <ox-message-bubble [mine]="mine" [first]="first" [last]="last" [author]="chat.people.length > 1 && !mine ? store.person(message.authorId).name : ''" [meta]="(message.sentAt | date: 'HH:mm') ?? ''" (dblclick)="store.likeMessage(chat, message)">
                @if (!mine) {<p-avatar oxBubbleAvatar shape="circle" [label]="store.person(message.authorId).name.charAt(0)" [oxNameColor]="store.person(message.authorId).name" aria-hidden="true" />}
                @if (message.quote) {<span class="quote">{{ message.quote }}</span>}
                @if (message.picture) {<img class="picture" [src]="message.picture" alt="The story" />}
                @if (postOf(message); as post) {
                  <button type="button" class="post" (click)="store.openId.set(post.id)"><img [src]="post.pictures[0].src" [alt]="post.pictures[0].alt" /><span>Photo by {{ store.person(post.by).name }}</span></button>
                }
                @if (message.html) {<ox-rich-text-view mentionLinks [html]="message.html" (onMention)="store.openMention($event)" />}
                <p-button oxBubbleActions size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="message.liked ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="message.liked ? 'Take your like back' : 'Like'" (onClick)="store.likeMessage(chat, message)" />
                <p-button oxBubbleActions size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-reply" ariaLabel="Answer" (onClick)="reply.set(message)" />
                @if (mine) {<p-button oxBubbleActions size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Take back" (onClick)="store.unsend(chat, message)" />}
                @if (message.liked) {<span oxBubbleFooter class="liked"><i class="pi pi-heart-fill" role="img" aria-label="Liked"></i></span>}
              </ox-message-bubble>
            </ng-template>
          </ox-message-thread>
          <p class="state muted" aria-live="polite">{{ store.typing() === chat.id ? store.person(chat.people[0]).name + ' writes…' : seen(chat) }}</p>
          <ox-message-composer [value]="draft()" (valueChange)="keep($event)" [attachments]="false" [replyTo]="answered()" (onCancelReply)="reply.set(null)" (onSend)="send(chat, $event)">
            <ng-template oxComposerField let-field>
              <ox-rich-text bare singleLine enterSends [ariaLabel]="field.label" placeholder="Message" [triggers]="store.triggers()" [ngModel]="draft()" (onChange)="field.setValue($event.value)" (onSubmit)="field.send()" (onReady)="field.register($event)" />
            </ng-template>
          </ox-message-composer>
        } @empty {
          <ox-empty-state class="none" icon="pi pi-comments" title="No conversation open" text="Pick one, or write to somebody new." />
        }
      </section>
    </ox-page-layout>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-page-layout { flex: 1; min-height: 0; }
    section { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .top { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem; }
    .top input { flex: 1; min-width: 0; }
    .start { padding: 0 0.75rem 0.75rem; }
    header { display: flex; align-items: center; gap: 0.25rem; padding: 0.625rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .name { flex: 1; min-width: 0; padding: 0; overflow: hidden; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    .name:hover { text-decoration: underline; }
    ox-message-thread { flex: 1; min-height: 0; }
    .muted, .quote { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .quote { display: block; color: inherit; opacity: 0.8; }
    .picture { display: block; width: 6rem; margin-block: 0.25rem; border-radius: var(--p-border-radius-sm); }
    .post { display: grid; width: 13rem; margin-block: 0.25rem; padding: 0; overflow: hidden; border: 0; border-radius: var(--p-border-radius-sm); background: var(--p-content-background); color: var(--p-text-color); font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; }
    .post img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; }
    .post span { padding: 0.5rem 0.625rem; }
    :is(.post, .name):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .liked { color: var(--p-red-500); font-size: 0.875rem; }
    .state { min-height: 1.25rem; margin: 0; padding: 0 1rem; text-align: end; }
    ox-message-composer { padding: 0.5rem 1rem 0.875rem; }
    ox-rich-text-view ::ng-deep .ox-rich-text-mention { padding: 0; background: none; }
    .none { margin: auto; }
  `,
})
export class PhotoMessages {
  protected readonly store = inject(PhotoStore);
  protected readonly view = signal<'side' | 'main'>('side');
  protected readonly text = signal('');
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly reply = linkedSignal<string | null, ChatMessage | null>({ source: this.store.chatId, computation: () => null });
  private readonly drafts = signal<Readonly<Record<string, string>>>({});
  protected readonly draft = computed(() => this.drafts()[this.store.chatId() ?? ''] ?? '');
  protected readonly people = computed(() => this.store.people().filter((person) => person.id !== this.store.me && !this.store.blocked().includes(person.id)).map((person) => ({ id: person.id, label: person.name, detail: person.handle })));
  protected readonly chats = computed(() => this.store.chats().filter((chat) => this.store.nameOf(chat).toLowerCase().includes(this.text().trim().toLowerCase())));
  protected readonly answered = computed(() => {
    const message = this.reply();
    return message && { id: message.id, author: message.authorId === this.store.me ? 'yourself' : this.store.person(message.authorId).name, text: richTextToPlain(message.html) || 'A photo' };
  });

  constructor() {
    if (this.store.chatId()) this.store.openChat(this.store.chatId());
  }

  protected open(id: string): void {
    this.store.openChat(id);
    this.view.set('main');
  }

  protected start(): void {
    this.open(this.store.chatWith(this.chosen()));
    this.chosen.set([]);
  }

  protected keep(text: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [this.store.chatId()!]: text }));
  }

  protected send(chat: Chat, message: OxComposerSubmit): void {
    this.store.send(chat.id, { html: message.text, quote: this.answered()?.text });
    this.keep('');
    this.reply.set(null);
  }

  protected postOf(message: ChatMessage) {
    return this.store.posts().find((post) => post.id === message.post);
  }

  protected lastLine(chat: Chat): string {
    const last = chat.messages.at(-1);
    if (!last) return 'Say hello';
    return `${last.authorId === this.store.me ? 'You: ' : ''}${richTextToPlain(last.html) || 'A photo'} · ${since(new Date(last.sentAt).getTime())}`;
  }

  /** Under your last message: it was seen when somebody answered, or a moment later. */
  protected seen(chat: Chat): string {
    return chat.messages.at(-1)?.authorId === this.store.me ? 'Sent' : '';
  }
}
