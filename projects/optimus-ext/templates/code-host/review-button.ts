import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { isRichTextEmpty } from 'optimus-ext/rich-text';
import { Editor } from './editor';
import { LOOK } from './look';
import { ME, type Topic } from './model';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { count } from './text-tools';

const WAYS = [{ id: 'comment', text: 'Only a comment' }, { id: 'approved', text: 'Approve' }, { id: 'changes', text: 'Ask for changes' }] as const;

/** Sends your review: what you think of the whole, with the comments you left on lines. */
@Component({
  selector: 'ox-code-host-review',
  imports: [Button, Editor, FormsModule, OxFocusBack, Popover, RadioButton],
  template: `
    <p-button size="small" icon="pi pi-chevron-down" iconPos="right" [label]="pending() ? 'Send review (' + pending() + ')' : 'Review'" (onClick)="panel.toggle($event)" />
    <p-popover #panel ariaLabel="Your review" appendTo="body">
      <div class="stack panel">
        <span class="strong">Your review</span>
        @if (pending()) { <span class="muted small">{{ words(pending(), 'comment') }} in the files will be sent with it.</span> }
        <ox-code-host-editor low focused label="Your review" placeholder="What do you think of the whole?" optional [send]="null" [key]="key()" (changed)="html.set($event)" />
        <div class="stack tight" role="radiogroup" aria-label="What you decide">
          @for (way of ways; track way.id) { <span class="line"><p-radiobutton name="way" [inputId]="'way-' + way.id" [value]="way.id" [disabled]="mine() && way.id !== 'comment'" [ngModel]="decision()" (ngModelChange)="decision.set($event)" /><label [for]="'way-' + way.id">{{ way.text }}</label></span> }
        </div>
        @if (mine()) { <span class="muted small">You cannot approve your own pull request.</span> }
        <p-button class="send" size="small" label="Send review" [disabled]="!ready()" (onClick)="send()" />
      </div>
    </p-popover>
  `,
  styles: [LOOK, `.panel { width: min(26rem, 82vw); } .send { justify-self: end; }`],
})
export class ReviewButton {
  private readonly pulls = inject(Pulls);
  private readonly repo = inject(Repo);
  readonly topic = input.required<Topic>();
  protected readonly ways = WAYS;
  protected readonly words = count;
  protected readonly decision = signal<'comment' | 'approved' | 'changes'>('comment');
  protected readonly key = computed(() => `review-${this.topic().number}`);
  protected readonly html = signal('');
  protected readonly mine = computed(() => this.topic().author === ME);
  protected readonly pending = computed(() => this.topic().change!.threads.filter((thread) => thread.pending).length);
  protected readonly ready = computed(() => this.decision() === 'approved' || this.pending() > 0 || !isRichTextEmpty(this.html()));
  private readonly panel = viewChild.required(Popover);

  protected send(): void {
    const { number } = this.topic();
    this.pulls.review(number, this.decision(), isRichTextEmpty(this.html()) ? '' : this.html());
    this.repo.drafts.delete(this.key());
    this.html.set('');
    this.decision.set('comment');
    this.panel().hide();
    this.repo.go({ tab: 'pulls', topic: number });
    this.repo.say('Your review is sent');
  }
}
