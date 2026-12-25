import { Component, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Menu } from '@openng/optimus-ui/menu';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { OxRichText, OxRichTextToolbar, OxRichTextView, RICH_TEXT_CHAT_TOOLS, richTextToPlain } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { OxVote } from 'optimus-ext/vote';
import { type Post, excerpt, short, total } from './model';
import { AwardList, Mark, PersonName, PlaceName } from './parts';
import { AWARDS, ME } from './people';
import { PostMedia } from './post-media';
import { Feed } from './store';

/** One post: a card in a feed, a line in the compact view, or the whole of it on its own page. */
@Component({
  selector: 'ox-community-feed-card',
  imports: [AwardList, Button, ContextMenu, FormsModule, Mark, Menu, OxContextMenuTrigger, OxRichText, OxRichTextToolbar, OxRichTextView, OxTimeAgo, OxVote, PersonName, PlaceName, PostMedia],
  host: { '[class.compact]': 'compact()', '[class.whole]': 'whole()', '[class.seen]': 'post().seen && !whole()' },
  template: `
    @let own = post();
    <article [attr.aria-labelledby]="'title-' + own.id" [oxContextMenuTrigger]="whole() ? null : right">
      @if (compact()) {
        <ox-vote [score]="own.score + own.vote" [vote]="own.vote" (onVote)="feed.vote(own.id, $event.vote)" />
        <span class="thumb" aria-hidden="true">@if (thumb(); as src) { <img [class.covered]="own.spoiler || own.sensitive" [src]="src" alt="" /> } @else { <i [class]="icon()"></i> }</span>
      }
      <div class="body">
        <header>
          @if (!inside()) { <ox-community-feed-mark [id]="own.community" [size]="compact() ? '1.25rem' : '1.75rem'" /><ox-community-feed-place [id]="own.community" /><span class="by" aria-hidden="true">·</span> }
          <ox-community-feed-person [class.by]="!inside()" [name]="own.author" />
          @if (feed.community(own.community)?.moderators?.includes(own.author)) { <i class="pi pi-shield" [class.by]="!inside()" role="img" aria-label="Moderator" title="Moderator"></i> }
          <span aria-hidden="true">·</span><ox-time-ago [at]="own.at" format="narrow" />
          @if (own.edited) { <span>changed</span> }
          @if (pinned()) { <span class="state"><i class="pi pi-thumbtack" aria-hidden="true"></i> Pinned</span> }
          @if (own.locked) { <span class="state"><i class="pi pi-lock" aria-hidden="true"></i> Closed</span> }
          <p-button class="more" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for ' + own.title" aria-haspopup="menu" (onClick)="moreMenu.toggle($event)" />
        </header>
        <div class="titles">
          @if (whole()) { <h1 [id]="'title-' + own.id">{{ own.title }}</h1> } @else { <h2 [id]="'title-' + own.id"><button type="button" class="title" (click)="feed.go({ page: 'post', id: own.id })">{{ own.title }}</button></h2> }
          @if (flair() || own.spoiler || own.sensitive) {
            <span class="flairs">
              @if (flair(); as label) { <button type="button" class="flair" [style.--tint]="label.color" (click)="feed.go({ page: 'community', id: own.community })">{{ label.label }}</button> }
              @if (own.spoiler) { <span class="flair">Spoiler</span> } @if (own.sensitive) { <span class="flair" style="--tint: var(--p-red-500)">Sensitive</span> }
            </span>
          }
        </div>
        @if (!compact()) {
          @if (editing()) {
            <ox-rich-text class="edit" ariaLabel="Text" [ngModel]="draft()" (onChange)="draft.set($event.value)" (onSubmit)="keep()"><ox-rich-text-toolbar [tools]="tools" />
              <div class="acts"><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="feed.editing.set(null)" /><p-button size="small" label="Save" (onClick)="keep()" /></div></ox-rich-text>
          } @else if (own.html) {
            @if (whole()) { <ox-rich-text-view class="text" mentionLinks [html]="own.html" (onMention)="feed.goTo($event)" /> } @else { <p class="text part">{{ part() }}</p> }
          }
          @if (origin(); as from) {
            <button type="button" class="origin" (click)="feed.go({ page: 'post', id: from.id })"><span class="muted">{{ feed.community(from.community)?.name }} · {{ from.author }}</span><strong>{{ from.title }}</strong><span class="muted">{{ votes(from) }} votes, {{ from.comments.length }} comments</span></button>
          }
          <ox-community-feed-media [post]="own" />
        }
        <footer>
          @if (!compact()) { <ox-vote orientation="horizontal" [score]="own.score + own.vote" [vote]="own.vote" (onVote)="feed.vote(own.id, $event.vote)" /> }
          @if (!whole()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-comment" [label]="own.comments.length + ''" [ariaLabel]="own.comments.length + ' comments'" (onClick)="feed.go({ page: 'post', id: own.id })" /> }
          @if (own.author !== me) { <p-button class="wordy" size="small" severity="secondary" [text]="true" icon="pi pi-gift" [label]="compact() ? '' : 'Award'" ariaLabel="Give an award" aria-haspopup="menu" (onClick)="awardMenu.toggle($event)" /> }
          <p-button class="wordy" size="small" severity="secondary" [text]="true" icon="pi pi-share-alt" [label]="compact() ? '' : 'Share'" ariaLabel="Share" aria-haspopup="menu" (onClick)="shareMenu.toggle($event)" />
          <p-button class="wordy" size="small" severity="secondary" [text]="true" [icon]="own.saved ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [label]="compact() ? '' : own.saved ? 'Saved' : 'Save'" [ariaLabel]="own.saved ? 'No longer save' : 'Save'" (onClick)="feed.save(own.id)" />
          @if (own.awards) { <ox-community-feed-awards class="end" [awards]="own.awards" /> }
        </footer>
        @if (moderating() && own.reports?.length) {
          <div class="reports"><i class="pi pi-flag" aria-hidden="true"></i><span>{{ own.reports!.length }} {{ own.reports!.length === 1 ? 'report' : 'reports' }}: {{ reasons() }}</span><p-button size="small" severity="secondary" [text]="true" label="Approve" (onClick)="feed.judge({ post: own.id }, null)" /><p-button size="small" severity="danger" [text]="true" label="Remove" (onClick)="feed.asking.set({ what: 'remove', post: own.id })" /></div>
        }
      </div>
    </article>
    <p-menu #moreMenu [popup]="true" [model]="acts()" appendTo="body" />
    <p-menu #shareMenu [popup]="true" [model]="ways()" appendTo="body" />
    <p-menu #awardMenu [popup]="true" [model]="gifts()" appendTo="body" />
    <p-contextmenu #right [model]="acts()" appendTo="body" />
  `,
  styles: `
    :host { display: block; min-width: 0; }
    article { position: relative; display: flex; gap: 0.75rem; padding: 0.875rem 1rem; border-radius: var(--p-content-border-radius); }
    :host(:not(.whole)) article:hover { background: var(--p-content-hover-background); }
    :host(.whole) article { padding-inline: 0; }
    .body { display: grid; flex: 1; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; min-width: 0; }
    header { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 0.125rem 0.375rem; min-height: 1.75rem; padding-inline-end: 2.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    header ox-community-feed-place { color: var(--p-text-color); }
    header > i { color: var(--p-primary-color); font-size: 0.75rem; }
    .state { display: inline-flex; align-items: center; gap: 0.25rem; }
    .state i { font-size: 0.75rem; }
    .titles { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.625rem; }
    h1, h2 { margin: 0; font-size: 1.125rem; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
    h1 { font-size: 1.5rem; line-height: 1.3; text-wrap: balance; }
    .title { padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .title::after { position: absolute; inset: 0; border-radius: var(--p-content-border-radius); content: ''; }
    .title:focus-visible { outline: none; }
    .title:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .seen .title, .seen .part { color: var(--p-text-muted-color); }
    :host(.seen) .title { color: var(--p-text-muted-color); }
    header > *, footer > *, .flairs, ox-community-feed-media, .origin, .reports, ox-vote, .edit { position: relative; z-index: 1; }
    /* An open picture covers the page, so it may not stay in the layer of its card. */
    ox-community-feed-media.large { position: static; z-index: auto; }
    header .more { position: absolute; top: -0.125rem; inset-inline-end: 0; }
    header > span, header > i, ox-time-ago { z-index: auto; }
    .flairs { display: inline-flex; gap: 0.375rem; }
    .flair { --tint: var(--p-text-muted-color); padding: 0.0625rem 0.625rem; border: 0; border-radius: 1rem; background: color-mix(in srgb, var(--tint), transparent 86%); color: color-mix(in srgb, var(--tint), var(--p-text-color) 45%); font: inherit; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
    button.flair { cursor: pointer; }
    .flair:focus-visible, .origin:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .text { margin: 0; line-height: 1.6; }
    .part { display: -webkit-box; overflow: hidden; color: var(--p-text-muted-color); -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
    .origin { display: grid; gap: 0.25rem; padding: 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; }
    footer ox-vote { margin-inline-end: 0.25rem; }
    .end { margin-inline-start: auto; }
    .reports { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 0.5rem; padding: 0.375rem 0.75rem; border-radius: var(--p-content-border-radius); background: color-mix(in srgb, var(--p-orange-500), transparent 88%); font-size: 0.875rem; }
    .reports > span { flex: 1 1 10rem; }
    .reports i { color: var(--p-orange-500); }
    .acts { display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.5rem; }
    :host(.compact) article { padding: 0.5rem; }
    :host(.compact) .body { gap: 0.125rem; }
    :host(.compact) h2 { font-size: 1rem; }
    :host(.compact) header { min-height: 1.5rem; }
    .thumb { display: grid; flex: none; place-items: center; width: 6rem; height: 4rem; align-self: center; overflow: hidden; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .thumb img { width: 100%; height: 100%; object-fit: cover; }
    .covered { filter: blur(10px); }
    @media (max-width: 40rem) { article { padding-inline: 0.25rem; } .wordy ::ng-deep .p-button-label { display: none; } .thumb { width: 4rem; height: 3rem; align-self: start; margin-top: 0.25rem; } :host(.compact) .by { display: none; } :host(.compact) header { flex-wrap: nowrap; white-space: nowrap; } :host(.compact) header ox-community-feed-place { display: flex; min-width: 0; } :host(.compact) header ox-community-feed-place ::ng-deep button { min-width: 0; overflow: hidden; text-overflow: ellipsis; } }
  `,
})
export class PostCard {
  protected readonly feed = inject(Feed);
  protected readonly me = ME;
  protected readonly tools = RICH_TEXT_CHAT_TOOLS;
  readonly post = input.required<Post>();
  readonly whole = input(false, { transform: booleanAttribute });
  readonly compact = input(false, { transform: booleanAttribute });
  /** On the page of its own community, which does not have to be named again. */
  readonly inside = input(false, { transform: booleanAttribute });
  protected readonly editing = computed(() => this.whole() && this.feed.editing() === this.post().id);
  protected readonly draft = linkedSignal(() => this.post().html ?? '');
  protected readonly moderating = computed(() => this.feed.moderates(this.post().community));
  protected readonly pinned = computed(() => !!this.feed.community(this.post().community)?.pinned.includes(this.post().id));
  protected readonly flair = computed(() => this.feed.community(this.post().community)?.flairs.find((own) => own.id === this.post().flair));
  protected readonly origin = computed(() => (this.post().from ? this.feed.post(this.post().from!) : undefined));
  protected readonly part = computed(() => excerpt(this.post().html ?? '', 280));
  protected readonly reasons = computed(() => [...new Set(this.post().reports)].join(', ').toLowerCase());
  protected readonly thumb = computed(() => this.post().pictures?.[0]?.src ?? this.post().link?.image);
  protected readonly icon = computed(() => ({ text: 'pi pi-align-left', pictures: 'pi pi-image', video: 'pi pi-video', link: 'pi pi-link', poll: 'pi pi-chart-bar' })[this.post().kind]);
  protected readonly gifts = computed<MenuItem[]>(() => AWARDS.map((award) => ({ label: award.name, icon: award.icon, command: () => this.feed.award({ post: this.post().id }, award.id) })));
  protected readonly ways = computed<MenuItem[]>(() => [
    { label: 'Copy the link', icon: 'pi pi-link', command: () => this.feed.copyLink(`post/${this.post().id}`) },
    { label: 'Post it in another community', icon: 'pi pi-arrow-right-arrow-left', command: () => this.feed.go({ page: 'write', from: this.post().from ?? this.post().id }) },
  ]);
  protected readonly acts = computed<MenuItem[]>(() => {
    const post = this.post();
    const mine = post.author === ME;
    return [
      { label: post.saved ? 'No longer save' : 'Save', icon: post.saved ? 'pi pi-bookmark-fill' : 'pi pi-bookmark', command: () => this.feed.save(post.id) },
      ...(mine
        ? [...(post.kind === 'text' || post.html ? [{ label: 'Edit', icon: 'pi pi-pencil', command: () => this.edit() }] : []), { label: 'Delete', icon: 'pi pi-trash', command: () => this.feed.remove(post.id) }]
        : [{ label: 'Hide', icon: 'pi pi-eye-slash', command: () => this.feed.hide(post.id) }, { label: 'Report', icon: 'pi pi-flag', command: () => this.feed.asking.set({ what: 'report', post: post.id }) }, { label: `Block ${post.author}`, icon: 'pi pi-ban', command: () => this.feed.block(post.author) }]),
      ...(this.moderating() || mine ? [{ separator: true }, { label: post.spoiler ? 'Not a spoiler' : 'Mark as a spoiler', icon: 'pi pi-exclamation-triangle', command: () => this.feed.patch(post.id, { spoiler: !post.spoiler }) }] : []),
      ...(this.moderating()
        ? [{ label: post.sensitive ? 'Not sensitive' : 'Mark as sensitive', icon: 'pi pi-eye-slash', command: () => this.feed.patch(post.id, { sensitive: !post.sensitive }) }, { label: this.pinned() ? 'Take the pin off' : 'Pin to the top', icon: 'pi pi-thumbtack', command: () => this.feed.pin(post.id) }, { label: post.locked ? 'Open the comments' : 'Close the comments', icon: post.locked ? 'pi pi-lock-open' : 'pi pi-lock', command: () => this.feed.lock(post.id) }, ...(mine ? [] : [{ label: 'Remove with a reason', icon: 'pi pi-times-circle', command: () => this.feed.asking.set({ what: 'remove' as const, post: post.id }) }])]
        : []),
    ];
  });

  protected votes(post: Post): string {
    return short(total(post));
  }

  protected edit(): void {
    if (!this.whole()) this.feed.go({ page: 'post', id: this.post().id });
    this.feed.editing.set(this.post().id);
  }

  protected keep(): void {
    if (richTextToPlain(this.draft()).trim()) this.feed.edit(this.post().id, this.draft());
    this.feed.editing.set(null);
  }
}
