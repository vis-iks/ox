import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { type Comment, type Post, excerpt } from './model';
import { PersonName } from './parts';
import { Feed } from './store';

/** What members reported, what was removed, and who did what. */
@Component({
  selector: 'ox-community-feed-queue',
  imports: [Button, FormsModule, OxEmptyState, OxTimeAgo, PersonName, SelectButton],
  template: `
    <p-selectbutton size="small" ariaLabel="Show" [options]="views" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="view()" (ngModelChange)="view.set($event)" />
    @if (view() === 'log') {
      <ul class="log">@for (deed of log(); track deed) { <li><span><ox-community-feed-person [name]="deed.who" /> {{ deed.text }}</span><ox-time-ago class="muted" [at]="deed.at" format="narrow" /></li> }</ul>
      @if (!log().length) { <ox-empty-state icon="pi pi-history" title="Nothing done yet" text="What moderators approve, remove or close is listed here." [showActionButton]="false" /> }
    } @else {
      <ul>
        @for (own of cases(); track own.comment?.id ?? own.post.id) {
          @let it = own.comment ?? own.post;
          <li>
            <span class="muted head"><i [class]="own.comment ? 'pi pi-comment' : 'pi pi-align-left'" aria-hidden="true"></i>{{ own.comment ? 'Comment' : 'Post' }} by <ox-community-feed-person [name]="it.author ?? 'somebody'" /><ox-time-ago [at]="it.at" format="narrow" /></span>
            <button type="button" class="title" (click)="feed.go({ page: 'post', id: own.post.id, comment: own.comment?.id })">{{ own.comment ? '"' + part(own.comment) + '"' : own.post.title }}</button>
            @if (!own.comment && part(own.post)) { <p class="muted">{{ part(own.post) }}</p> }
            @if (view() === 'open') { <span class="why">@for (reason of reasons(it.reports ?? []); track reason.text) { <span><i class="pi pi-flag" aria-hidden="true"></i> {{ reason.text }}@if (reason.count > 1) { × {{ reason.count }} }</span> }</span> } @else { <span class="muted">Removed: {{ it.removed }}</span> }
            <span class="acts">
              <p-button size="small" severity="secondary" [outlined]="true" [icon]="view() === 'open' ? 'pi pi-check' : 'pi pi-undo'" [label]="view() === 'open' ? 'Approve' : 'Bring it back'" (onClick)="feed.judge({ post: own.post.id, comment: own.comment?.id }, null)" />
              @if (view() === 'open') { <p-button size="small" severity="danger" [text]="true" icon="pi pi-times" label="Remove" (onClick)="feed.asking.set({ what: 'remove', post: own.post.id, comment: own.comment?.id })" /> }
            </span>
          </li>
        }
      </ul>
      @if (!cases().length) { <ox-empty-state icon="pi pi-check-circle" [title]="view() === 'open' ? 'The queue is empty' : 'Nothing was removed'" [text]="view() === 'open' ? 'Everything members reported has been looked at.' : 'What you remove stays here, so you can bring it back.'" [showActionButton]="false" /> }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    p-selectbutton { justify-self: start; }
    ul { display: grid; margin: 0; padding: 0; list-style: none; }
    li { display: grid; justify-items: start; gap: 0.5rem; padding: 1rem 0; border-top: 1px solid var(--p-content-border-color); }
    .log li { display: flex; justify-content: space-between; padding: 0.625rem 0; }
    .muted { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.375rem; }
    .title { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    .title:hover { color: var(--p-primary-color); }
    .title:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .why { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .why > span { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.625rem; border-radius: 1rem; background: color-mix(in srgb, var(--p-orange-500), transparent 88%); font-size: 0.875rem; }
    .why i { color: var(--p-orange-500); font-size: 0.75rem; }
    .acts { display: flex; gap: 0.5rem; }
  `,
})
export class ModQueue {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  protected readonly views = [{ value: 'open', label: 'To look at' }, { value: 'removed', label: 'Removed' }, { value: 'log', label: 'Log' }];
  protected readonly view = signal<'open' | 'removed' | 'log'>('open');
  protected readonly cases = computed(() => (this.view() === 'open' ? this.feed.queue(this.id()) : this.feed.removed(this.id())));
  protected readonly log = computed(() => this.feed.log().filter((deed) => deed.community === this.id()));

  protected part(own: Post | Comment): string {
    return excerpt(own.html ?? '', 160);
  }

  protected reasons(reports: readonly string[]): readonly { readonly text: string; readonly count: number }[] {
    return [...new Set(reports)].map((text) => ({ text, count: reports.filter((own) => own === text).length }));
  }
}
