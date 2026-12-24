import { Component, computed, inject, input, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { nextVote } from 'optimus-ext/vote';
import { Comments } from './comments';
import { PostCard } from './post-card';
import { Feed } from './store';

/** A post with everything people said about it. */
@Component({
  selector: 'ox-community-feed-post',
  imports: [Button, Comments, OxEmptyState, PostCard],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="Back" (onClick)="feed.back()" />
    @if (post(); as own) {
      @if (own.removed) {
        <ox-empty-state icon="pi pi-times-circle" title="A moderator removed this post" [text]="own.removed + '.'" [actionLabel]="feed.moderates(own.community) ? 'Bring it back' : 'Back'" (onAction)="feed.moderates(own.community) ? feed.judge({ post: own.id }, null) : feed.back()" />
      } @else {
        <ox-community-feed-card whole [post]="own" />
        <ox-community-feed-comments [post]="own" [focus]="comment()" />
      }
    } @else {
      <ox-empty-state icon="pi pi-inbox" title="This post is gone" text="It was deleted, or the link is wrong." actionLabel="To your feed" (onAction)="feed.go({ page: 'feed', id: 'home' })" />
    }
  `,
  styles: `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; } .back { justify-self: start; margin-inline-start: -0.625rem; }`,
})
export class PostPage {
  protected readonly feed = inject(Feed);
  readonly id = input.required<string>();
  readonly comment = input<string | undefined>();
  protected readonly post = computed(() => this.feed.post(this.id()));
  private readonly comments = viewChild(Comments);

  protected key(event: KeyboardEvent): void {
    const post = this.post();
    if (!post || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (event.key === 'a') this.feed.vote(post.id, nextVote(post.vote, 1));
    else if (event.key === 'z') this.feed.vote(post.id, nextVote(post.vote, -1));
    else if (event.key === 's') this.feed.save(post.id);
    else if (event.key === 'r') this.comments()?.write();
    else return;
    event.preventDefault();
  }
}
