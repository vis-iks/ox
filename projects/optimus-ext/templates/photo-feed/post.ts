import { Component, computed, inject, input, signal } from '@angular/core';
import { OxRichTextView, richTextToPlain } from 'optimus-ext/rich-text';
import { PhotoFrame } from './frame';
import { PhotoAvatar, PhotoFollow, PhotoName } from './person';
import { PhotoStore } from './store';
import { PhotoActs, PhotoCommentField, PhotoMore } from './talk';
import { type Post, since } from './types';

/** One photo in the feed. */
@Component({
  selector: 'ox-photo-post',
  imports: [OxRichTextView, PhotoActs, PhotoAvatar, PhotoCommentField, PhotoFollow, PhotoFrame, PhotoMore, PhotoName],
  host: { role: 'article', '[attr.aria-label]': "'Photo by ' + store.person(post().by).name" },
  template: `
    @let own = post();
    <header>
      <ox-photo-avatar [who]="own.by" />
      <div class="who">
        <span><ox-photo-name [who]="own.by" /> <span class="muted" [title]="full(own.at)">{{ since(own.at) }}</span></span>
        @if (own.place) {<button type="button" class="muted" (click)="store.go('place', own.place)">{{ own.place }}</button>}
      </div>
      @if (!store.following().includes(own.by)) {<ox-photo-follow text [who]="own.by" />}
      <ox-photo-more [post]="own" />
    </header>
    <ox-photo-frame [post]="own" />
    <div class="words">
      <ox-photo-acts [post]="own" (onTalk)="store.openId.set(own.id)" />
      <div class="caption" [class.cut]="long() && !whole()"><ox-photo-name [who]="own.by" /> <ox-rich-text-view mentionLinks [html]="own.caption" (onMention)="store.openMention($event)" /></div>
      @if (long() && !whole()) {<button type="button" class="muted" (click)="whole.set(true)">more</button>}
      @if (own.comments.length; as count) {
        <button type="button" class="muted" (click)="store.openId.set(own.id)">{{ count === 1 ? 'See the comment' : 'See all ' + count + ' comments' }}</button>
      }
      <ox-photo-comment-field [post]="own" />
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; padding-bottom: 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    header { display: flex; align-items: center; gap: 0.625rem; }
    .who { display: grid; flex: 1; justify-items: start; min-width: 0; line-height: 1.35; }
    .who > span { display: flex; align-items: baseline; gap: 0.375rem; }
    .muted { padding: 0; border: 0; background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-align: start; }
    button.muted { cursor: pointer; }
    button.muted:hover { color: var(--p-text-color); }
    button.muted:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    ox-photo-frame { border-radius: var(--p-content-border-radius); }
    .words { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start; gap: 0.25rem; }
    .words > :is(ox-photo-acts, ox-photo-comment-field) { justify-self: stretch; }
    /* In a line of text a name is a link, without the ground of a chip. */
    ox-rich-text-view ::ng-deep .ox-rich-text-mention { padding: 0; background: none; }
    .caption { line-height: 1.5; overflow-wrap: anywhere; }
    .caption.cut { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
    @media (max-width: 40rem) { header, .words { padding-inline: 1rem; } ox-photo-frame { border-radius: 0; } }
  `,
})
export class PhotoPost {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  protected readonly since = since;
  protected readonly whole = signal(false);
  protected readonly long = computed(() => richTextToPlain(this.post().caption).length > 130);

  protected full(at: number): string {
    return new Date(at).toLocaleString('en-GB');
  }
}
