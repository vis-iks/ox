import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Drafts, type Draft } from './drafts';
import { excerpt } from './model';
import { Ago, Face, Labels } from './parts';
import { BADGES, PEOPLE } from './people';
import { Forum } from './store';
import { TopicTable } from './topic-table';

const PAGE = `
  :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 60rem; margin: 0 auto; padding: 1.25rem 1.5rem 5rem; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
  h2 { margin: 0.75rem 0 0; font-size: 1.125rem; font-weight: 600; }
  ul { display: grid; margin: 0; padding: 0; list-style: none; }
  .row { display: flex; align-items: flex-start; gap: 0.875rem; padding: 0.875rem 0; border-top: 1px solid var(--p-content-border-color); }
  .row > div { display: grid; flex: 1; justify-items: start; gap: 0.25rem; min-width: 0; }
  .muted { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; overflow-wrap: anywhere; }
  .title { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
  .title:hover { color: var(--p-primary-color); }
  .title:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  @media (max-width: 40rem) { :host { padding: 0.875rem 0.875rem 5rem; } }
`;

/** Topics that only the people in them can read. */
@Component({
  selector: 'ox-forum-messages',
  imports: [Button, OxEmptyState, TopicTable],
  template: `
    <header><h1>Messages</h1><p-button size="small" icon="pi pi-plus" label="New message" (onClick)="drafts.newMessage()" /></header>
    @if (forum.messages().length) { <ox-forum-topics [topics]="forum.messages()" /> } @else { <ox-empty-state icon="pi pi-envelope" title="No messages yet" text="Write somebody without the whole forum reading along." actionLabel="New message" (onAction)="drafts.newMessage()" /> }
  `,
  styles: PAGE,
})
export class MessagesPage {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
}

/** What you kept for later: posts with a bookmark, and what you did not finish. */
@Component({
  selector: 'ox-forum-kept',
  imports: [Ago, Button, Face, Labels, OxEmptyState],
  template: `
    <h1>Bookmarks and drafts</h1>
    @if (drafts.kept().length) {
      <h2>Drafts</h2>
      <ul>
        @for (draft of drafts.kept(); track draft.id) {
          <li class="row">
            <div><button type="button" class="title" (click)="drafts.show(draft.id)">{{ nameOf(draft) }}</button><p class="muted">{{ part(draft.html) }}</p></div>
            <ox-forum-ago class="muted" [at]="draft.at" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Throw away ' + nameOf(draft)" (onClick)="drafts.drop(draft.id)" />
          </li>
        }
      </ul>
      <h2>Bookmarks</h2>
    }
    @if (forum.bookmarks().length) {
      <ul>
        @for (own of forum.bookmarks(); track own.post.id) {
          <li class="row">
            <ox-forum-face [name]="own.post.author" />
            <div>
              <button type="button" class="title" (click)="forum.go({ page: 'topic', id: own.topic.id, post: own.post.id })">{{ own.post.bookmark!.note || own.topic.title }}</button>
              <p class="muted">{{ own.post.author }}: {{ part(own.post.html) }}</p>
              <ox-forum-labels [category]="own.topic.category" />
              @if (own.post.bookmark!.remind; as remind) { <p class="muted"><i class="pi pi-clock" aria-hidden="true"></i> {{ when(remind) }}</p> }
            </div>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-bookmark-fill" ariaLabel="Remove the bookmark" (onClick)="forum.bookmark(own.topic.id, own.post.id, undefined)" />
          </li>
        }
      </ul>
    } @else {
      <ox-empty-state icon="pi pi-bookmark" title="No bookmarks yet" text="Press the bookmark under a post, and pick when you want to hear about it." actionLabel="Show the latest topics" (onAction)="forum.go({ page: 'list', view: 'latest' })" />
    }
  `,
  styles: PAGE,
})
export class KeptPage {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);

  protected part(html: string): string {
    return excerpt(html, [], 160);
  }

  protected nameOf(draft: Draft): string {
    const topic = this.forum.topic(draft.topic ?? '')?.title ?? '';
    return draft.kind === 'reply' ? `Reply in "${topic}"` : draft.kind === 'edit' ? `Edit in "${topic}"` : draft.title.trim() || (draft.kind === 'topic' ? 'New topic' : 'New message');
  }

  protected when(at: number): string {
    return new Date(at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  }
}

/** Every badge and who has it. */
@Component({
  selector: 'ox-forum-badges',
  imports: [Avatar, OxNameColor],
  template: `
    <h1>Badges</h1>
    <p class="muted">You get them by taking part. Nobody hands them out.</p>
    <ul>
      @for (own of badges; track own.badge.id) {
        <li class="row">
          <i [class]="own.badge.icon + ' mark ' + own.badge.rank" aria-hidden="true"></i>
          <div><strong>{{ own.badge.name }}</strong><p class="muted">{{ own.badge.text }}</p></div>
          <span class="faces">@for (name of own.people.slice(0, 6); track name) { <button type="button" [attr.aria-label]="name" [title]="name" (click)="forum.go({ page: 'user', name, tab: 'badges' })"><p-avatar shape="circle" [label]="name.charAt(0)" [oxNameColor]="name" aria-hidden="true" /></button> } @if (own.people.length > 6) { <span class="muted">and {{ own.people.length - 6 }} more</span> } @if (!own.people.length) { <span class="muted">Nobody yet</span> }</span>
        </li>
      }
    </ul>
  `,
  styles: [
    PAGE,
    `
      .row { align-items: center; }
      .mark { display: grid; flex: none; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; background: var(--p-content-hover-background); }
      .gold { color: var(--p-yellow-600); }
      .silver { color: var(--p-text-muted-color); }
      .bronze { color: var(--p-orange-600); }
      .faces { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.25rem; }
      .faces button { padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
      .faces button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
      @media (max-width: 40rem) { .row { flex-wrap: wrap; } .faces { flex-basis: 100%; justify-content: flex-start; padding-inline-start: 3.375rem; } }
    `,
  ],
})
export class BadgesPage {
  protected readonly forum = inject(Forum);
  protected readonly badges = BADGES.map((badge) => ({ badge, people: PEOPLE.filter((own) => own.badges.includes(badge.id)).map((own) => own.name) }));
}
