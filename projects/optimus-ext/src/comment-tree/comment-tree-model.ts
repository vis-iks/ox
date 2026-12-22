/** The tones of a tag after an author's name, Optimus's severities. */
export type CommentTone = 'primary' | 'success' | 'info' | 'warn' | 'danger' | 'secondary';

/** A small marker after the author (the post's author, a moderator, "you"). */
export interface CommentTag {
  /** The word (already translated). */
  readonly label: string;
  /** The colour; `secondary` when left out. */
  readonly tone?: CommentTone;
}

/** What a note shown in place of (or above) the text needs: a comment that was deleted or removed. */
export interface CommentNotice {
  /** Icon classes. */
  readonly icon?: string;
  /** The words (already translated). */
  readonly text: string;
}

/** One comment as the tree shows it; every text is already in the viewer's language. Extra properties stay on it. */
export interface CommentItem {
  readonly id: string;
  /** `null`: a reply to what the tree hangs under (a post, a ticket). */
  readonly parentId: string | null;
  /** `null` once the author is gone: the tree shows its "deleted author" text. */
  readonly author: string | null;
  /** Where the author's page is; the name is a real link when it is set. */
  readonly authorHref?: string | null;
  readonly tags?: readonly CommentTag[];
  /** The text, plain; a slot draws Markdown or anything else. `null` leaves the text out. */
  readonly body: string | null;
  /** The text is shown dimmed and set apart (a removed comment a moderator still reads). */
  readonly bodyMuted?: boolean;
  /** A note above the text. */
  readonly notice?: CommentNotice | null;
  /** How long ago (already translated); the exact instant goes in `datetime`. */
  readonly time: string;
  /** ISO 8601 instant, for `<time datetime>`. */
  readonly datetime?: string;
  /** Said after the time while the comment is folded (a score, a count; already translated). */
  readonly summary?: string;
  /** Starts folded (a low-scored comment); a reader can still open it. */
  readonly collapsed?: boolean;
  /** Drawn out (the comment a link pointed at, or one just posted). */
  readonly highlighted?: boolean;
  /** Whether Reply shows; `true` when left out. */
  readonly canReply?: boolean;
}

export interface CommentNode<T extends { readonly id: string; readonly parentId: string | null } = CommentItem> {
  readonly entry: T;
  readonly depth: number;
  readonly children: readonly CommentNode<T>[];
  /** Every reply below it, at any depth. */
  readonly descendants: number;
}

/**
 * Comments as a tree, siblings in the order given (sort the flat list first). With `focusId`, the
 * tree starts at that comment ("continue this thread"); comments whose parent is missing are left
 * out rather than shown as top-level.
 */
export function buildCommentTree<T extends { readonly id: string; readonly parentId: string | null }>(entries: readonly T[], focusId: string | null = null): CommentNode<T>[] {
  const byParent = new Map<string | null, T[]>();
  for (const entry of entries) {
    const siblings = byParent.get(entry.parentId);
    if (siblings) siblings.push(entry);
    else byParent.set(entry.parentId, [entry]);
  }
  const build = (entry: T, depth: number): CommentNode<T> => {
    const children = (byParent.get(entry.id) ?? []).map((child) => build(child, depth + 1));
    return { entry, depth, children, descendants: children.reduce((sum, child) => sum + 1 + child.descendants, 0) };
  };
  if (focusId !== null) {
    const focus = entries.find((entry) => entry.id === focusId);
    return focus ? [build(focus, 0)] : [];
  }
  return (byParent.get(null) ?? []).map((entry) => build(entry, 0));
}

/** Whether a comment shows folded: it starts folded (`collapsed`) or not, and the reader's toggles flip that. */
export function commentIsFolded(entry: { readonly id: string; readonly collapsed?: boolean }, toggled: ReadonlySet<string>): boolean {
  return toggled.has(entry.id) !== (entry.collapsed ?? false);
}

/** `toggled` with `id` flipped; the set it was is left alone. */
export function toggleId(toggled: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(toggled);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** Whether a branch past the depth limit continues on a page of its own instead of nesting further. */
export function continuesElsewhere(depth: number, maxDepth: number, hasLink: boolean): boolean {
  return hasLink && depth + 1 >= maxDepth;
}
