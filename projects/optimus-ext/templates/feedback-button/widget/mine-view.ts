import { Component, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { Draft } from './draft';
import { LOOK } from './look';
import type { FeedbackApi, Mine } from './model';
import { KINDS } from './questions';
import { since } from './words';

/** All you sent, with where it stands. */
@Component({
  selector: 'ox-feedback-mine',
  imports: [Tag],
  template: `
    <ul>
      @for (own of api().mine(); track own.id) {
        <li><button type="button" class="pick" (click)="open(own)">
          <i [class]="kinds[own.kind].icon" aria-hidden="true"></i>
          <span class="grow"><span class="title" [class.strong]="own.news">{{ own.title }}</span><span class="line small muted"><p-tag [severity]="own.state.tone" [value]="own.state.name" />{{ since(own.at) }}</span></span>
          @if (own.news) { <span class="dot" role="img" aria-label="News"></span> }
        </button></li>
      } @empty { <li class="muted">You sent nothing yet.</li> }
    </ul>
  `,
  styles: [LOOK, `
    ul { display: grid; gap: 0.5rem; }
    .pick { align-items: flex-start; }
    .pick > i { margin-top: 0.1875rem; color: var(--p-text-muted-color); }
    .title { display: block; margin-bottom: 0.25rem; overflow-wrap: anywhere; }
    .dot { flex: none; width: 0.5rem; height: 0.5rem; margin-top: 0.4375rem; border-radius: 50%; background: var(--p-primary-color); }
    p-tag { --p-tag-font-size: 0.75rem; --p-tag-font-weight: 500; }
  `],
})
export class MineView {
  readonly api = input.required<FeedbackApi>();
  protected readonly draft = inject(Draft);
  protected readonly kinds = KINDS;
  protected readonly since = since;
  protected open(own: Mine): void {
    this.draft.looking.set(own.id);
    this.draft.view.set('one');
  }
}
