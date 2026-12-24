import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OxComposerEnd, OxComposerField, OxComposerStart, OxComposerTools, OxMessageComposer, type OxComposerSubmit } from 'optimus-ext/message-composer';
import { OxRichText, OxRichTextToolbar, RICH_TEXT_CHAT_TOOLS, isRichTextEmpty } from 'optimus-ext/rich-text';
import { Commands } from './commands';
import { EmojiPicker } from './emoji-picker';
import { Messages, gist } from './messages';
import type { ChatFile, ChatMessage } from './model';
import { Tool } from './parts';
import { Places } from './places';
import { Prefs } from './prefs';
import { View } from './view';

/** The field under a channel, or with `rootId` under a thread: rich text, files, emoji, commands, and an answer to one message. */
@Component({
  selector: 'ox-team-chat-composer',
  imports: [EmojiPicker, FormsModule, OxComposerEnd, OxComposerField, OxComposerStart, OxComposerTools, OxMessageComposer, OxRichText, OxRichTextToolbar, Tool],
  template: `
    <ox-message-composer [value]="draft()" (valueChange)="messages.draft(key(), $event)" [placeholder]="placeholder()" [replyTo]="reply()" (onCancelReply)="messages.reply(roomId(), null)" (onSend)="send($event)" (onRefuse)="view.say($event.name + ' is too large: 10 MB at most')" (keydown.arrowup)="up($event)">
      @if (formatting()) {
        <ng-template oxComposerTools><ox-rich-text-toolbar [for]="field() ?? null" [tools]="tools" /></ng-template>
      }
      <ng-template oxComposerStart><ox-team-chat-tool class="wide" icon="pi pi-align-left" [label]="formatting() ? 'Hide formatting' : 'Show formatting'" [on]="formatting()" (click)="format()" /></ng-template>
      <ng-template oxComposerField let-field>
        <ox-rich-text singleLine [enterSends]="prefs.enterSends()" [ngModel]="draft()" (onChange)="field.setValue($event.value)" [ariaLabel]="field.placeholder" [placeholder]="field.placeholder" [triggers]="triggers()" (onSubmit)="field.send()" (onReady)="field.register($event); ready()" />
      </ng-template>
      <ng-template oxComposerEnd>
        @if (!rootId() && !places.atHome()) {
          <ox-team-chat-tool class="wide" icon="pi pi-chart-bar" label="Poll" (click)="view.dialog.set({ kind: 'poll' })" />
        }
        <ox-team-chat-emoji (pick)="field()?.insert($event)" />
      </ng-template>
    </ox-message-composer>
  `,
  styles: `
    :host { display: block; flex: none; container-type: inline-size; }
    @container (max-width: 30rem) { .wide { display: none; } }
  `,
})
export class Composer {
  protected readonly messages = inject(Messages);
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly prefs = inject(Prefs);
  private readonly commands = inject(Commands);
  readonly roomId = input.required<string>();
  readonly rootId = input<string | undefined>(undefined);
  readonly placeholder = input.required<string>();
  /** The messages above the field, for Arrow up. */
  readonly above = input<readonly ChatMessage[]>([]);

  protected readonly tools = RICH_TEXT_CHAT_TOOLS;
  protected readonly formatting = signal(false);
  protected readonly field = viewChild(OxRichText);
  private readonly composer = viewChild.required(OxMessageComposer);
  protected readonly key = computed(() => this.rootId() ?? this.roomId());
  protected readonly draft = computed(() => this.messages.drafts()[this.key()] ?? '');
  protected readonly triggers = computed(() => this.commands.triggers());
  protected readonly reply = computed(() => {
    const id = this.rootId() ? undefined : this.messages.replying()[this.roomId()];
    const found = id ? this.messages.find(id) : undefined;
    return found ? { id: found.message.id, author: this.places.person(found.message.authorId).name, text: gist(found.message) } : null;
  });

  constructor() {
    const asked = this.view.focus();
    effect(() => {
      if (this.view.focus() !== asked && !this.rootId()) untracked(() => this.focus());
    });
  }

  /** A field that just opened takes the focus: a thread always, a channel when you chose it. */
  protected ready(): void {
    if (this.rootId() || this.view.focus()) this.focus();
  }

  protected format(): void {
    this.formatting.update((on) => !on);
    this.focus();
  }

  protected up(event: Event): void {
    if (!isRichTextEmpty(this.draft())) return;
    if (this.messages.editLast(this.above())) event.preventDefault();
  }

  protected async send({ text, files, replyTo }: OxComposerSubmit): Promise<void> {
    const html = this.commands.run(text);
    this.messages.draft(this.key(), '');
    if (html === null) return;
    this.messages.reply(this.roomId(), null);
    this.messages.send(this.roomId(), { html, files: files.length ? await Promise.all(files.map(read)) : undefined, replyTo: replyTo ?? undefined }, this.rootId());
  }

  /** On a phone the keyboard would cover what you came to read. */
  private focus(): void {
    if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) return;
    setTimeout(() => this.composer().focus());
  }
}

/** A file you attached, shown from your own computer; your server gives it an address. */
async function read(file: File): Promise<ChatFile> {
  const url = URL.createObjectURL(file);
  const base = { name: file.name, size: file.size, url };
  if (!file.type.startsWith('image/')) return base;
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => undefined);
  return { ...base, picture: true, width: image.naturalWidth || undefined, height: image.naturalHeight || undefined };
}
