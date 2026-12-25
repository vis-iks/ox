import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { Drafts } from './drafts';
import { type Level, type Post, excerpt, spoken, summaryOf } from './model';
import { Face, Labels, LevelPicker, Name } from './parts';
import { ME, personOf } from './people';
import { type Ask, PostView } from './post';
import { PostDialog } from './post-dialog';
import { Forum } from './store';
import { Timeline } from './timeline';
import { TopicTable } from './topic-table';

/** One topic: its posts, where you are in them, and what to read next. */
@Component({
  selector: 'ox-forum-topic',
  imports: [Button, Dialog, Face, FormsModule, InputText, Labels, LevelPicker, Menu, Name, OxEmptyState, OxFocusBack, OxSelectionBar, Popover, PostDialog, PostView, Timeline, TopicTable],
  host: { '(document:keydown)': 'key($event)', '(document:selectionchange)': 'select()' },
  template: `
    @if (topic(); as own) {
      <div class="page">
        <div class="talk">
          <header>
            <h1>
              @if (own.pinned) { <i class="pi pi-thumbtack" role="img" aria-label="Pinned"></i> }
              @if (own.closed) { <i class="pi pi-lock" role="img" aria-label="Closed"></i> }
              {{ own.title }}
            </h1>
            <div class="under">
              <ox-forum-labels [category]="own.category" [tags]="own.tags" />
              @for (name of own.people ?? []; track name) { <span class="person"><ox-forum-face [name]="name" /> {{ name === me ? 'You' : name }}</span> }
              @if (moderator && own.category) {
                <p-button class="end" size="small" severity="secondary" [text]="true" icon="pi pi-shield" label="Moderate" aria-haspopup="menu" (onClick)="menu.toggle($event)" />
                <p-menu #menu [popup]="true" [model]="powers()" appendTo="body" />
              }
            </div>
          </header>
          @if (solution(); as answer) {
            <section class="solved" aria-label="Answer">
              <span class="line"><i class="pi pi-check-circle" aria-hidden="true"></i> Solved by <ox-forum-name [name]="answer.author" /></span>
              <p>{{ part(answer) }}</p>
              <p-button size="small" severity="secondary" [text]="true" label="Go to the answer" icon="pi pi-arrow-down" (onClick)="jump(answer.id)" />
            </section>
          }
          @if (count() > 20) {
            <div class="summary">
              <span>{{ summary() ? 'You see the ' + shown().length + ' posts people liked best.' : count() + ' posts by ' + writers() + ' people, about ' + minutes() + ' minutes of reading.' }}</span>
              <p-button size="small" severity="secondary" [outlined]="true" [icon]="summary() ? 'pi pi-list' : 'pi pi-sparkles'" [label]="summary() ? 'Show every post' : 'Show the best posts'" (onClick)="summary.set(!summary())" />
            </div>
          }
          @for (post of shown(); track post.id) {
            @if (post.id === firstUnread() && !summary()) { <p class="fresh"><span>New since your last visit</span></p> }
            <ox-forum-post [class.at]="post.id === cursor()" [class.found]="post.id === found()" [attr.data-post]="post.id" [topic]="own" [post]="post" [number]="numbers().get(post.id)!" [picking]="picking() && !post.deed" [picked]="picked().includes(post.id)" (onPick)="pick(post.id)" (onAsk)="ask($event, post)" (onJump)="jump($event)" />
          }
          <div class="bottom">
            @if (own.closed) { <p class="closed"><i class="pi pi-lock" aria-hidden="true"></i> This topic is closed. {{ moderator ? 'As a moderator you can still answer.' : 'You cannot answer any more.' }}</p> }
            <div class="acts">
              @if (!own.closed || moderator) { <p-button size="small" icon="pi pi-reply" label="Reply" (onClick)="drafts.reply(own.id)" /> }
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-link" label="Share" (onClick)="forum.copyLink(own.id)" />
              <p-button size="small" severity="secondary" [text]="true" [icon]="own.posts[0].bookmark ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [label]="own.posts[0].bookmark ? 'Bookmarked' : 'Bookmark'" (onClick)="ask('bookmark', own.posts[0])" />
              <ox-forum-level [level]="forum.levelOf(own)" [change]="follow" />
            </div>
          </div>
          @if (suggested().length) {
            <section class="more"><h2>{{ own.category ? 'More to read' : 'Other messages' }}</h2><ox-forum-topics [topics]="suggested()" /></section>
          }
        </div>
        @if (shown().length > 5) {
          <aside><ox-forum-timeline [posts]="shown()" [current]="current()" (onGo)="jump(shown()[$event].id)" /></aside>
          <p-button class="place" size="small" severity="secondary" icon="pi pi-sort-alt" [label]="current() + 1 + ' / ' + shown().length" ariaLabel="Go to another post" (onClick)="rail.toggle($event)" />
          <p-popover #rail><ox-forum-timeline [posts]="shown()" [current]="current()" (onGo)="jump(shown()[$event].id)" /></p-popover>
        }
      </div>
      @if (picking()) {
        <ox-selection-bar floating [count]="picked().length" (onClear)="picking.set(false)"><p-button size="small" icon="pi pi-arrow-up-right" label="Move to a new topic" [disabled]="!picked().length || picked().length >= count()" (onClick)="naming.set(true)" /></ox-selection-bar>
      }
      @if (quote(); as part) {
        <p-button class="quote" size="small" icon="pi pi-comment" label="Quote" [style.left.px]="part.x" [style.top.px]="part.y" (mousedown)="$event.preventDefault()" (onClick)="answer()" />
      }
      <ox-forum-post-dialog [topic]="own" [post]="asked()" [ask]="asking()" (onClose)="asking.set(null)" />
      <p-dialog closeAriaLabel="Close" [(visible)]="naming" [modal]="true" [draggable]="false" [resizable]="false" header="Move to a new topic" [style]="{ width: '28rem' }" [breakpoints]="{ '48rem': 'calc(100vw - 2rem)' }">
        <form class="naming" (ngSubmit)="split()">
          <label for="forum-split">Title of the new topic</label>
          <input pInputText id="forum-split" name="title" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" />
          <span class="muted">{{ picked().length }} {{ picked().length === 1 ? 'post moves' : 'posts move' }}. This topic says where they went.</span>
          <div class="acts right"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="naming.set(false)" /><p-button type="submit" label="Move" [disabled]="!name().trim()" /></div>
        </form>
      </p-dialog>
    } @else {
      <ox-empty-state icon="pi pi-comments" title="This topic is gone" text="It was deleted, or the link is wrong." actionLabel="Show the latest topics" (onAction)="forum.go({ page: 'list', view: 'latest' })" />
    }
  `,
  styles: `
    :host { display: block; }
    .page { display: grid; grid-template-columns: minmax(0, 48rem) 10rem; justify-content: center; gap: 3rem; padding: 1.25rem 1.5rem 5rem; }
    header { display: grid; gap: 0.375rem; margin-bottom: 1rem; }
    h1 { margin: 0; font-size: 1.5rem; font-weight: 600; line-height: 1.3; text-wrap: balance; overflow-wrap: anywhere; }
    h1 i { color: var(--p-text-muted-color); font-size: 1.125rem; }
    .under, .line, .person { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; }
    .person { gap: 0.375rem; font-size: 0.875rem; }
    .end { margin-inline-start: auto; }
    .solved, .summary { margin-bottom: 1rem; padding: 0.875rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .solved { display: grid; justify-items: start; gap: 0.5rem; }
    .solved .line { gap: 0.375rem; }
    .solved .line i { color: var(--p-green-500); }
    .solved p { margin: 0; color: var(--p-text-muted-color); line-height: 1.5; }
    .solved p-button { margin: 0 0 -0.375rem -0.625rem; }
    .summary { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; color: var(--p-text-muted-color); }
    ox-forum-post { scroll-margin-top: 2.5rem; }
    ox-forum-post { position: relative; }
    .at::before { position: absolute; inset-block: 1.25rem 0.75rem; inset-inline-start: -0.75rem; width: 2px; border-radius: 1px; background: var(--p-primary-color); content: ''; }
    .found { animation: forum-found 1.6s ease-out; }
    @keyframes forum-found { from { background: var(--p-highlight-background); } }
    .fresh { display: flex; align-items: center; gap: 0.75rem; margin: 0; color: var(--p-primary-color); font-size: 0.875rem; }
    .fresh::before, .fresh::after { flex: 1; height: 1px; background: var(--p-primary-color); content: ''; opacity: 0.4; }
    .fresh + ox-forum-post { border-top: 0; }
    .bottom { padding: 1.25rem 0; border-top: 1px solid var(--p-content-border-color); }
    .closed { display: flex; align-items: center; gap: 0.5rem; margin: 0 0 0.75rem; color: var(--p-text-muted-color); }
    .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .right { justify-content: flex-end; }
    h2 { margin: 1rem 0 0.5rem; font-size: 1.125rem; font-weight: 600; }
    aside { position: sticky; top: 5rem; align-self: start; }
    .place { position: fixed; inset-block-end: 1rem; inset-inline-end: 1rem; display: none; }
    .quote { position: fixed; z-index: 5; transform: translate(-50%, -100%); }
    .naming { display: grid; gap: 0.625rem; }
    .naming label { font-weight: 500; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 68rem) { .page { grid-template-columns: minmax(0, 48rem); } aside { display: none; } .place { position: sticky; display: block; justify-self: end; inset: auto auto 1rem auto; margin-top: -4rem; } }
    @media (max-width: 40rem) { .page { padding: 0.875rem 0.875rem 5rem; } h1 { font-size: 1.25rem; } }
    @media (prefers-reduced-motion: reduce) { .found { animation: none; } }
  `,
})
export class TopicPage {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly me = ME;
  protected readonly moderator = !!personOf(ME).moderator;
  readonly id = input.required<string>();
  /** The post to go to; without one you start at the top. */
  readonly to = input<string | undefined>();
  protected readonly topic = computed(() => this.forum.topic(this.id()));
  protected readonly summary = signal(false);
  /** The post with the keyboard, and the one just jumped to. */
  protected readonly cursor = signal<string | null>(null);
  protected readonly found = signal<string | null>(null);
  protected readonly current = signal(0);
  protected readonly picking = linkedSignal<unknown, boolean>({ source: this.id, computation: () => false });
  protected readonly picked = linkedSignal<unknown, readonly string[]>({ source: this.picking, computation: () => [] });
  protected readonly naming = signal(false);
  protected readonly name = signal('');
  protected readonly asking = signal<Ask | null>(null);
  private readonly askedId = signal<string | null>(null);
  protected readonly asked = computed(() => this.topic()?.posts.find((post) => post.id === this.askedId()) ?? null);
  protected readonly quote = signal<{ readonly x: number; readonly y: number; readonly post: string; readonly author: string; readonly text: string } | null>(null);
  private readonly menuRef = viewChild<Menu>('menu');

  protected readonly best = computed(() => (this.topic() ? summaryOf(this.topic()!) : new Set<string>()));
  protected readonly shown = computed(() => this.topic()?.posts.filter((post) => !this.summary() || this.best().has(post.id)) ?? []);
  protected readonly numbers = computed(() => new Map(this.topic()?.posts.map((post, i) => [post.id, i + 1]) ?? []));
  protected readonly count = computed(() => (this.topic() ? spoken(this.topic()!).length : 0));
  protected readonly writers = computed(() => new Set(this.topic()?.posts.map((post) => post.author)).size);
  protected readonly minutes = computed(() => Math.max(1, Math.round((this.topic()?.posts.reduce((sum, post) => sum + post.html.replace(/src="[^"]*"/g, '').split(/\s+/).length, 0) ?? 0) / 200)));
  protected readonly solution = computed(() => this.topic()?.posts.find((post) => post.id === this.topic()?.solution && !post.deletedBy) ?? null);
  /** Where you left off when you came in, so the line does not move while you read. */
  protected readonly firstUnread = linkedSignal<string, string | null>({
    source: this.id,
    computation: (id) => {
      const topic = untracked(() => this.forum.topic(id));
      return topic && topic.read > 0 ? (topic.posts[topic.read]?.id ?? null) : null;
    },
  });
  protected readonly suggested = computed(() => {
    const own = this.topic();
    if (!own) return [];
    if (!own.category) return this.forum.messages().filter((topic) => topic !== own).slice(0, 3);
    const others = this.forum.list('latest').filter((topic) => topic.id !== own.id && !topic.pinned);
    const near = others.filter((topic) => topic.category === own.category || topic.tags.some((tag) => own.tags.includes(tag)));
    return [...new Set([...others.filter((topic) => this.forum.unreadOf(topic) > 0), ...near, ...others])].slice(0, 5);
  });
  protected readonly powers = computed(() => {
    const own = this.topic()!;
    return [
      { label: own.closed ? 'Open again' : 'Close', icon: own.closed ? 'pi pi-lock-open' : 'pi pi-lock', command: () => this.forum.toggle(own.id, 'closed') },
      { label: own.pinned ? 'Take the pin off' : 'Pin to the top', icon: 'pi pi-thumbtack', command: () => this.forum.toggle(own.id, 'pinned') },
      { label: 'Edit title and category', icon: 'pi pi-pencil', command: () => this.drafts.edit(own.id, own.posts[0]) },
      { label: 'Move posts to a new topic', icon: 'pi pi-arrow-up-right', disabled: this.count() < 2, command: () => this.picking.set(true) },
      { separator: true },
      ...this.forum.categories.filter((category) => category.id !== own.category).map((category) => ({ label: `Move to ${category.name}`, icon: 'pi pi-folder', command: () => this.forum.move([own.id], category.id) })),
    ];
  });
  protected readonly follow = (level: Level): void => this.forum.follow([this.id()], level);
  private readonly pane = () => this.host.closest('main');

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const pane = this.pane();
      const onScroll = () => this.look();
      pane?.addEventListener('scroll', onScroll, { passive: true });
      destroy.onDestroy(() => pane?.removeEventListener('scroll', onScroll));
    });
    // Another topic, or another post of this one.
    effect(() => {
      const [id, to] = [this.id(), this.to()];
      untracked(() => {
        this.summary.set(false);
        this.cursor.set(null);
        this.forum.later(() => {
          if (this.id() !== id) return;
          if (to) this.jump(to, false);
          else this.pane()?.scrollTo?.({ top: 0 });
          this.look();
        });
      });
    });
  }

  protected part(post: Post): string {
    return excerpt(post.html, [], 220);
  }

  protected ask(what: Ask, post: Post): void {
    this.askedId.set(post.id);
    this.asking.set(what);
  }

  protected pick(id: string): void {
    this.picked.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected split(): void {
    const next = this.forum.split(this.id(), this.picked(), this.name().trim());
    this.naming.set(false);
    this.picking.set(false);
    this.name.set('');
    if (next) this.forum.go({ page: 'topic', id: next });
  }

  /** Goes to a post and shows which one it is. */
  protected jump(id: string, smooth = true): void {
    if (this.summary() && !this.best().has(id)) this.summary.set(false);
    this.found.set(null);
    this.forum.later(() => {
      const element = this.elementOf(id);
      element?.scrollIntoView?.({ block: this.shown()[0]?.id === id ? 'center' : 'start', behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
      this.found.set(id);
      this.cursor.set(id);
    });
  }

  /** Which post is at the top, and up to where you read. */
  private look(): void {
    const box = this.pane()?.getBoundingClientRect();
    if (!box?.height) return;
    const atEnd = this.pane()!.scrollTop + box.height >= this.pane()!.scrollHeight - 8;
    let [current, seen] = [0, 0];
    this.shown().forEach((post, i) => {
      const own = this.elementOf(post.id)?.getBoundingClientRect();
      if (!own) return;
      if (own.top <= box.top + box.height * 0.3) current = i;
      if (own.top <= box.bottom - 60) seen = i;
    });
    this.current.set(atEnd ? this.shown().length - 1 : current);
    if (!this.summary()) this.forum.readTo(this.id(), seen + 1);
    this.quote.set(null);
  }

  private elementOf(id: string): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`[data-post="${id}"]`);
  }

  /** A button at the words that are selected in a post. */
  protected select(): void {
    const selection = document.getSelection();
    const text = selection?.toString().trim() ?? '';
    const at = selection?.rangeCount && text ? selection.getRangeAt(0) : null;
    const element = at && (at.startContainer instanceof Element ? at.startContainer : at.startContainer.parentElement);
    const id = element?.closest('.text') && this.host.contains(element) ? element.closest<HTMLElement>('[data-post]')?.dataset['post'] : null;
    const post = this.topic()?.posts.find((own) => own.id === id);
    if (!at || !post) {
      if (this.quote()) this.quote.set(null);
      return;
    }
    const box = at.getBoundingClientRect?.();
    this.quote.set({ x: (box?.left ?? 0) + (box?.width ?? 0) / 2, y: Math.max(56, (box?.top ?? 0) - 6), post: post.id, author: post.author, text });
  }

  protected answer(): void {
    const quote = this.quote();
    if (!quote) return;
    this.drafts.reply(this.id(), quote.post, quote);
    document.getSelection()?.removeAllRanges();
    this.quote.set(null);
  }

  protected key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target) || this.asking() || this.naming()) return;
    const own = this.topic();
    if (!own) return;
    const posts = this.shown().filter((post) => !post.deed);
    const index = posts.findIndex((post) => post.id === this.cursor());
    const post = posts[index];
    const mine = post && (post.author === ME || this.moderator);
    if (event.key === 'j' || event.key === 'k') this.jump(posts[Math.max(0, Math.min(index + (event.key === 'j' ? 1 : -1), posts.length - 1))].id);
    else if (event.key === 'r' && (!own.closed || this.moderator)) this.drafts.reply(own.id, post?.id);
    else if (event.key === 'R' && (!own.closed || this.moderator)) this.drafts.reply(own.id);
    else if (event.key === 'l' && post && post.author !== ME) this.forum.like(own.id, post);
    else if (event.key === 'b') this.ask('bookmark', post ?? own.posts[0]);
    else if (event.key === 'e' && mine) this.drafts.edit(own.id, post);
    else if (event.key === 'd' && mine && post !== own.posts[0] && !post.deletedBy) this.forum.remove(own.id, post);
    else if (event.key === 's') this.forum.copyLink(own.id, post ? this.numbers().get(post.id) : undefined);
    else if (event.key === 'q' && this.quote()) this.answer();
    else if (event.key === '!' && post && post.author !== ME) this.ask('flag', post);
    else return;
    event.preventDefault();
    this.menuRef()?.hide();
  }
}
