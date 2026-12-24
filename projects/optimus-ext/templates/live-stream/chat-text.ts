import { Component, computed, input } from '@angular/core';
import { ME, tokens } from './model';
import { EMOTE_NAMES, emotePicture } from './pictures';

/** The words of a message, with its emotes as pictures and names standing out. */
@Component({
  selector: 'ox-live-stream-text',
  template: `
    @for (token of parts(); track $index) {
      @switch (token.kind) {
        @case ('emote') { <img [src]="picture(token.text)" [alt]="token.text" [attr.title]="token.text" /> }
        @case ('name') { <span class="name" [class.me]="isMe(token.text)">{{ token.text }}</span> }
        @case ('link') { <a [href]="token.text" target="_blank" rel="noopener noreferrer nofollow">{{ token.text }}</a> }
        @default { <span class="plain">{{ token.text }}</span> }
      }
    }
  `,
  styles: `
    img { width: 1.75em; height: 1.75em; margin: -0.375em 0.125em; vertical-align: middle; }
    .plain { white-space: pre-wrap; }
    .name { font-weight: 600; }
    .me { padding: 0 0.25em; border-radius: 4px; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    a { color: var(--p-primary-color); }
  `,
})
export class ChatText {
  readonly text = input.required<string>();
  protected readonly parts = computed(() => tokens(this.text(), EMOTE_NAMES));
  protected readonly picture = emotePicture;

  protected isMe(name: string): boolean {
    return name.toLowerCase().startsWith(`@${ME}`);
  }
}
