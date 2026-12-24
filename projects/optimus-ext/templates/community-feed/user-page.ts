import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Inplace } from '@openng/optimus-ui/inplace';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxNameColor } from 'optimus-ext/name-color';
import { type Comment, DAY, type Post, type UserTab, excerpt, total } from './model';
import { Ago, Mark, PlaceName } from './parts';
import { ME, personOf } from './people';
import { PostCard } from './post-card';
import { Feed } from './store';

type Line = { readonly id: string; readonly at: number; readonly post: Post; readonly comment: Comment | null };

/** Somebody's page: what they wrote and how it was liked. Yours also has what you saved, voted for and hid. */
@Component({
  selector: 'ox-community-feed-user',
  imports: [Ago, Avatar, Button, FormsModule, Inplace, InputText, Mark, OxEmptyState, OxNameColor, PlaceName, PostCard, TabsModule],
  template: `
    @let who = person();
    <header>
      <p-avatar shape="circle" size="xlarge" [label]="who.name.charAt(0).toUpperCase()" [oxNameColor]="who.name" aria-hidden="true" />
      <div><h1>{{ who.name }}</h1>
        @if (mine()) {
          <p-inplace #about><ng-template #display><span class="about">{{ feed.about() || 'Say who you are' }} <i class="pi pi-pencil" aria-hidden="true"></i></span></ng-template><ng-template #content><input pInputText pSize="small" aria-label="About you" maxlength="100" [ngModel]="feed.about()" (ngModelChange)="feed.about.set($event)" (keydown.enter)="about.deactivate()" (blur)="about.deactivate()" /></ng-template></p-inplace>
        } @else { <p>{{ who.about }}</p> }
      </div>
      @if (!mine()) {
        <span class="acts"><p-button size="small" [severity]="feed.following().has(who.name) ? 'secondary' : 'primary'" [outlined]="feed.following().has(who.name)" [label]="feed.following().has(who.name) ? 'Following' : 'Follow'" (onClick)="feed.follow(who.name)" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ban" [label]="blocked() ? 'Blocked' : 'Block'" (onClick)="feed.block(who.name)" /></span>
      }
    </header>
    <dl><div><dt>Post karma</dt><dd>{{ karma().posts.toLocaleString('en') }}</dd></div><div><dt>Comment karma</dt><dd>{{ karma().comments.toLocaleString('en') }}</dd></div><div><dt>Here since</dt><dd>{{ since() }}</dd></div>
      @if (moderates().length) { <div><dt>Moderates</dt><dd class="marks">@for (own of moderates(); track own.id) { <button type="button" [attr.aria-label]="own.name" [title]="own.name" (click)="feed.go({ page: 'community', id: own.id })"><ox-community-feed-mark [id]="own.id" /></button> }</dd></div> }
    </dl>
    @if (blocked()) {
      <ox-empty-state icon="pi pi-ban" [title]="'You blocked ' + who.name" text="You do not see what they write, here or anywhere else." actionLabel="Take the block away" (onAction)="feed.block(who.name)" />
    } @else {
      <p-tabs [value]="tab()"><p-tablist>@for (own of tabs(); track own.id) { <p-tab [value]="own.id" (click)="feed.go({ page: 'user', name: name(), tab: own.id })">{{ own.label }}</p-tab> }</p-tablist></p-tabs>
      @for (line of lines(); track line.id) {
        @if (line.comment; as comment) {
          <article class="said"><span class="muted"><ox-community-feed-place [id]="line.post.community" /> · {{ comment.author }}, <ox-community-feed-ago [at]="comment.at" /></span><button type="button" (click)="feed.go({ page: 'post', id: line.post.id, comment: comment.id })"><strong>{{ line.post.title }}</strong><span>{{ part(comment.html) }}</span></button><span class="muted">{{ votes(comment) }} votes</span></article>
        } @else {
          @if (tab() === 'hidden') { <div class="hidden"><strong>{{ line.post.title }}</strong><p-button size="small" severity="secondary" [text]="true" icon="pi pi-eye" label="Show it again" (onClick)="feed.patch(line.post.id, { hidden: false })" /></div> }
          @else { <ox-community-feed-card compact [post]="line.post" /> }
        }
      } @empty { <ox-empty-state [icon]="empty().icon" [title]="empty().title" [text]="empty().text" [actionLabel]="mine() ? 'To your feed' : null" [showActionButton]="mine()" (onAction)="feed.go({ page: 'feed', id: 'home' })" /> }
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; }
    header > div { flex: 1 1 12rem; min-width: 0; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; overflow-wrap: anywhere; }
    p { margin: 0; color: var(--p-text-muted-color); }
    p-inplace { --p-inplace-padding: 0.125rem 0.25rem; display: block; margin-inline-start: -0.25rem; }
    .about { color: var(--p-text-muted-color); }
    .about i { font-size: 0.75rem; }
    .acts, .marks { display: flex; gap: 0.5rem; }
    dl { display: flex; flex-wrap: wrap; gap: 0.75rem 2rem; margin: 0; }
    dt, .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0; font-size: 1.125rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .marks button { display: inline-flex; padding: 0; border: 0; border-radius: 50%; background: none; font: inherit; cursor: pointer; }
    .marks button:focus-visible, .said button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .said { display: grid; justify-items: start; gap: 0.25rem; padding: 0.25rem 0.5rem; }
    .said button { display: grid; gap: 0.25rem; padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; line-height: 1.5; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    .said button:hover strong { color: var(--p-primary-color); }
    strong { font-weight: 600; }
    .hidden { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  `,
})
export class UserPage {
  protected readonly feed = inject(Feed);
  readonly name = input.required<string>();
  readonly tab = input.required<UserTab>();
  protected readonly mine = computed(() => this.name() === ME);
  protected readonly person = computed(() => personOf(this.name()));
  protected readonly blocked = computed(() => this.feed.blocked().has(this.name()));
  protected readonly karma = computed(() => this.feed.karmaOf(this.name(), this.person().karma));
  protected readonly since = computed(() => new Date(Date.now() - this.person().joined * DAY).getFullYear());
  protected readonly moderates = computed(() => this.feed.communities().filter((own) => own.moderators.includes(this.name())));
  protected readonly votes = total;
  protected readonly tabs = computed<readonly { readonly id: UserTab; readonly label: string }[]>(() => [{ id: 'overview', label: 'Overview' }, { id: 'posts', label: 'Posts' }, { id: 'comments', label: 'Comments' }, ...(this.mine() ? ([{ id: 'saved', label: 'Saved' }, { id: 'upvoted', label: 'Upvoted' }, { id: 'hidden', label: 'Hidden' }] as const) : [])]);
  protected readonly empty = computed(
    () =>
      ({
        overview: { icon: 'pi pi-user', title: 'Nothing written yet', text: 'Posts and comments come here.' },
        posts: { icon: 'pi pi-align-left', title: 'No posts yet', text: 'Posts come here, the newest first.' },
        comments: { icon: 'pi pi-comment', title: 'No comments yet', text: 'Comments come here, the newest first.' },
        saved: { icon: 'pi pi-bookmark', title: 'Nothing saved yet', text: 'Press Save under a post to read it later.' },
        upvoted: { icon: 'pi pi-arrow-up', title: 'No votes yet', text: 'What you vote for comes here. Only you see it.' },
        hidden: { icon: 'pi pi-eye-slash', title: 'Nothing hidden', text: 'Posts you hide can be brought back from here.' },
      })[this.tab()],
  );
  protected readonly lines = computed<readonly Line[]>(() => {
    const [name, tab] = [this.name(), this.tab()];
    const all = this.feed.posts();
    const post = (own: Post): Line => ({ id: own.id, at: own.at, post: own, comment: null });
    const comments = (is: (own: Comment) => boolean): readonly Line[] => all.flatMap((own) => own.comments.filter(is).map((comment) => ({ id: comment.id, at: comment.at, post: own, comment })));
    const posts = all.filter((own) => own.author === name && !own.removed).map(post);
    const said = comments((own) => own.author === name && !own.removed);
    const list = { overview: [...posts, ...said], posts, comments: said, saved: [...all.filter((own) => own.saved).map(post), ...comments((own) => !!own.saved)], upvoted: all.filter((own) => own.vote === 1 && own.author !== ME).map(post), hidden: all.filter((own) => own.hidden).map(post) }[tab];
    return [...list].sort((a, b) => b.at - a.at).slice(0, 40);
  });

  protected part(html: string): string {
    return excerpt(html, 240);
  }
}
