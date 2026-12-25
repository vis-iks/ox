import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Draft } from './draft';
import { LOOK } from './look';
import type { FeedbackApi, FeedbackSetup } from './model';
import { KINDS } from './questions';

/** Where it begins: what it is about, a draft to go on with, and what you sent before. */
@Component({
  selector: 'ox-feedback-start',
  imports: [Button],
  template: `
    @if (news().length) {
      <button type="button" class="pick news" (click)="look()"><i class="pi pi-comments" aria-hidden="true"></i><span class="grow"><span class="strong name">{{ news().length === 1 ? 'There is news' : 'News about ' + news().length + ' things' }}</span><span class="small">{{ news()[0].title }}</span></span><i class="pi pi-angle-right" aria-hidden="true"></i></button>
    }
    @if (setup().text) { <p class="muted">{{ setup().text }}</p> }
    @if (draft.begun()) {
      <div class="kept">
        <div class="grow"><p class="small muted">You were writing</p><p class="cut">{{ draft.title() || kinds[draft.kindId()!].name }}</p></div>
        <p-button size="small" severity="secondary" [text]="true" label="Throw away" (onClick)="draft.clear()" />
        <p-button size="small" label="Go on" (onClick)="draft.view.set('form')" />
      </div>
    }
    <ul>
      @for (id of setup().kinds; track id) {
        @let kind = kinds[id];
        <li><button type="button" class="pick" (click)="draft.begin(id)"><i [class]="kind.icon" aria-hidden="true"></i><span class="grow"><span class="strong name">{{ kind.name }}</span><span class="muted small">{{ kind.text }}</span></span><i class="pi pi-angle-right muted" aria-hidden="true"></i></button></li>
      }
    </ul>
    @if (api().mine().length && !news().length) { <button type="button" class="pick mine" (click)="draft.view.set('mine')"><i class="pi pi-history" aria-hidden="true"></i><span class="grow">What you sent</span><span class="muted small">{{ api().mine().length }}</span><i class="pi pi-angle-right muted" aria-hidden="true"></i></button> }
  `,
  styles: [LOOK, `
    ul { display: grid; gap: 0.5rem; }
    .pick > i:first-child { width: 1.5rem; color: var(--p-primary-color); font-size: 1.125rem; text-align: center; }
    .name { display: block; }
    .mine { border-color: transparent; }
    .news { border-color: transparent; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .news:hover { background: var(--p-highlight-focus-background); }
    .news > i:first-child { color: inherit; }
    .mine > i:first-child { color: var(--p-text-muted-color); }
    .kept { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .kept .grow { flex-basis: 9rem; }
  `],
})
export class StartView {
  readonly api = input.required<FeedbackApi>();
  readonly setup = input.required<FeedbackSetup>();
  protected readonly draft = inject(Draft);
  protected readonly kinds = KINDS;
  protected readonly news = computed(() => this.api().mine().filter(({ news }) => news));

  /** One goes open at once, more of them in the list. */
  protected look(): void {
    const [first, more] = this.news();
    this.draft.looking.set(more ? null : first.id);
    this.draft.view.set(more ? 'mine' : 'one');
  }
}
