import { Injectable, computed, inject, signal } from '@angular/core';
import { isRichTextEmpty, plainToRichText } from 'optimus-ext/rich-text';
import type { Post } from './model';
import { Forum } from './store';

export type DraftKind = 'topic' | 'reply' | 'message' | 'edit';
export interface Draft {
  /** One draft per topic to answer, per post to change, and one new topic and message at a time. */
  readonly id: string;
  readonly kind: DraftKind;
  readonly topic?: string;
  /** The post answered, or changed. */
  readonly post?: string;
  readonly title: string;
  readonly category: string | null;
  readonly tags: readonly string[];
  readonly people: readonly string[];
  readonly html: string;
  readonly at: number;
}
export type Size = 'open' | 'full' | 'small';

/** What you are writing: it stays while you look around, and when you close it. */
@Injectable()
export class Drafts {
  private readonly forum = inject(Forum);
  readonly all = signal<readonly Draft[]>([]);
  readonly openId = signal<string | null>(null);
  readonly size = signal<Size>('open');
  readonly open = computed(() => this.all().find((draft) => draft.id === this.openId()) ?? null);
  /** Those with something in them, the newest first. */
  readonly kept = computed(() => this.all().filter((draft) => this.written(draft)).sort((a, b) => b.at - a.at));
  /** Goes up when the field should take the focus, or the text in `insert`. */
  readonly asked = signal<{ readonly html: string } | null>(null);

  /** Whether there is something to lose. */
  written(draft: Draft): boolean {
    if (draft.kind === 'edit') {
      const post = this.forum.topic(draft.topic!)?.posts.find((own) => own.id === draft.post);
      return !!post && post.html !== draft.html;
    }
    return !isRichTextEmpty(draft.html) || (draft.kind !== 'reply' && !!draft.title.trim());
  }

  newTopic(category?: string | null, tags: readonly string[] = [], title = ''): void {
    this.start({ id: 'topic', kind: 'topic', title, category: category ?? null, tags });
  }

  newMessage(people: readonly string[] = []): void {
    this.start({ id: 'message', kind: 'message', people });
  }

  reply(topic: string, post?: string, quote?: { readonly author: string; readonly text: string }): void {
    this.start({ id: `reply-${topic}`, kind: 'reply', topic, post });
    this.update({ post });
    this.asked.set({ html: quote ? `<blockquote><p><strong>${plainToRichText(quote.author).slice(3, -4)} wrote:</strong></p>${plainToRichText(quote.text)}</blockquote><p></p>` : '' });
  }

  edit(topic: string, post: Post): void {
    const own = this.forum.topic(topic)!;
    this.start({ id: `edit-${post.id}`, kind: 'edit', topic, post: post.id, html: post.html, title: own.title, category: own.category, tags: own.tags });
  }

  update(patch: Partial<Draft>): void {
    this.all.update((list) => list.map((draft) => (draft.id === this.openId() ? { ...draft, ...patch, at: Date.now() } : draft)));
  }

  show(id: string): void {
    this.openId.set(id);
    this.size.set('open');
    this.asked.set({ html: '' });
  }

  /** Closes the field; what was written is in the drafts. */
  close(): void {
    const draft = this.open();
    this.openId.set(null);
    if (draft && !this.written(draft)) this.drop(draft.id);
    else if (draft) this.forum.say('Saved in your drafts.');
  }

  drop(id: string): void {
    const draft = this.all().find((own) => own.id === id);
    if (this.openId() === id) this.openId.set(null);
    this.all.update((list) => list.filter((own) => own.id !== id));
    if (draft && this.written(draft)) this.forum.say('Draft thrown away.', () => this.all.update((list) => [draft, ...list]));
  }

  /** Posts it, and goes to where it is. */
  send(): void {
    const draft = this.open();
    if (!draft) return;
    this.openId.set(null);
    this.all.update((list) => list.filter((own) => own.id !== draft.id));
    const title = draft.title.trim();
    if (draft.kind === 'topic') this.forum.go({ page: 'topic', id: this.forum.create(title, draft.category!, draft.tags, draft.html) });
    else if (draft.kind === 'message') this.forum.go({ page: 'topic', id: this.forum.message(title, draft.people, draft.html) });
    else if (draft.kind === 'reply') this.forum.go({ page: 'topic', id: draft.topic!, post: this.forum.reply({ topic: draft.topic!, html: draft.html, replyTo: draft.post }) });
    else {
      const topic = this.forum.topic(draft.topic!)!;
      const post = topic.posts.find((own) => own.id === draft.post)!;
      if (topic.posts[0] === post) this.forum.editTopic(topic.id, { title: title || topic.title, category: draft.category, tags: draft.tags });
      this.forum.editPost(topic.id, post, draft.html);
    }
  }

  private start(draft: Partial<Draft> & Pick<Draft, 'id' | 'kind'>): void {
    const old = this.all().find((own) => own.id === draft.id);
    // One that is open and empty makes room without a word.
    const open = this.open();
    if (open && open.id !== draft.id && !this.written(open)) this.all.update((list) => list.filter((own) => own.id !== open.id));
    if (!old) this.all.update((list) => [{ title: '', category: null, tags: [], people: [], html: '', at: Date.now(), ...draft }, ...list]);
    this.openId.set(draft.id);
    if (old && draft.people?.length) this.update({ people: draft.people });
    this.size.set('open');
    this.asked.set({ html: '' });
  }
}
