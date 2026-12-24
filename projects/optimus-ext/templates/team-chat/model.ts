import type { Channel, ChannelGroup } from 'optimus-ext/channel-list';
import type { ThreadMessage } from 'optimus-ext/message-thread';
import type { Reaction } from 'optimus-ext/reactions';

export const ME = 'me';
/** The place with your friends and direct messages, beside the spaces. */
export const HOME = 'home';

export type Presence = 'online' | 'away' | 'busy' | 'offline';
export const PRESENCE: Readonly<Record<Presence, { readonly label: string; readonly hint: string }>> = {
  online: { label: 'Online', hint: 'You hear everything' },
  away: { label: 'Away', hint: 'Shown when you step out' },
  busy: { label: 'Do not disturb', hint: 'No sounds and no notifications' },
  offline: { label: 'Invisible', hint: 'You look offline, and can still read and write' },
};
/** How somebody else sees it. */
export const seenAs = (presence: Presence): string => (presence === 'offline' ? 'Offline' : PRESENCE[presence].label);

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly presence: Presence;
  /** What they say they are doing. */
  readonly status?: string;
  readonly about: string;
  /** Here since, as a year. */
  readonly since: number;
}

export interface Role {
  readonly id: string;
  readonly name: string;
  /** A colour of the palette: `violet`. */
  readonly color: string;
  readonly can: readonly Permission[];
}
export const PERMISSIONS = { channels: 'Make and change channels', invite: 'Invite people', pin: 'Pin messages', remove: 'Delete messages of others', members: 'Give roles and remove people' } as const;
export type Permission = keyof typeof PERMISSIONS;

/** A channel to write in, one to talk in, or a conversation with one person. */
export interface Room extends Channel {
  readonly kind: 'text' | 'voice' | 'person';
  readonly topic?: string;
  /** Only for the people who were let in. */
  readonly locked?: boolean;
}
export interface RoomGroup extends ChannelGroup {
  readonly channels: readonly Room[];
}
export interface Invite {
  readonly code: string;
  readonly uses: number;
  readonly expires: string;
}
export interface Space {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly ownerId: string;
  readonly groups: readonly RoomGroup[];
  readonly roles: readonly Role[];
  /** Who is in it, with the ids of their roles. */
  readonly members: Readonly<Record<string, readonly string[]>>;
  readonly invites: readonly Invite[];
}

export interface ChatFile {
  readonly name: string;
  readonly size: number;
  readonly url: string;
  /** A picture is shown, another file is a row to download. */
  readonly picture?: boolean;
  readonly width?: number;
  readonly height?: number;
}
export interface Poll {
  readonly question: string;
  readonly multiple: boolean;
  readonly options: readonly { readonly label: string; readonly votes: readonly string[] }[];
  readonly closed?: boolean;
}
export interface ChatMessage extends ThreadMessage {
  /** Rich text, as `ox-rich-text` gives it. */
  readonly html: string;
  readonly reactions?: readonly Reaction[];
  readonly replyTo?: string;
  readonly pinned?: boolean;
  readonly edited?: boolean;
  readonly files?: readonly ChatFile[];
  readonly poll?: Poll;
  /** The channel it was forwarded from. */
  readonly forwarded?: string;
  /** On its way to the server. */
  readonly sending?: boolean;
  /** The answers in a thread of its own. */
  readonly answers?: readonly ChatMessage[];
}

/** What is open beside the messages. */
export type Panel = { readonly kind: 'members' | 'pins' | 'threads' | 'search' | 'inbox' } | { readonly kind: 'thread'; readonly id: string };
/** Which dialog is open, with what it is about. */
export type Dialog =
  | { readonly kind: 'channel'; readonly groupId: string; readonly roomId?: string }
  | { readonly kind: 'group' }
  | { readonly kind: 'space' }
  | { readonly kind: 'invite' }
  | { readonly kind: 'leave' }
  | { readonly kind: 'delete-channel'; readonly roomId: string }
  | { readonly kind: 'space-settings' | 'settings'; readonly section: string }
  | { readonly kind: 'status' }
  | { readonly kind: 'poll'; readonly question?: string }
  | { readonly kind: 'forward'; readonly message: ChatMessage };

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Somebody or a channel named in a message, as the field writes it. */
export const named = (id: string, label: string, char = '@'): string => `<span class="ox-rich-text-mention" data-type="mention" data-id="${id}" data-label="${escape(label)}" data-mention-suggestion-char="${char}">${char}${escape(label)}</span>`;
/** Whether a message names you, or everybody. */
export const namesMe = (message: ChatMessage): boolean => message.authorId !== ME && /data-id="(me|everyone)"/.test(message.html);

/** `12 KB`. */
export function sizeText(bytes: number): string {
  return bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** How the votes of a poll are divided, in percent; a person who picked two counts for both. */
export function shareOf(poll: Poll, index: number): number {
  const voters = new Set(poll.options.flatMap((option) => option.votes)).size;
  return voters ? Math.round((poll.options[index].votes.length / voters) * 100) : 0;
}

/** The poll after a vote; the same option again takes the vote back. */
export function withVote(poll: Poll, index: number, who: string): Poll {
  const mine = poll.options[index].votes.includes(who);
  return {
    ...poll,
    options: poll.options.map((option, own) => {
      const others = option.votes.filter((id) => id !== who);
      if (own === index) return { ...option, votes: mine ? others : [...others, who] };
      return poll.multiple ? option : { ...option, votes: others };
    }),
  };
}

/** `river-cleanup` of ` River cleanup! `: how a text channel is called. */
export function channelNameOf(typed: string): string {
  return typed.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
}
