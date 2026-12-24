/** A place to talk or read: a channel, a room, a folder. */
export interface Channel {
  readonly id: string;
  readonly name: string;
  /** An icon class (`pi pi-hashtag`). */
  readonly icon?: string;
  /** The colour of the icon, any CSS colour: a label. */
  readonly color?: string;
  /** Something is new in it. */
  readonly unread?: boolean;
  /** How often the viewer was named in what is new. */
  readonly mentions?: number;
  /** The viewer does not want to hear of it: it is faint and shows no dot, only mentions. */
  readonly muted?: boolean;
}

/** Channels under one heading; without a `label` they stand on their own and cannot fold. */
export interface ChannelGroup {
  readonly id: string;
  readonly label?: string;
  readonly channels: readonly Channel[];
}

/** Whether a channel asks for attention: something is new and it is not muted, or the viewer was named. */
export function unreadIn(channel: Channel): boolean {
  return !!channel.mentions || (!!channel.unread && !channel.muted);
}

/** The channels of a group that are shown: all of them, and when it is folded the open one and those that ask for attention. */
export function shownChannels(group: ChannelGroup, folded: boolean, selectedId: string | null): readonly Channel[] {
  return folded ? group.channels.filter((channel) => channel.id === selectedId || unreadIn(channel)) : group.channels;
}

/** A channel dragged to another place: the group it went to, and its place there. */
export interface ChannelMove {
  readonly channelId: string;
  readonly groupId: string;
  readonly index: number;
}

/** The groups after a move. */
export function moveChannel(groups: readonly ChannelGroup[], { channelId, groupId, index }: ChannelMove): readonly ChannelGroup[] {
  const channel = groups.flatMap((group) => group.channels).find((own) => own.id === channelId);
  if (!channel) return groups;
  return groups.map((group) => {
    const rest = group.channels.filter((own) => own.id !== channelId);
    return { ...group, channels: group.id === groupId ? [...rest.slice(0, index), channel, ...rest.slice(index)] : rest };
  });
}
