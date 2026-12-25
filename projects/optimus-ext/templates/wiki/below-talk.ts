import { Component, computed, inject, input } from '@angular/core';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Face } from './parts';
import { RemarkEditor } from './remark-editor';
import { RemarkThread } from './remark-thread';
import { Talk } from './talk';

/** What people said about the page as a whole. */
@Component({
  selector: 'ox-wiki-below-talk',
  imports: [Face, RemarkEditor, RemarkThread],
  template: `
    <h2 class="sub">Comments @if (threads().length) { <span class="muted number">{{ threads().length }}</span> }</h2>
    @for (own of threads(); track own.id) { <ox-wiki-thread [remark]="own" [doc]="doc()" /> }
    @if (doc().talk) { <div class="line new"><ox-wiki-face size="small" [id]="desk.viewer()" /><ox-wiki-remark-editor class="grow" [doc]="doc()" [key]="'below-' + doc().id" (sent)="talk.say(doc(), $event)" /></div> }
    @else { <p class="muted">Comments are closed on this page.</p> }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; } .new { align-items: flex-start; gap: 0.625rem; } .new ox-wiki-face { margin-top: 0.4375rem; } h2 span { font-weight: 400; }`],
})
export class BelowTalk {
  protected readonly desk = inject(Desk);
  protected readonly talk = inject(Talk);
  readonly doc = input.required<Doc>();
  protected readonly threads = computed(() => this.talk.below(this.doc().id));
}
