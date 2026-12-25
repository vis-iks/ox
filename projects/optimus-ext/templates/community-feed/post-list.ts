import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { nextVote } from 'optimus-ext/vote';
import type { Order, Post } from './model';
import { PostCard } from './post-card';
import { Feed } from './store';

const PART = 8;
const ORDERS: readonly { readonly value: Order; readonly label: string }[] = [{ value: 'best', label: 'Best' }, { value: 'hot', label: 'Hot' }, { value: 'new', label: 'New' }, { value: 'top', label: 'Top' }, { value: 'rising', label: 'Rising' }];
const PERIODS = [{ days: 1, label: 'Today' }, { days: 7, label: 'This week' }, { days: 30, label: 'This month' }, { days: 10_000, label: 'All time' }];

/** The order of a feed, and how much room a post gets. */
@Component({
  selector: 'ox-community-feed-sort',
  imports: [FormsModule, Select, SelectButton],
  template: `
    <p-select size="small" ariaLabel="Order" [options]="orders" optionLabel="label" optionValue="value" [ngModel]="feed.order()" (ngModelChange)="feed.order.set($event)" />
    @if (feed.order() === 'top') { <p-select size="small" ariaLabel="Period" [options]="periods" optionLabel="label" optionValue="days" [ngModel]="feed.days()" (ngModelChange)="feed.days.set($event)" /> }
    <p-selectbutton size="small" ariaLabel="View" [options]="views" optionValue="value" optionLabel="label" [allowEmpty]="false" [ngModel]="feed.view()" (ngModelChange)="feed.view.set($event)"><ng-template #item let-own><i [class]="own.icon" [attr.aria-label]="own.label" [title]="own.label"></i></ng-template></p-selectbutton>
  `,
  styles: `:host { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }`,
})
export class SortBar {
  protected readonly feed = inject(Feed);
  protected readonly orders = [...ORDERS];
  protected readonly periods = PERIODS;
  protected readonly views = [{ value: 'cards', label: 'Cards', icon: 'pi pi-th-large' }, { value: 'compact', label: 'Compact', icon: 'pi pi-list' }];
}

/** Posts below each other: more come when you get near the end, and J and K go through them. */
@Component({
  selector: 'ox-community-feed-posts',
  imports: [PostCard, Skeleton],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    @for (post of shown(); track post.id) {
      <ox-community-feed-card [class.at]="post.id === cursor()" [attr.data-post]="post.id" [post]="post" [compact]="feed.view() === 'compact'" [inside]="inside()" />
    }
    @if (shown().length < posts().length) {
      <div class="wait" role="status" aria-label="Loading more posts">@for (row of [1, 2]; track row) { <div><p-skeleton width="40%" height="0.875rem" /><p-skeleton width="75%" height="1.25rem" /><p-skeleton height="4rem" /></div> }</div>
    } @else if (posts().length > 3) {
      <p>That is everything for now.</p>
    }
    <span #end></span>
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); }
    ox-community-feed-card { padding-block: 0.25rem; border-top: 1px solid var(--p-content-border-color); scroll-margin: 4rem; }
    ox-community-feed-card:first-child { border-top: 0; }
    .at { box-shadow: -2px 0 var(--p-primary-color); }
    .wait { display: grid; gap: 1.5rem; padding: 1rem; border-top: 1px solid var(--p-content-border-color); }
    .wait > div { display: grid; gap: 0.5rem; }
    p { margin: 0; padding: 1.5rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875rem; text-align: center; }
  `,
})
export class PostList {
  protected readonly feed = inject(Feed);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly posts = input.required<readonly Post[]>();
  readonly inside = input(false);
  /** Starts at the top again when another list comes in, not when a post changes. */
  private readonly count = linkedSignal<string, number>({ source: () => JSON.stringify([this.feed.place(), this.feed.order(), this.feed.days()]), computation: () => PART });
  protected readonly cursor = signal<string | null>(null);
  protected readonly shown = computed(() => this.posts().slice(0, this.count()));
  private readonly end = viewChild.required<ElementRef<HTMLElement>>('end');
  private readonly busy = signal(false);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && this.more(watch), { rootMargin: '400px' });
      watch.observe(this.end().nativeElement);
      destroy.onDestroy(() => watch.disconnect());
    });
  }

  private more(watch: IntersectionObserver): void {
    if (this.busy() || this.shown().length >= this.posts().length) return;
    this.busy.set(true);
    this.feed.later(() => {
      this.busy.set(false);
      this.count.update((count) => count + PART);
      // Looks again, for when the end is still in sight.
      watch.unobserve(this.end().nativeElement);
      watch.observe(this.end().nativeElement);
    }, 500);
  }

  protected key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const index = this.shown().findIndex((post) => post.id === this.cursor());
    const post = this.shown()[index];
    if (event.key === 'j' || event.key === 'k') {
      const next = this.shown()[Math.max(0, Math.min(index + (event.key === 'j' ? 1 : -1), this.shown().length - 1))];
      if (!next) return;
      this.cursor.set(next.id);
      const card = this.host.querySelector<HTMLElement>(`[data-post="${next.id}"]`);
      card?.querySelector<HTMLElement>('.title')?.focus({ preventScroll: true });
      card?.scrollIntoView?.({ block: 'nearest' });
    } else if (!post) return;
    else if (event.key === 'a') this.feed.vote(post.id, nextVote(post.vote, 1));
    else if (event.key === 'z') this.feed.vote(post.id, nextVote(post.vote, -1));
    else if (event.key === 'o') this.feed.go({ page: 'post', id: post.id });
    else if (event.key === 's') this.feed.save(post.id);
    else if (event.key === 'h') this.feed.hide(post.id);
    else return;
    event.preventDefault();
  }
}
