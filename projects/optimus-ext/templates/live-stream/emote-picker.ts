import { Component, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { Channels } from './channels';
import { Chat } from './chat';
import { Tool } from './parts';
import { EMOTES } from './pictures';
import { View } from './view';

/** The emotes behind one button: for everybody, and the ones for subscribers. */
@Component({
  selector: 'ox-live-stream-emotes',
  imports: [FormsModule, InputText, OxFocusBack, Popover, Tool],
  template: `
    <ox-live-stream-tool icon="pi pi-face-smile" label="Emotes" (click)="popover().toggle($event)" />
    <p-popover #panel ariaLabel="Emotes" (onHide)="words.set('')">
      <div class="panel">
        <input pInputText pSize="small" autofocus placeholder="Search" aria-label="Search emotes" [ngModel]="words()" (ngModelChange)="words.set($event)" (keydown.enter)="first()" />
        @for (group of groups(); track group.name) {
          <div class="group">
            <span class="name">{{ group.name }}</span>
            @if (group.locked) { <button type="button" class="open" (click)="subscribe()">Subscribe to use them</button> }
            <div class="grid">
              @for (emote of group.emotes; track emote.name) {
                <button type="button" [disabled]="group.locked" [attr.aria-label]="emote.name" [attr.title]="emote.name" (click)="choose(emote.name)"><img [src]="emote.picture" alt="" /></button>
              }
            </div>
          </div>
        } @empty {
          <p>No emote is called “{{ words() }}”.</p>
        }
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: inline-flex; }
    .panel { display: grid; gap: 0.875rem; width: 17rem; }
    input { width: 100%; box-sizing: border-box; }
    .group { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.375rem; }
    .name { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .open { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .open:hover { text-decoration: underline; }
    .grid { display: grid; flex-basis: 100%; grid-template-columns: repeat(6, 1fr); }
    .grid button { display: grid; place-content: center; aspect-ratio: 1; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; cursor: pointer; }
    .grid button:hover:enabled, .grid button:focus-visible { background: var(--p-content-hover-background); outline: none; }
    .grid button:disabled { opacity: 0.4; cursor: default; }
    img { width: 1.875rem; height: 1.875rem; }
    p { margin: 0.5rem 0; color: var(--p-text-muted-color); text-align: center; }
  `,
})
export class EmotePicker {
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly view = inject(View);
  readonly pick = output<string>();
  protected readonly popover = viewChild.required(Popover);
  protected readonly words = signal('');
  protected readonly groups = computed(() => {
    const found = EMOTES.filter((emote) => emote.name.toLowerCase().includes(this.words().trim().toLowerCase()));
    const locked = !this.channels.subscriptions()[this.chat.channelId() ?? ''];
    return [{ name: 'For everybody', locked: false, emotes: found.filter((emote) => !emote.subscribers) }, { name: 'For subscribers', locked, emotes: found.filter((emote) => emote.subscribers) }].filter((group) => group.emotes.length);
  });

  protected first(): void {
    const group = this.groups().find((own) => !own.locked);
    if (group) this.choose(group.emotes[0].name);
  }

  protected choose(name: string): void {
    this.popover().hide();
    this.pick.emit(name);
  }

  protected subscribe(): void {
    this.popover().hide();
    this.view.dialog.set({ kind: 'subscribe', channelId: this.chat.channelId() ?? '' });
  }
}
