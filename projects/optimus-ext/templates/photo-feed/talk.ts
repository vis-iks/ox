import { Component, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxReactionPicker } from 'optimus-ext/reactions';
import { OxRichText, OxRichTextView, isRichTextEmpty } from 'optimus-ext/rich-text';
import { PhotoAvatar, PhotoName } from './person';
import { PhotoStore } from './store';
import { type Comment, type Post, mention, short, since } from './types';

/** Like, comment, send, save, and the count under it. */
@Component({
  selector: 'ox-photo-acts',
  imports: [Button, OxItemPicker],
  template: `
    @let own = post();
    <div class="acts">
      <p-button [text]="true" [rounded]="true" [severity]="own.liked ? 'danger' : 'secondary'" [icon]="own.liked ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="own.liked ? 'Take your like back' : 'Like'" (onClick)="store.like(own)" />
      <p-button [text]="true" [rounded]="true" severity="secondary" icon="pi pi-comment" ariaLabel="Comment" (onClick)="onTalk.emit()" />
      <p-button [text]="true" [rounded]="true" severity="secondary" icon="pi pi-send" ariaLabel="Send to somebody" (onClick)="store.sharing.set(own)" />
      @if (saved()) {
        <ox-item-picker class="end" label="Collections" iconOnly icon="pi pi-folder" multiple creatable [items]="collections()" [selected]="inside()" (selectedChange)="store.collect(own, $event)" (onCreate)="store.collect(own, inside().concat(store.addCollection($event)))" />
      }
      <p-button [class.end]="!saved()" [text]="true" [rounded]="true" severity="secondary" [icon]="saved() ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [ariaLabel]="saved() ? 'No longer save' : 'Save'" (onClick)="store.save(own)" />
    </div>
    @if (own.hideLikes && own.by !== store.me) {<strong>Liked by others</strong>} @else {<strong>{{ short(own.likes) }} {{ own.likes === 1 ? 'like' : 'likes' }}</strong>}
  `,
  styles: `
    :host { display: grid; line-height: 1.5; }
    .acts { display: flex; align-items: center; margin: 0 -0.625rem; }
    .end { margin-inline-start: auto; }
  `,
})
export class PhotoActs {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  readonly onTalk = output<void>();
  protected readonly short = short;
  protected readonly saved = computed(() => this.store.saved().includes(this.post().id));
  protected readonly collections = computed(() => this.store.collections().map((own) => ({ id: own.id, label: own.name })));
  protected readonly inside = computed(() => this.store.collections().filter((own) => own.posts.includes(this.post().id)).map((own) => own.id));
}

/** The field for a comment: people by `@`, tags by `#`, an emoji. */
@Component({
  selector: 'ox-photo-comment-field',
  imports: [Button, FormsModule, OxReactionPicker, OxRichText],
  template: `
    @if (post().noComments) {
      <span class="muted">Comments are turned off.</span>
    } @else {
      @if (under(); as other) {
        <span class="muted">Answer to {{ store.person(other.by).name }} <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Not an answer" (onClick)="stop()" /></span>
      }
      <div class="line">
        <ox-reaction-picker (onReact)="field().insert($event.emoji)" />
        <ox-rich-text bare singleLine enterSends ariaLabel="Your comment" placeholder="Add a comment" [triggers]="store.triggers()" [(ngModel)]="text" (onSubmit)="send()" />
        <p-button size="small" [text]="true" label="Post" [disabled]="empty()" (onClick)="send()" />
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .line { display: flex; align-items: center; gap: 0.25rem; margin-inline-start: -0.5rem; }
    ox-rich-text { flex: 1; min-width: 0; }
    .muted { display: flex; align-items: center; color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class PhotoCommentField {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  protected readonly under = signal<Comment | null>(null);
  protected readonly text = signal('');
  protected readonly empty = computed(() => isRichTextEmpty(this.text()));
  protected readonly field = viewChild.required(OxRichText);

  focus(): void {
    this.field().focus();
  }

  /** Starts an answer: the name is there already. */
  answer(comment: Comment): void {
    this.under.set(comment);
    this.text.set('');
    this.field().focus();
    if (comment.by !== this.store.me) this.field().insertHtml(`${mention('@', comment.by, this.store.person(comment.by).name)}&nbsp;`);
  }

  protected stop(): void {
    this.under.set(null);
    this.text.set('');
  }

  protected send(): void {
    if (this.empty()) return;
    this.store.comment(this.post(), this.text(), this.under()?.under ?? this.under()?.id);
    this.stop();
  }
}

/** The caption and the comments, with the answers folded under each. */
@Component({
  selector: 'ox-photo-comments',
  imports: [Button, OxRichTextView, PhotoAvatar, PhotoName],
  template: `
    @let own = post();
    <ul>
      <li class="one">
        <ox-photo-avatar [who]="own.by" />
        <div class="text"><ox-photo-name [who]="own.by" /> <ox-rich-text-view mentionLinks [html]="own.caption" (onMention)="store.openMention($event)" /><span class="muted">{{ since(own.at) }}</span></div>
      </li>
      @for (comment of roots(); track comment.id) {
        <li>
          @for (one of [comment].concat(open().has(comment.id) ? answersOf(comment) : []); track one.id) {
            <div class="one" [class.under]="one.under">
              <ox-photo-avatar [who]="one.by" />
              <div class="text">
                <ox-photo-name [who]="one.by" /> <ox-rich-text-view mentionLinks [html]="one.html" (onMention)="store.openMention($event)" />
                <span class="muted more">
                  <span>{{ since(one.at) }}</span>
                  @if (one.likes) {<span>{{ one.likes }} {{ one.likes === 1 ? 'like' : 'likes' }}</span>}
                  <button type="button" (click)="onAnswer.emit(one)">Answer</button>
                  @if (one.by === store.me || own.by === store.me) {<button type="button" (click)="store.dropComment(own, one)">Delete</button>}
                </span>
              </div>
              <button type="button" class="like" [class.on]="one.liked" [attr.aria-pressed]="!!one.liked" [attr.aria-label]="'Like the comment of ' + store.person(one.by).name" (click)="store.likeComment(own, one)"><i [class]="one.liked ? 'pi pi-heart-fill' : 'pi pi-heart'" aria-hidden="true"></i></button>
            </div>
          }
          @if (answersOf(comment).length; as count) {
            <p-button class="fold" size="small" severity="secondary" [text]="true" [label]="open().has(comment.id) ? 'Hide the answers' : count === 1 ? 'See the answer' : 'See ' + count + ' answers'" (onClick)="toggle(comment.id)" />
          }
        </li>
      }
    </ul>
    @if (!roots().length) {<p class="muted none">No comments yet. Say something first.</p>}
  `,
  styles: `
    :host { display: block; }
    ul { display: grid; gap: 1rem; margin: 0; padding: 0; list-style: none; }
    .one { display: flex; align-items: flex-start; gap: 0.75rem; }
    .one + .one { margin-top: 0.75rem; }
    .under { padding-inline-start: 2.75rem; }
    .text { flex: 1; min-width: 0; line-height: 1.5; overflow-wrap: anywhere; }
    .text ox-rich-text-view { display: block; }
    /* In a line of text a name is a link, without the ground of a chip. */
    ox-rich-text-view ::ng-deep .ox-rich-text-mention { padding: 0; background: none; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .more { display: flex; gap: 0.75rem; }
    .more button, .like { padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
    .more button { font-weight: 500; }
    .more button:hover { color: var(--p-text-color); }
    .like { padding: 0.25rem; color: var(--p-text-muted-color); }
    .like i { font-size: 0.875rem; }
    .like.on { color: var(--p-red-500); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .fold { display: block; margin-inline-start: 2rem; }
    .none { margin: 1.5rem 0; text-align: center; }
  `,
})
export class PhotoComments {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  readonly onAnswer = output<Comment>();
  protected readonly since = since;
  protected readonly open = signal<ReadonlySet<string>>(new Set());
  protected readonly roots = computed(() => this.post().comments.filter((comment) => !comment.under));

  /** Shows the answers under a comment, for one that was just written. */
  unfold(id: string): void {
    this.open.update((ids) => new Set([...ids, id]));
  }

  protected answersOf(comment: Comment): readonly Comment[] {
    return this.post().comments.filter((own) => own.under === comment.id);
  }

  protected toggle(id: string): void {
    this.open.update((ids) => (ids.has(id) ? new Set([...ids].filter((own) => own !== id)) : new Set([...ids, id])));
  }
}

/** Everything else you can do with a post, by whose it is. */
@Component({
  selector: 'ox-photo-more',
  imports: [Button, Menu],
  template: `
    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for the photo of ' + store.person(post().by).name" (onClick)="menu.toggle($event)" />
    <p-menu #menu [popup]="true" [model]="actions()" appendTo="body" />
  `,
})
export class PhotoMore {
  protected readonly store = inject(PhotoStore);
  readonly post = input.required<Post>();
  /** It is open already. */
  readonly inside = input(false, { transform: booleanAttribute });
  readonly onEdit = output<void>();
  protected readonly actions = computed<MenuItem[]>(() => {
    const { store } = this;
    const post = this.post();
    const shared: MenuItem[] = [
      ...(this.inside() ? [] : [{ label: 'Open', icon: 'pi pi-arrow-up-right-and-arrow-down-left-from-center', command: () => store.openId.set(post.id) }]),
      { label: 'Send to somebody', icon: 'pi pi-send', command: () => store.sharing.set(post) },
      { label: 'Copy the link', icon: 'pi pi-link', command: () => void copy(`https://photos.example/p/${post.id}`).then((done) => store.say(done ? 'Link copied' : 'Could not copy the link')) },
    ];
    if (post.by === store.me)
      return [
        ...(this.inside() ? [{ label: 'Edit', icon: 'pi pi-pencil', command: () => this.onEdit.emit() }] : []),
        ...shared,
        { separator: true },
        { label: post.hideLikes ? 'Show the count of likes' : 'Hide the count of likes', icon: 'pi pi-heart', command: () => store.change(post.id, { hideLikes: !post.hideLikes }) },
        { label: post.noComments ? 'Turn comments on' : 'Turn comments off', icon: 'pi pi-comment', command: () => store.change(post.id, { noComments: !post.noComments }) },
        { label: post.archived ? 'Back on your profile' : 'Archive', icon: 'pi pi-inbox', command: () => store.archive(post) },
        { label: 'Delete', icon: 'pi pi-trash', command: () => store.drop(post) },
      ];
    return [
      ...shared,
      { separator: true },
      { label: 'See fewer of these', icon: 'pi pi-eye-slash', command: () => store.hide(post) },
      ...(store.following().includes(post.by) ? [{ label: `Unfollow ${store.person(post.by).name}`, icon: 'pi pi-user-minus', command: () => store.follow(post.by) }] : []),
      { label: 'Report', icon: 'pi pi-flag', command: () => store.say('Thank you, somebody looks at it') },
    ];
  });
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
