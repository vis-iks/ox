import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Drafts } from './drafts';
import { type Post, type Topic, excerpt } from './model';
import { Face, Name } from './parts';
import { ME, personOf } from './people';
import { PollCard } from './poll';
import { Forum } from './store';

export type Ask = 'flag' | 'history' | 'bookmark';

const DEEDS: Readonly<Record<NonNullable<Post['deed']>, { readonly icon: string; readonly text: string }>> = {
  closed: { icon: 'pi pi-lock', text: 'closed this topic' },
  opened: { icon: 'pi pi-lock-open', text: 'opened this topic again' },
  pinned: { icon: 'pi pi-thumbtack', text: 'pinned this topic' },
  unpinned: { icon: 'pi pi-thumbtack', text: 'took the pin off' },
  moved: { icon: 'pi pi-folder', text: 'moved this topic' },
  split: { icon: 'pi pi-arrow-up-right', text: 'moved' },
};

/** One post of a topic with everything you can do to it. */
@Component({
  selector: 'ox-forum-post',
  imports: [Button, Checkbox, Face, FormsModule, Menu, Name, OxFocusBack, OxRichTextView, OxTimeAgo, PollCard, Popover, Tag, Tooltip],
  host: { '[class.answer]': 'topic().solution === post().id', '[class.deed]': '!!post().deed' },
  template: `
    @let own = post();
    @if (own.deed; as deed) {
      <p class="line"><i [class]="deeds[deed].icon" aria-hidden="true"></i><span><ox-forum-name [name]="own.author" /> {{ deeds[deed].text }} {{ own.html }}</span><ox-time-ago class="muted" [at]="own.at" format="narrow" /></p>
    } @else if (own.deletedBy) {
      <p class="line muted"><i class="pi pi-trash" aria-hidden="true"></i>{{ own.author === me ? 'You deleted this post.' : 'A moderator deleted this post.' }}<p-button size="small" severity="secondary" [text]="true" label="Bring it back" (onClick)="forum.recover(topic().id, own.id)" /></p>
    } @else {
      <div class="gutter">
        @if (picking()) { <p-checkbox [binary]="true" [ariaLabel]="'Select the post by ' + own.author" [ngModel]="picked()" (onChange)="onPick.emit()" /> }
        <ox-forum-face size="large" [name]="own.author" />
      </div>
      <div class="body">
        <header>
          <ox-forum-name [name]="own.author" />
          @if (person().moderator) { <i class="pi pi-shield" role="img" aria-label="Moderator" title="Moderator"></i> }
          @if (person().title && person().title !== 'Moderator') { <span class="muted">{{ person().title }}</span> }
          @if (topic().solution === own.id) { <p-tag severity="success" value="Answer" /> }
          <span class="end muted">
            @if (parent(); as parent) {
              <button type="button" class="quiet" [attr.aria-expanded]="showParent()" [attr.aria-label]="'An answer to ' + parent.author" (click)="showParent.set(!showParent())"><i class="pi pi-reply" aria-hidden="true"></i> <span class="wide">{{ parent.author }}</span></button>
            }
            @if (own.revisions?.length) {
              <button type="button" class="quiet" [attr.aria-label]="'Changed ' + own.revisions!.length + ' times, show the history'" (click)="onAsk.emit('history')"><i class="pi pi-pencil" aria-hidden="true"></i> {{ own.revisions!.length }}</button>
            }
            <button type="button" class="quiet" title="Share this post" (click)="forum.copyLink(topic().id, number())"><ox-time-ago [at]="own.at" format="narrow" /></button>
          </span>
        </header>
        @if (showParent() && parent(); as parent) {
          <div class="other"><span class="line"><ox-forum-name [name]="parent.author" /><button type="button" class="quiet muted" (click)="onJump.emit(parent.id)">Go to it</button></span>{{ part(parent.html) }}</div>
        }
        <ox-rich-text-view class="text" mentionLinks [html]="own.html" (onMention)="forum.goTo($event)" />
        @if (own.poll; as poll) {
          <ox-forum-poll [poll]="poll" [canClose]="own.author === me || moderator" (onVote)="forum.vote(topic().id, own, $event)" (onClose)="forum.closePoll(topic().id, own)" />
        }
        @if (own.flagged) { <p class="muted note"><i class="pi pi-flag-fill" aria-hidden="true"></i> You flagged this post: {{ own.flagged.toLowerCase() }}.</p> }
        <footer>
          @if (replies().length) {
            <button type="button" class="quiet muted replies" [attr.aria-expanded]="showReplies()" (click)="showReplies.set(!showReplies())">{{ replies().length }} {{ replies().length === 1 ? 'reply' : 'replies' }} <i [class]="showReplies() ? 'pi pi-chevron-up' : 'pi pi-chevron-down'" aria-hidden="true"></i></button>
          }
          <span class="acts">
            @if (own.likes.length) {
              <button type="button" class="quiet muted count" [attr.aria-label]="own.likes.length + ' likes, show who'" (click)="who.toggle($event)">{{ own.likes.length }}</button>
              <p-popover #who [ariaLabel]="'Who liked this'"><div class="who">@for (name of own.likes; track name) { <span><ox-forum-face [name]="name" /> {{ name }}</span> }</div></p-popover>
            }
            @if (own.author !== me) {
              <p-button [class]="own.likes.includes(me) ? 'liked' : ''" size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="own.likes.includes(me) ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="own.likes.includes(me) ? 'Take your like back' : 'Like'" [pTooltip]="own.likes.includes(me) ? 'Take your like back' : 'Like'" tooltipPosition="top" (onClick)="forum.like(topic().id, own)" />
            } @else if (own.likes.length) {
              <i class="pi pi-heart mine" aria-hidden="true"></i>
            }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="own.bookmark ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [ariaLabel]="own.bookmark ? 'Change the bookmark' : 'Bookmark'" [pTooltip]="own.bookmark ? own.bookmark.note || 'Bookmarked' : 'Bookmark'" tooltipPosition="top" (onClick)="onAsk.emit('bookmark')" />
            @if (canSolve()) {
              <p-button size="small" [severity]="topic().solution === own.id ? 'success' : 'secondary'" [text]="true" icon="pi pi-check-circle" [label]="topic().solution === own.id ? 'Answer' : ''" [ariaLabel]="topic().solution === own.id ? 'No longer the answer' : 'This is the answer'" [pTooltip]="topic().solution === own.id ? 'No longer the answer' : 'This is the answer'" tooltipPosition="top" (onClick)="forum.solve(topic().id, own.id)" />
            }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" ariaLabel="More" aria-haspopup="menu" (onClick)="menu().toggle($event)" />
            <p-menu #more [popup]="true" [model]="acts()" appendTo="body" />
            @if (!topic().closed || moderator) {
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-reply" label="Reply" (onClick)="drafts.reply(topic().id, own.id)" />
            }
          </span>
        </footer>
        @if (showReplies()) {
          <div class="under">
            @for (reply of replies(); track reply.id) {
              <div class="other"><span class="line"><ox-forum-name [name]="reply.author" /><ox-time-ago class="muted" [at]="reply.at" format="narrow" /><button type="button" class="quiet muted" (click)="onJump.emit(reply.id)">Go to it</button></span>{{ part(reply.html) }}</div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: `
    :host { display: flex; gap: 1rem; padding: 1.25rem 0 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    :host(.answer) .body { padding-inline-start: 1rem; border-inline-start: 2px solid var(--p-green-500); }
    .gutter { display: grid; flex: none; align-content: start; justify-items: center; gap: 0.75rem; }
    .body { flex: 1; min-width: 0; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    header, .line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; margin: 0; }
    :host(.deed) { padding: 0.75rem 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    :host(.deed) .line { width: 100%; }
    :host(.deed) .line > ox-time-ago { margin-inline-start: auto; }
    header > i { color: var(--p-primary-color); font-size: 0.875rem; }
    .end { display: flex; align-items: center; gap: 0.75rem; margin-inline-start: auto; }
    .quiet { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
    .quiet.muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .quiet:hover { color: var(--p-text-color); }
    .quiet:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .quiet i { font-size: 0.75rem; }
    .text { margin-top: 0.5rem; }
    .text ::ng-deep img { width: 100%; max-width: 36rem; aspect-ratio: 40 / 21; margin-top: 0.75rem; object-fit: cover; }
    .note { display: flex; align-items: center; gap: 0.5rem; margin: 0.75rem 0 0; }
    footer { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.5rem; }
    .acts { display: flex; align-items: center; margin-inline-start: auto; }
    .count { padding: 0.25rem 0.125rem; font-variant-numeric: tabular-nums; }
    .mine { padding-inline: 0.375rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .liked ::ng-deep .p-button { color: var(--p-red-500); }
    .who { display: grid; gap: 0.5rem; max-height: 16rem; overflow-y: auto; }
    .who > span { display: flex; align-items: center; gap: 0.5rem; }
    .other { display: grid; gap: 0.25rem; padding: 0.625rem 0.875rem; border-inline-start: 2px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875rem; line-height: 1.5; }
    .other .line { color: var(--p-text-color); }
    header + .other { margin-top: 0.5rem; }
    .under { display: grid; gap: 0.75rem; margin-top: 0.5rem; }
    @media (max-width: 40rem) { :host { flex-wrap: wrap; gap: 0.75rem; } .gutter { display: none; } .body { flex-basis: 100%; } .wide { display: none; } :host(.answer) .body { padding-inline-start: 0.75rem; } }
  `,
})
export class PostView {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  protected readonly me = ME;
  protected readonly moderator = !!personOf(ME).moderator;
  protected readonly deeds = DEEDS;
  readonly topic = input.required<Topic>();
  readonly post = input.required<Post>();
  readonly number = input.required<number>();
  /** Shows a box, to put posts in a topic of their own. */
  readonly picking = input(false);
  readonly picked = input(false);
  readonly onPick = output<void>();
  readonly onAsk = output<Ask>();
  readonly onJump = output<string>();
  protected readonly menu = viewChild.required<Menu>('more');
  protected readonly showParent = signal(false);
  protected readonly showReplies = signal(false);
  protected readonly person = computed(() => personOf(this.post().author));
  protected readonly parent = computed(() => this.topic().posts.find((own) => own.id === this.post().replyTo) ?? null);
  protected readonly replies = computed(() => this.topic().posts.filter((own) => own.replyTo === this.post().id && !own.deletedBy));
  protected readonly canSolve = computed(() => !!this.forum.category(this.topic().category)?.answers && this.post() !== this.topic().posts[0]);
  protected readonly acts = computed<MenuItem[]>(() => {
    const [topic, post] = [this.topic(), this.post()];
    const mine = post.author === ME || this.moderator;
    return [
      { label: 'Copy the link', icon: 'pi pi-link', command: () => this.forum.copyLink(topic.id, this.number()) },
      ...(post.revisions?.length ? [{ label: 'History', icon: 'pi pi-history', command: () => this.onAsk.emit('history') }] : []),
      ...(post.author === ME ? [] : [{ label: post.flagged ? 'Flagged' : 'Flag', icon: 'pi pi-flag', disabled: !!post.flagged, command: () => this.onAsk.emit('flag') }]),
      ...(mine ? [{ label: 'Edit', icon: 'pi pi-pencil', command: () => this.drafts.edit(topic.id, post) }, { label: 'Delete', icon: 'pi pi-trash', disabled: post === topic.posts[0], command: () => this.forum.remove(topic.id, post) }] : []),
    ];
  });

  protected part(html: string): string {
    return excerpt(html, [], 280);
  }
}
