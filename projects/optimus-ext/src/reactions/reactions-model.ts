/** One emoji under a message, with how many people gave it. */
export interface Reaction {
  readonly emoji: string;
  readonly count: number;
  /** The viewer is one of them. */
  readonly mine: boolean;
  /** Who, by name; shown on hover. */
  readonly people?: readonly string[];
}

/** A press: the emoji, and whether the viewer gives it (`true`) or takes it back. */
export interface ReactionEvent {
  readonly emoji: string;
  readonly on: boolean;
}

/** Whether the viewer has given `emoji`. */
export function hasReacted(reactions: readonly Reaction[], emoji: string): boolean {
  return reactions.some((reaction) => reaction.emoji === emoji && reaction.mine);
}

/** The reactions after a press: the count one up or down in its place, a new emoji at the end, and none left out. */
export function withReaction(reactions: readonly Reaction[], { emoji, on }: ReactionEvent): readonly Reaction[] {
  if (hasReacted(reactions, emoji) === on) return reactions;
  if (!reactions.some((reaction) => reaction.emoji === emoji)) return [...reactions, { emoji, count: 1, mine: true }];
  return reactions.map((reaction) => (reaction.emoji === emoji ? { ...reaction, count: reaction.count + (on ? 1 : -1), mine: on } : reaction)).filter((reaction) => reaction.count > 0);
}
