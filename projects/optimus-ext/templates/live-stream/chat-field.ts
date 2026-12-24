import { Component, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxComposerEnd, OxComposerField, OxMessageComposer, type OxComposerSubmit } from 'optimus-ext/message-composer';
import { OxRichText, type RichTextTrigger, richTextToPlain } from 'optimus-ext/rich-text';
import { Channels } from './channels';
import { Chat } from './chat';
import { EmotePicker } from './emote-picker';
import { Menus } from './menus';
import { EMOTES, EMOTE_NAMES } from './pictures';
import { View } from './view';

/** Where you write in the chat, or why you cannot. `@` completes names and `:` emotes. */
@Component({
  selector: 'ox-live-stream-field',
  imports: [ButtonModule, EmotePicker, FormsModule, OxComposerEnd, OxComposerField, OxMessageComposer, OxRichText],
  template: `
    @if (chat.closed(); as closed) {
      <div class="closed">
        <span><strong>{{ closed === 'followers' ? 'Only followers write here' : 'Only subscribers write here' }}</strong>{{ closed === 'followers' ? 'Follow ' + channel().name + ' to join in.' : 'Everybody can read along.' }}</span>
        @if (closed === 'followers') {
          <p-button size="small" icon="pi pi-heart" label="Follow" (onClick)="menus.follow(channel())" />
        } @else {
          <p-button size="small" icon="pi pi-star" label="Subscribe" (onClick)="view.dialog.set({ kind: 'subscribe', channelId: channel().id })" />
        }
      </div>
    } @else {
      @if (chat.wait(); as seconds) { <div class="slow" role="status"><i class="pi pi-clock" aria-hidden="true"></i>Slow mode: {{ seconds }} s until your next message</div> }
      <ox-message-composer [attachments]="false" placeholder="Say something" [value]="draft()" (valueChange)="chat.draft($event)" [replyTo]="reply()" (onCancelReply)="chat.replying.set(null)" (onSend)="send($event)">
        <ng-template oxComposerField let-field>
          <ox-rich-text singleLine enterSends [ngModel]="draft()" (onChange)="field.setValue($event.value)" [ariaLabel]="field.placeholder" [placeholder]="field.placeholder" [triggers]="triggers()" (onSubmit)="field.send()" (onReady)="field.register($event)" />
        </ng-template>
        <ng-template oxComposerEnd><ox-live-stream-emotes (pick)="field()?.insert($event + ' ')" /></ng-template>
      </ox-message-composer>
    }
  `,
  styles: `
    :host { display: block; flex: none; }
    .closed { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.875rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .closed span { display: grid; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .closed strong { color: var(--p-text-color); font-size: 1rem; font-weight: 500; }
    .closed p-button { flex: none; }
    .slow { display: flex; align-items: center; gap: 0.5rem; padding: 0.375rem 1rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
  `,
})
export class ChatField {
  protected readonly chat = inject(Chat);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  private readonly channels = inject(Channels);
  protected readonly field = viewChild(OxRichText);
  private readonly composer = viewChild(OxMessageComposer);
  protected readonly channel = computed(() => this.channels.of(this.chat.channelId() ?? ''));
  protected readonly draft = computed(() => this.chat.drafts()[this.chat.channelId() ?? ''] ?? '');
  protected readonly reply = computed(() => {
    const line = this.chat.replying();
    return line ? { id: String(line.id), author: line.author, text: line.text } : null;
  });
  protected readonly triggers = computed<readonly RichTextTrigger[]>(() => {
    const subscribed = Boolean(this.channels.subscriptions()[this.chat.channelId() ?? '']);
    return [
      { char: '@', asText: true, options: this.chat.people().map(({ name }) => ({ value: `@${name}`, label: name })) },
      { char: ':', asText: true, options: EMOTES.filter((emote) => subscribed || !emote.subscribers).map(({ name }) => ({ value: name, label: name })) },
    ];
  });

  constructor() {
    const asked = this.view.focus();
    effect(() => {
      if (this.view.focus() !== asked) untracked(() => setTimeout(() => this.composer()?.focus()));
    });
  }

  protected send({ text }: OxComposerSubmit): void {
    const words = richTextToPlain(text).replace(/\s+/g, ' ').trim();
    if (!words) return;
    if (this.chat.wait()) return this.view.say(`Slow mode: ${this.chat.wait()} seconds to go`);
    if (this.chat.modes().emotes && !this.channels.moderates(this.channel().id) && !words.split(' ').every((word) => EMOTE_NAMES.has(word))) return this.view.say('Only emotes for now');
    this.chat.draft('');
    this.chat.say(words);
  }
}
