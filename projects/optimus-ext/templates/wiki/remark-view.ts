import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxReactionPicker, OxReactions } from 'optimus-ext/reactions';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc, Remark } from './model';
import { Face } from './parts';
import { RemarkEditor } from './remark-editor';
import { Talk } from './talk';

/** One thing somebody said: who, when, the words, and what others think of it. */
@Component({
  selector: 'ox-wiki-remark',
  imports: [Button, Face, OxReactionPicker, OxReactions, OxRichTextView, OxTimeAgo, RemarkEditor],
  template: `
    @let own = remark();
    <ox-wiki-face size="small" [id]="own.by" />
    <div class="body">
      <div class="line head">
        <span class="line grow"><span class="strong cut">{{ desk.person(own.by).name }}</span><span class="muted small cut"><ox-time-ago [at]="own.at" />{{ own.changed ? ', changed' : '' }}</span></span>
        <span class="acts">
          <ox-reaction-picker [reactions]="own.reactions" (onReact)="talk.react(own.id, $event)" />
          @if (mine()) {
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change your comment" title="Change" (onClick)="editing.set(true)" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete your comment" title="Delete" (onClick)="talk.drop(own)" />
          }
        </span>
      </div>
      @if (editing()) { <ox-wiki-remark-editor closable focused send="Save" label="Change your comment" [doc]="doc()" [key]="'edit-' + own.id" [start]="own.html" (sent)="talk.edit(own.id, $event); editing.set(false)" (left)="editing.set(false)" /> }
      @else { <ox-rich-text-view [html]="own.html" /> }
      @if (own.reactions.length) { <ox-reactions [reactions]="own.reactions" (onReact)="talk.react(own.id, $event)" /> }
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; align-items: flex-start; gap: 0.625rem; min-width: 0; --p-oxrichtext-content-line-height: 1.5; }
      .body { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.25rem; min-width: 0; }
      .head { min-height: 1.5rem; }
      .acts { display: flex; margin-block: -0.5rem; opacity: 0; }
      :host(:hover) .acts, :host(:focus-within) .acts { opacity: 1; }
      @media (hover: none) { .acts { opacity: 1; } }
      ox-reactions { margin-top: 0.25rem; }
    `,
  ],
})
export class RemarkView {
  protected readonly desk = inject(Desk);
  protected readonly talk = inject(Talk);
  readonly remark = input.required<Remark>();
  readonly doc = input.required<Doc>();
  protected readonly editing = signal(false);
  protected readonly mine = computed(() => this.remark().by === this.desk.viewer());
}
