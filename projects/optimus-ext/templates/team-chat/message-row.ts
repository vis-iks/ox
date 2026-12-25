import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { OxReactionPicker, OxReactions } from 'optimus-ext/reactions';
import { OxRichText, OxRichTextView, type RichTextMentionPress, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Commands } from './commands';
import { Menus } from './menus';
import { Files, PollCard, Preview } from './message-extras';
import { Messages, gist } from './messages';
import { type ChatMessage, ME, namesMe } from './model';
import { Face, Tool, fullDate, when } from './parts';
import { Places } from './places';
import { Prefs } from './prefs';
import { View } from './view';

/** One message: who, when, the words, what hangs under it, and what you can do with it on hover, focus or a right click. */
@Component({
  selector: 'ox-team-chat-message',
  imports: [ButtonModule, DatePipe, Face, Files, FormsModule, OxAvatarStack, OxContextMenuTrigger, OxReactionPicker, OxReactions, OxRichText, OxRichTextView, PollCard, Preview, Tool],
  template: `
    @let own = message();
    <div class="row" role="group" tabindex="0" [attr.aria-label]="'Message of ' + author().name" [class.lead]="lead()" [class.named]="named()" [class.sending]="own.sending" [class.compact]="prefs.compact()" [oxContextMenuTrigger]="menu" (pointerenter)="near.set(true)" (focusin)="near.set(true)">
      @if (quoted(); as quoted) {
        <button type="button" class="quote" (click)="view.jump(quoted)"><ox-team-chat-face [id]="quoted.message.authorId" size="1.125rem" /><strong>{{ places.person(quoted.message.authorId).name }}</strong><span>{{ gist(quoted.message) }}</span></button>
      } @else if (own.replyTo) {
        <span class="quote"><span>The message this answers was deleted</span></span>
      }
      <span class="gutter">
        @if (lead()) {
          <button type="button" class="plain" tabindex="-1" [attr.aria-label]="'Profile of ' + author().name" (click)="profile($event)"><ox-team-chat-face [id]="own.authorId" [size]="prefs.compact() ? '1.5rem' : '2.25rem'" /></button>
        } @else {
          <time [attr.datetime]="own.sentAt" [attr.title]="full(own.sentAt)">{{ own.sentAt | date: 'HH:mm' }}</time>
        }
      </span>
      <div class="body">
        @if (lead()) {
          <span class="head">
            <button type="button" class="plain name" (click)="profile($event)">{{ author().name }}</button>
            <time [attr.datetime]="own.sentAt" [attr.title]="full(own.sentAt)">{{ own.sentAt | date: 'HH:mm' }}</time>
            @if (own.pinned) {
              <i class="pi pi-thumbtack" role="img" aria-label="Pinned" title="Pinned"></i>
            }
          </span>
        }
        @if (own.forwarded) {
          <span class="muted"><i class="pi pi-share-alt" aria-hidden="true"></i> Forwarded from {{ own.forwarded }}</span>
        }
        @if (editing()) {
          <div #edit class="edit" (keydown.escape)="messages.editing.set(null)">
            <ox-rich-text singleLine enterSends ariaLabel="Change your message" [triggers]="commands.triggers()" [ngModel]="own.html" (onChange)="text.set($event.value)" (onReady)="text.set(own.html); $event.focus(); edit.scrollIntoView({ block: 'nearest' })" (onSubmit)="save()" />
            <span class="muted">Enter saves, Escape cancels</span>
            <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="messages.editing.set(null)" />
            <p-button size="small" label="Save" (onClick)="save()" />
          </div>
        } @else if (own.html) {
          <ox-rich-text-view mentionLinks [html]="own.html" (onMention)="follow($event)" />
          @if (own.edited) {
            <span class="muted small">edited</span>
          }
        }
        @if (own.files?.length) {
          <ox-team-chat-files [files]="own.files!" />
        }
        @if (own.poll) {
          <ox-team-chat-poll [message]="own" />
        }
        @if (prefs.previews()) {
          <ox-team-chat-preview [html]="own.html" />
        }
        @if (own.reactions?.length) {
          <span class="reactions"><ox-reactions [reactions]="own.reactions!" (onReact)="messages.react(own.id, $event)" /></span>
        }
        @if (own.answers?.length && !inThread()) {
          <button type="button" class="thread" (click)="view.show({ kind: 'thread', id: own.id })">
            <ox-avatar-stack decorative size="1.5rem" [people]="answerers()" [max]="4" />
            <strong>{{ own.answers!.length === 1 ? '1 answer' : own.answers!.length + ' answers' }}</strong>
            <span class="muted">{{ when(own.answers!.at(-1)!.sentAt) }}</span>
          </button>
        }
      </div>
      @if (near() && !editing()) {
        <div class="tools" role="toolbar" aria-label="What you can do with this message">
          <ox-reaction-picker [reactions]="own.reactions ?? []" (onReact)="messages.react(own.id, $event)" />
          @if (!inThread()) {
            <ox-team-chat-tool icon="pi pi-reply" label="Reply" (click)="menus.reply(own)" />
            @if (!places.atHome()) {
              <ox-team-chat-tool icon="pi pi-comments" label="Answer in a thread" (click)="view.show({ kind: 'thread', id: own.id })" />
            }
          }
          @if (own.authorId === me && !own.poll) {
            <ox-team-chat-tool icon="pi pi-pencil" label="Edit" (click)="messages.editing.set(own.id)" />
          }
          <ox-team-chat-tool icon="pi pi-ellipsis-h" label="More" (click)="more($event)" />
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .row { position: relative; display: grid; grid-template-columns: 2.25rem minmax(0, 1fr); column-gap: 0.75rem; padding: 0.1875rem 0.5rem; border-radius: var(--p-content-border-radius); }
    .row:hover, .row:focus-within { background: var(--p-content-hover-background); }
    .row:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .lead { padding-top: 0.375rem; }
    .compact { padding-block: 0; }
    .compact .gutter { padding-inline-start: 0.375rem; }
    .named { background: color-mix(in srgb, var(--p-orange-500), transparent 90%); box-shadow: inset 3px 0 0 var(--p-orange-500); }
    .sending .body { opacity: 0.6; }
    .plain { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .plain:focus-visible, .quote:focus-visible, .thread:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .gutter { padding-top: 0.125rem; }
    .gutter time { display: block; padding-top: 0.25rem; opacity: 0; font-size: 0.75rem; text-align: center; }
    .row:is(:hover, :focus-within) .gutter time { opacity: 1; }
    time, .muted, .head .pi { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .body { display: grid; justify-items: start; gap: 0.375rem; min-width: 0; }
    .head { display: flex; align-items: baseline; gap: 0.5rem; max-width: 100%; margin-bottom: -0.25rem; }
    .name { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .name:hover { text-decoration: underline; }
    .small { margin-top: -0.375rem; font-size: 0.75rem; }
    ox-rich-text-view { max-width: 48rem; overflow-wrap: anywhere; }
    :host ::ng-deep .ox-rich-text-mention { cursor: pointer; }
    .quote { display: flex; grid-column: 2; align-items: center; gap: 0.375rem; min-width: 0; max-width: 100%; margin: 0 0 0.125rem; padding: 0; border: 0; background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; text-align: start; }
    button.quote { cursor: pointer; }
    button.quote:hover { color: var(--p-text-color); }
    .quote strong { flex: none; font-weight: 600; }
    .quote > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* The line from the quote down to who answers it. */
    .quote::before { position: absolute; top: 0.8rem; left: 1.55rem; width: 1.35rem; height: 0.55rem; border: solid var(--p-content-border-color); border-width: 2px 0 0 2px; border-start-start-radius: 0.375rem; content: ''; }
    .thread { display: flex; align-items: center; gap: 0.375rem; padding: 0.25rem 0.5rem; border: 1px solid transparent; border-radius: var(--p-content-border-radius); margin-inline-start: -0.5rem; background: none; color: var(--p-primary-color); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .thread:hover { border-color: var(--p-content-border-color); background: var(--p-content-background); }
    .edit { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; width: 100%; padding: 0.25rem 0; }
    .edit ox-rich-text { flex-basis: 100%; min-width: 0; }
    .edit .muted { flex: 1; }
    .tools { position: absolute; z-index: 3; top: -1rem; right: 0.5rem; display: flex; padding: 0.125rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: 0 1px 3px rgb(0 0 0 / 0.08); opacity: 0; pointer-events: none; }
    .row:is(:hover, :focus-within) .tools { opacity: 1; pointer-events: auto; }
  `,
})
export class MessageRow {
  protected readonly messages = inject(Messages);
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly prefs = inject(Prefs);
  protected readonly menus = inject(Menus);
  protected readonly commands = inject(Commands);
  readonly message = input.required<ChatMessage>();
  /** The first of a few by one person: with their name and picture. */
  readonly lead = input(true);
  /** Shown in a thread, where nothing hangs under an answer. */
  readonly inThread = input(false);

  protected readonly me = ME;
  protected readonly when = when;
  protected readonly full = fullDate;
  protected readonly gist = gist;
  /** The buttons are made when somebody comes near, so a long channel stays quick. */
  protected readonly near = signal(false);
  protected readonly author = computed(() => this.places.person(this.message().authorId));
  protected readonly named = computed(() => namesMe(this.message()));
  protected readonly editing = computed(() => this.messages.editing() === this.message().id);
  protected readonly quoted = computed(() => (this.message().replyTo ? this.messages.find(this.message().replyTo!) : undefined));
  protected readonly answerers = computed(() => [...new Set((this.message().answers ?? []).map((answer) => answer.authorId))].map((id) => this.places.person(id)));
  protected readonly menu = { show: (event: MouseEvent) => this.openMenu(event) };
  protected readonly text = signal('');

  protected save(): void {
    const own = this.message();
    this.messages.editing.set(null);
    this.view.focus.update((count) => count + 1);
    if (isRichTextEmpty(this.text()) && !own.files?.length) this.menus.remove(own);
    else if (this.text() !== own.html) this.messages.change(own.id, { html: this.text(), edited: true });
  }

  protected profile(event: Event): void {
    this.view.profile.set({ id: this.message().authorId, at: event.currentTarget as HTMLElement });
  }

  protected more(event: MouseEvent): void {
    this.view.menu.set({ items: this.menus.message(this.message(), this.inThread()), at: event.currentTarget as HTMLElement });
  }

  /** A name in the text opens a profile, a channel opens. */
  protected follow({ char, id, element }: RichTextMentionPress): void {
    const person = this.places.people().find((own) => own.id === id);
    const room = this.places.rooms().find((own) => own.kind === 'text' && own.id === id);
    if (char === '@' && person) this.view.profile.set({ id: person.id, at: element });
    else if (char === '#' && room) this.view.go(room.id);
  }

  private openMenu(event: MouseEvent): boolean {
    // Words you selected, a link and a field keep the browser's own menu.
    if ((event.target as HTMLElement | null)?.closest?.('a, input, [contenteditable=true]') || window.getSelection()?.toString()) return false;
    event.preventDefault();
    this.view.menu.set({ items: this.menus.message(this.message(), this.inThread()), at: event });
    return true;
  }
}
