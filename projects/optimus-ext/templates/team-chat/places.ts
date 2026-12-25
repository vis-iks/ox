import { Injectable, computed, signal } from '@angular/core';
import { type ChannelMove, moveChannel } from 'optimus-ext/channel-list';
import { FRIENDS, PEOPLE, SPACES, direct } from './data';
import { HOME, ME, type Permission, type Person, type Role, type Room, type RoomGroup, type Space, channelNameOf } from './model';

export type Friend = 'friend' | 'incoming' | 'outgoing';
/** The page with your friends, the first place of home. */
export const FRIENDS_PAGE = 'friends';

/** The spaces, their channels and people, and which one is open. Your API goes here. */
@Injectable()
export class Places {
  readonly people = signal<readonly Person[]>(PEOPLE);
  readonly spaces = signal<readonly Space[]>(SPACES);
  readonly spaceId = signal<string>(SPACES[0].id);
  /** The people you have a conversation with, the last one first. */
  readonly directs = signal<readonly string[]>(['bo', 'ada', 'mei']);
  readonly friends = signal<Readonly<Record<string, Friend>>>(FRIENDS);
  /** What you wrote down about somebody; only you see it. */
  readonly notes = signal<Readonly<Record<string, string>>>({ bo: 'Allergic to nuts. Birthday in March.' });
  readonly folded = signal<readonly string[]>([]);
  /** The channel you had open in each space. */
  private readonly opened = signal<Readonly<Record<string, string>>>({ festival: 'general', [HOME]: FRIENDS_PAGE });
  private readonly made = signal(0);

  readonly atHome = computed(() => this.spaceId() === HOME);
  readonly space = computed<Space | null>(() => this.spaces().find((space) => space.id === this.spaceId()) ?? null);
  readonly rooms = computed<readonly Room[]>(() => [...this.spaces().flatMap(roomsOf), ...this.people().filter((person) => person.id !== ME).map(direct)]);
  readonly roomId = computed(() => this.opened()[this.spaceId()] ?? firstRoom(this.space()));
  readonly room = computed(() => this.roomOf(this.roomId()));
  readonly me = computed(() => this.person(ME));

  person(id: string): Person {
    return this.people().find((person) => person.id === id) ?? { id, name: 'Somebody who left', presence: 'offline', about: '', since: 2020 };
  }

  roomOf(id: string): Room | undefined {
    return this.rooms().find((room) => room.id === id);
  }

  /** The space a channel is in, or home for a conversation. */
  spaceOf(roomId: string): string {
    return this.spaces().find((space) => roomsOf(space).some((room) => room.id === roomId))?.id ?? HOME;
  }

  /** Where something is, in words: `#general`, `Ada Vermeer`. */
  nameOf(roomId: string): string {
    const room = this.roomOf(roomId);
    return room?.kind === 'text' ? `#${room.name}` : (room?.name ?? 'Friends');
  }

  roles(personId: string): readonly Role[] {
    const space = this.space();
    return space?.roles.filter((role) => space.members[personId]?.includes(role.id)) ?? [];
  }

  /** Whether you may do something in the open space; its owner may do everything. */
  can(permission: Permission): boolean {
    return this.space()?.ownerId === ME || this.roles(ME).some((role) => role.can.includes(permission));
  }

  show(roomId: string): void {
    const space = this.spaceOf(roomId);
    this.opened.update((opened) => ({ ...opened, [space]: roomId }));
    this.spaceId.set(space);
  }

  /** Puts a conversation on top of the list. */
  raise(personId: string): void {
    this.directs.update((ids) => (ids[0] === personId ? ids : [personId, ...ids.filter((id) => id !== personId)]));
  }

  closeDirect(personId: string): void {
    this.directs.update((ids) => ids.filter((id) => id !== personId));
    if (this.opened()[HOME] === personId) this.opened.update((opened) => ({ ...opened, [HOME]: FRIENDS_PAGE }));
  }

  befriend(personId: string, friend: Friend | null): void {
    this.friends.update((friends) => {
      const rest = Object.fromEntries(Object.entries(friends).filter(([id]) => id !== personId));
      return friend ? { ...rest, [personId]: friend } : rest;
    });
  }

  note(personId: string, text: string): void {
    this.notes.update((notes) => ({ ...notes, [personId]: text }));
  }

  setMe(change: Partial<Person>): void {
    this.people.update((people) => people.map((person) => (person.id === ME ? { ...person, ...change } : person)));
  }

  edit(change: (space: Space) => Space, id = this.spaceId()): void {
    this.spaces.update((spaces) => spaces.map((space) => (space.id === id ? change(space) : space)));
  }

  /** Changes a channel, wherever it is. */
  editRoom(roomId: string, change: Partial<Room>): void {
    const edit = (group: RoomGroup): RoomGroup => ({ ...group, channels: group.channels.map((room) => (room.id === roomId ? { ...room, ...change } : room)) });
    this.edit((space) => ({ ...space, groups: space.groups.map(edit) }), this.spaceOf(roomId));
  }

  addRoom(groupId: string, room: Omit<Room, 'id'>): string {
    const base = channelNameOf(room.name) || 'channel';
    const id = this.roomOf(base) ? `${base}-${this.next()}` : base;
    this.edit((space) => ({ ...space, groups: space.groups.map((group) => (group.id === groupId ? { ...group, channels: [...group.channels, { ...room, id }] } : group)) }));
    return id;
  }

  /** Takes a channel away, and gives a function that puts everything back. */
  removeRoom(roomId: string): () => void {
    const before = this.spaces();
    const open = this.opened();
    const space = this.spaceOf(roomId);
    this.edit((own) => ({ ...own, groups: own.groups.map((group) => ({ ...group, channels: group.channels.filter((room) => room.id !== roomId) })) }), space);
    if (open[space] === roomId) this.opened.set(Object.fromEntries(Object.entries(open).filter(([id]) => id !== space)));
    return () => {
      this.spaces.set(before);
      this.opened.set(open);
    };
  }

  move(move: ChannelMove): void {
    this.edit((space) => ({ ...space, groups: moveChannel(space.groups, move) as readonly RoomGroup[] }));
  }

  /** One place up or down in its group, for who does not drag. */
  nudge(roomId: string, by: -1 | 1): void {
    const group = this.space()?.groups.find((own) => own.channels.some((room) => room.id === roomId));
    if (group) this.move({ channelId: roomId, groupId: group.id, index: Math.max(0, group.channels.findIndex((room) => room.id === roomId) + by) });
  }

  addGroup(label: string): void {
    this.edit((space) => ({ ...space, groups: [...space.groups, { id: `group-${this.next()}`, label, channels: [] }] }));
  }

  addSpace(name: string, about: string): string {
    const id = `space-${this.next()}`;
    const general: Room = { id: `${id}-general`, name: 'general', kind: 'text', icon: 'pi pi-hashtag', topic: 'Say hello' };
    const talk: Room = { id: `${id}-talk`, name: 'Living room', kind: 'voice', icon: 'pi pi-volume-up' };
    const groups = [{ id: 'text', label: 'Text', channels: [general] }, { id: 'voice', label: 'Voice', channels: [talk] }];
    this.spaces.update((spaces) => [...spaces, { id, name, about, ownerId: ME, roles: [], members: { [ME]: [] }, invites: [], groups }]);
    return general.id;
  }

  leave(): () => void {
    const before = this.spaces();
    const { spaceId } = this;
    const left = spaceId();
    spaceId.set(HOME);
    this.spaces.update((spaces) => spaces.filter((space) => space.id !== left));
    return () => {
      this.spaces.set(before);
      spaceId.set(left);
    };
  }

  toggleRole(personId: string, roleId: string): void {
    this.edit((space) => {
      const own = space.members[personId] ?? [];
      return { ...space, members: { ...space.members, [personId]: own.includes(roleId) ? own.filter((id) => id !== roleId) : [...own, roleId] } };
    });
  }

  saveRole(role: Role): void {
    this.edit((space) => ({ ...space, roles: space.roles.some((own) => own.id === role.id) ? space.roles.map((own) => (own.id === role.id ? role : own)) : [...space.roles, role] }));
  }

  removeMember(personId: string): () => void {
    const before = this.spaces();
    this.edit((space) => ({ ...space, members: Object.fromEntries(Object.entries(space.members).filter(([id]) => id !== personId)) }));
    return () => this.spaces.set(before);
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}

export const roomsOf = (space: Space): readonly Room[] => space.groups.flatMap((group) => group.channels);
const firstRoom = (space: Space | null): string => (space ? (roomsOf(space).find((room) => room.kind === 'text')?.id ?? roomsOf(space)[0]?.id ?? '') : FRIENDS_PAGE);
