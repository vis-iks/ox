import { Injectable, computed, inject, signal } from '@angular/core';
import { isRichTextEmpty } from 'optimus-ext/rich-text';
import { DAY, type Kind, type Picture } from './model';
import { Feed } from './store';

export interface Draft {
  readonly id: string;
  readonly at: number;
  readonly kind: Kind;
  readonly community: string | null;
  readonly title: string;
  readonly html: string;
  readonly pictures: readonly Picture[];
  readonly video: string;
  readonly address: string;
  readonly options: readonly string[];
  /** How long a poll stays open. */
  readonly days: number;
  readonly flair: string | null;
  readonly spoiler: boolean;
  readonly sensitive: boolean;
  /** The post it shows again in another community. */
  readonly from: string | null;
  /** When it posts itself. */
  readonly due: number | null;
}

/** Posts you are writing, and those that wait for their moment. */
@Injectable()
export class Drafts {
  private readonly feed = inject(Feed);
  readonly all = signal<readonly Draft[]>([]);
  readonly kept = computed(() => this.all().filter((draft) => !draft.due));
  readonly scheduled = computed(() => this.all().filter((draft) => draft.due).sort((a, b) => a.due! - b.due!));
  /** The one you were writing when you left the page. */
  readonly last = signal<string | null>(null);
  private readonly made = signal(0);

  fresh(community: string | null = null, from: string | null = null): Draft {
    return { id: `draft-${this.next()}`, at: Date.now(), kind: 'text', community, title: this.feed.post(from ?? '')?.title ?? '', html: '', pictures: [], video: '', address: '', options: ['', ''], days: 3, flair: null, spoiler: false, sensitive: false, from, due: null };
  }

  written(draft: Draft): boolean {
    return !!draft.title.trim() || !isRichTextEmpty(draft.html) || draft.pictures.length > 0 || !!draft.video || !!draft.address.trim() || draft.options.some((option) => option.trim());
  }

  /** Keeps what is in it; an empty one is forgotten. */
  keep(draft: Draft): void {
    this.all.update((list) => [...(this.written(draft) ? [{ ...draft, at: Date.now() }] : []), ...list.filter((own) => own.id !== draft.id)]);
    if (!draft.due) this.last.set(this.written(draft) ? draft.id : null);
  }

  drop(id: string): void {
    const before = this.all();
    this.all.set(before.filter((own) => own.id !== id));
    if (this.last() === id) this.last.set(null);
    this.feed.say('Draft thrown away.', () => this.all.set(before));
  }

  /** What is still needed before it can go. */
  missing(draft: Draft): string {
    if (!draft.community) return 'Pick a community.';
    if (!draft.title.trim()) return 'Give it a title.';
    if (draft.kind === 'pictures' && !draft.pictures.length) return 'Add a picture.';
    if (draft.kind === 'video' && !draft.video) return 'Add a video.';
    if (draft.kind === 'link' && !/^https?:\/\/\S+\.\S+/.test(draft.address.trim())) return 'Give the whole address, with https.';
    if (draft.kind === 'poll' && draft.options.filter((option) => option.trim()).length < 2) return 'Give at least two choices.';
    return '';
  }

  /** Posts it and gives the id of the post. */
  post(draft: Draft): string {
    this.all.update((list) => list.filter((own) => own.id !== draft.id));
    if (this.last() === draft.id) this.last.set(null);
    const address = draft.address.trim();
    const post: Parameters<Feed['publish']>[0] = {
      community: draft.community!,
      title: draft.title.trim(),
      kind: draft.kind,
      html: isRichTextEmpty(draft.html) ? undefined : draft.html,
      pictures: draft.kind === 'pictures' ? draft.pictures : undefined,
      video: draft.kind === 'video' ? { seconds: 0, src: draft.video } : undefined,
      link: draft.kind === 'link' ? { href: address, title: address.replace(/^https?:\/\/(www\.)?/, ''), text: '' } : undefined,
      poll: draft.kind === 'poll' ? { mine: null, ends: Date.now() + draft.days * DAY, options: draft.options.filter((option) => option.trim()).map((text, i) => ({ id: `${i}`, text: text.trim(), votes: 0 })) } : undefined,
      flair: draft.flair ?? undefined,
      spoiler: draft.spoiler || undefined,
      sensitive: draft.sensitive || undefined,
      from: draft.from ?? undefined,
    };
    return this.feed.publish(post);
  }

  schedule(draft: Draft, due: number): void {
    this.keep({ ...draft, due });
    this.last.set(null);
    // The browser cannot wait longer than this in one go; a server would do it for you.
    if (due - Date.now() < 20 * DAY) {
      this.feed.later(() => {
        const own = this.all().find((other) => other.id === draft.id);
        if (own?.due === due) this.post(own);
      }, due - Date.now());
    }
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
