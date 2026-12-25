import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxMessageBubble } from 'optimus-ext/message-bubble';
import { Draft } from './draft';
import { LOOK } from './look';
import type { FeedbackApi } from './model';
import { since } from './words';

/** One thing you sent: where it stands, and the talk about it. */
@Component({
  selector: 'ox-feedback-sent',
  imports: [Button, FormsModule, OxMessageBubble, Tag, Textarea],
  template: `
    @if (own(); as one) {
      <div class="head"><p class="strong">{{ one.title }}</p><div class="line small muted"><p-tag [severity]="one.state.tone" [value]="one.state.name" />Number {{ one.number }}, sent {{ since(one.at) }}</div></div>
      <div class="talk" role="log" aria-label="What was said">
        @for (said of one.talk; track said.id) { <ox-message-bubble [mine]="said.mine" [author]="said.mine ? '' : said.by" [text]="said.text" [meta]="since(said.at)" /> }
        @empty { <p class="muted small">Nobody answered yet. We look at it within two working days.</p> }
      </div>
      <form (submit)="$event.preventDefault(); send()">
        <textarea pTextarea [autoResize]="true" rows="1" aria-label="Your answer" placeholder="Say something more" [ngModelOptions]="{ standalone: true }" [ngModel]="text()" (ngModelChange)="text.set($event)" (keydown.enter)="$event.preventDefault(); send()"></textarea>
        <p-button type="submit" icon="pi pi-send" ariaLabel="Send" title="Send" [disabled]="!text().trim()" />
      </form>
    }
  `,
  styles: [LOOK, `
    .head { display: grid; gap: 0.375rem; overflow-wrap: anywhere; }
    .talk { display: grid; gap: 0.75rem; }
    form { display: flex; align-items: flex-end; gap: 0.5rem; }
    textarea { flex: 1; min-width: 0; max-height: 8rem; }
    p-tag { --p-tag-font-size: 0.75rem; --p-tag-font-weight: 500; }
  `],
})
export class SentView {
  readonly api = input.required<FeedbackApi>();
  private readonly draft = inject(Draft);
  protected readonly own = computed(() => this.api().mine().find(({ id }) => id === this.draft.looking()));
  protected readonly text = signal('');
  protected readonly since = since;

  constructor() {
    // Also when an answer comes in while you look.
    effect(() => {
      const own = this.own();
      if (own?.news) untracked(() => this.api().seen(own.id));
    });
  }
  protected send(): void {
    if (!this.text().trim() || !this.own()) return;
    this.api().answer(this.own()!.id, this.text().trim());
    this.text.set('');
  }
}
