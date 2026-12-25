import { Injectable, computed, inject, signal } from '@angular/core';
import { CIRCLES, INVITATIONS, VAULTS } from './data-share';
import { Frame, keep } from './frame';
import { type Circle, type Group, ME, type Member, type Right, type Vault } from './model';
import { RIGHTS, RIGHT_IDS } from './names';
import { WORDS } from './word-list';
import { chance } from './making';
import { firstName, newId, now, people } from './words';

/** One person who can open a vault, what they may do, and why. */
export interface Opener {
  readonly member: Member;
  readonly right: Right;
  /** The groups it comes from; none when it is given to them by name. */
  readonly through: readonly string[];
}
const most = (rights: readonly (Right | undefined)[]): Right | null => [...RIGHT_IDS].reverse().find((right) => rights.includes(right)) ?? null;
export const atLeast = (right: Right | null, wanted: Right): boolean => !!right && RIGHT_IDS.indexOf(right) >= RIGHT_IDS.indexOf(wanted);

/** The form that is open: somebody new, letting somebody in, a person, a vault, a group, or a whole new family or company. A form without an `id` makes a new one. */
export type ShareForm =
  | { readonly what: 'begin' }
  | { readonly what: 'invite' | 'vault' | 'group'; readonly circle: string; readonly id?: string }
  | { readonly what: 'letIn' | 'member'; readonly circle: string; readonly id: string };

/** The families and companies you share with, their vaults, and who may do what in them. Let your server decide the same. */
@Injectable()
export class Sharing {
  private readonly frame = inject(Frame);
  readonly circles = signal<readonly Circle[]>(CIRCLES);
  readonly vaults = signal<readonly Vault[]>(VAULTS);
  readonly invitations = signal(INVITATIONS);
  readonly form = signal<ShareForm | null>(null);
  /** Who has to be let in, or did not answer yet. */
  readonly waiting = computed(() => this.circles().flatMap(({ members }) => members).filter(({ state }) => state === 'ready').length + this.invitations().length);

  circle(id: string | null | undefined): Circle | undefined {
    return this.circles().find((own) => own.id === id);
  }
  vault(id: string): Vault {
    return this.vaults().find((own) => own.id === id) ?? this.vaults()[0];
  }
  /** The form, when it is this one. */
  formOf<W extends ShareForm['what']>(what: W): (ShareForm & { readonly what: W }) | null {
    const form = this.form();
    return form?.what === what ? (form as ShareForm & { readonly what: W }) : null;
  }
  /** Whether you look after it, and so may change who is in it. */
  runs(circle: Circle): boolean {
    return circle.members.some(({ id, runs }) => id === ME && runs);
  }
  vaultsOf(circle: string): readonly Vault[] {
    return this.vaults().filter((own) => own.circle === circle);
  }
  /** Somebody by name, from any family or company. */
  nameOf(person: string): string {
    return this.circles().flatMap(({ members }) => members).find(({ id }) => id === person)?.name ?? 'Somebody';
  }

  /** The most that somebody may do, by name or through a group. */
  rightOf(vault: Vault, member: Member | undefined): Right | null {
    if (!member) return vault.people[ME] ?? null;
    return member.state === 'in' ? most([vault.people[member.id], ...member.groups.map((group) => vault.groups[group])]) : null;
  }
  myRight(vault: string): Right | null {
    const own = this.vault(vault);
    return this.rightOf(own, this.circle(own.circle)?.members.find(({ id }) => id === ME));
  }
  may(item: { readonly vault: string }, right: Right): boolean {
    return atLeast(this.myRight(item.vault), right);
  }
  /** Everybody who can open it, those who may do most first. */
  openers(vault: Vault): readonly Opener[] {
    return (this.circle(vault.circle)?.members ?? []).flatMap((member) => {
      const right = this.rightOf(vault, member);
      if (!right) return [];
      const through = this.circle(vault.circle)!.groups.filter(({ id }) => vault.people[member.id] !== right && member.groups.includes(id) && vault.groups[id] === right).map(({ name }) => name);
      return [{ member, right, through }];
    }).sort((a, b) => RIGHT_IDS.indexOf(b.right) - RIGHT_IDS.indexOf(a.right));
  }
  /** Whom to ask when you may not do it yourself. */
  keeper(vault: string): string {
    return this.openers(this.vault(vault)).find(({ member, right }) => right === 'manage' && member.id !== ME)?.member.name ?? 'whoever looks after it';
  }
  /** Those of yours that you can put something in. */
  readonly open = computed(() => this.vaults().filter(({ id }) => atLeast(this.myRight(id), 'change')));

  private change(circle: string, change: (own: Circle) => Circle): void {
    this.circles.update((all) => all.map((own) => (own.id === circle ? change(own) : own)));
  }
  member(circle: string, id: string, patch: Partial<Member>): void {
    this.change(circle, (own) => ({ ...own, members: own.members.map((member) => (member.id === id ? { ...member, ...patch } : member)) }));
  }

  /** Sends an invitation to each address. Whoever is there already gets none. */
  invite(circle: string, emails: readonly string[], runs: boolean, groups: readonly string[], rights: Readonly<Record<string, Right>>): number {
    const undo = keep(this.circles, this.vaults);
    const there = new Set(this.circle(circle)?.members.map(({ email }) => email.toLowerCase()));
    const fresh = [...new Set(emails.map((email) => email.trim().toLowerCase()))].filter((email) => email && !there.has(email));
    const members = fresh.map((email): Member => ({ id: newId('member'), name: nameFrom(email), email, state: 'invited', runs, groups, since: now(), words: Array.from({ length: 4 }, () => WORDS[chance(WORDS.length)]).join(' ') }));
    this.change(circle, (own) => ({ ...own, members: [...own.members, ...members] }));
    this.vaults.update((all) => all.map((vault) => (vault.circle === circle && rights[vault.id] ? { ...vault, people: { ...vault.people, ...Object.fromEntries(members.map(({ id }) => [id, rights[vault.id]])) } } : vault)));
    if (members.length) this.frame.undoable(members.length === 1 ? `Invited ${members[0].email}` : `Invited ${people(members.length)}`, undo);
    else this.frame.say('They are all in it already');
    return members.length;
  }
  letIn(circle: string, member: Member): void {
    const undo = keep(this.circles);
    this.member(circle, member.id, { state: 'in', since: now() });
    this.frame.undoable(`${member.name} can now open what you share`, undo);
  }
  /** Why somebody cannot leave: a family or company needs one person who looks after it. */
  needed(circle: Circle, member: Member): boolean {
    return member.runs && !circle.members.some(({ id, runs, state }) => id !== member.id && runs && state === 'in');
  }
  remove(circle: string, member: Member): void {
    const own = this.circle(circle);
    if (!own || this.needed(own, member)) return this.frame.say(`Let somebody else look after ${own?.name ?? 'it'} first`);
    const undo = keep(this.circles, this.vaults);
    this.vaults.update((all) => all.map((vault) => (vault.circle === circle ? { ...vault, people: without(vault.people, member.id) } : vault)));
    this.change(circle, ({ members, ...rest }) => ({ ...rest, members: members.filter(({ id }) => id !== member.id) }));
    this.frame.undoable(member.state === 'in' ? `${member.name} cannot open anything of ${own.name} any more. Change what they knew by heart` : `The invitation of ${member.name} is gone`, undo);
  }
  setRuns(circle: string, member: Member, runs: boolean): void {
    const own = this.circle(circle)!;
    if (!runs && this.needed(own, member)) return this.frame.say(`Somebody has to look after ${own.name}`);
    this.member(circle, member.id, { runs });
  }

  /** What somebody or a group may do with a vault; `null` takes it away. One person has to keep managing it. */
  setRight(vault: string, who: 'people' | 'groups', id: string, right: Right | null): void {
    const own = this.vault(vault);
    const next: Vault = { ...own, [who]: right ? { ...own[who], [id]: right } : without(own[who], id) };
    if (!this.openers(next).some((opener) => opener.right === 'manage')) return this.frame.say(`Somebody has to manage ${own.name}`);
    const undo = keep(this.vaults);
    this.vaults.update((all) => all.map((old) => (old.id === vault ? next : old)));
    const name = who === 'people' ? firstName(this.nameOf(id)) : this.circle(own.circle)?.groups.find((group) => group.id === id)?.name;
    this.frame.undoable(right ? `${name}: ${RIGHTS[right].name.toLowerCase()} in ${own.name}` : `${name} cannot open ${own.name} any more`, undo);
  }
  addVault(circle: string, name: string, icon: string): string {
    const undo = keep(this.vaults);
    const id = newId('vault');
    this.vaults.update((all) => [...all, { id, name, icon, circle, people: { [ME]: 'manage' }, groups: {} }]);
    this.frame.undoable(`${name} is there. Nobody but you can open it yet`, undo);
    return id;
  }
  changeVault(id: string, patch: Partial<Pick<Vault, 'name' | 'icon'>>): void {
    this.vaults.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }

  /** Its name and who is in it; without an `id` it is a new one. */
  saveGroup(circle: string, name: string, members: readonly string[], known?: string): void {
    const undo = keep(this.circles);
    const id = known ?? newId('group');
    if (!known) this.change(circle, (own) => ({ ...own, groups: [...own.groups, { id, name }] }));
    this.frame.undoable(known ? `${name} is saved` : `${name} is there. Say in a vault what this group may do`, undo);
    this.change(circle, (own) => ({
      ...own,
      groups: own.groups.map((group) => (group.id === id ? { ...group, name } : group)),
      members: own.members.map((member) => ({ ...member, groups: members.includes(member.id) ? [...new Set([...member.groups, id])] : member.groups.filter((group) => group !== id) })),
    }));
  }
  removeGroup(circle: string, group: Group): void {
    const undo = keep(this.circles, this.vaults);
    this.vaults.update((all) => all.map((vault) => ({ ...vault, groups: without(vault.groups, group.id) })));
    this.change(circle, (own) => ({ ...own, groups: own.groups.filter(({ id }) => id !== group.id), members: own.members.map((member) => ({ ...member, groups: member.groups.filter((id) => id !== group.id) })) }));
    this.frame.undoable(`The group ${group.name} is gone`, undo);
  }

  /** Begins a family or company of your own, with one vault in it. */
  begin(name: string, kind: Circle['kind']): void {
    const undo = keep(this.circles, this.vaults);
    const id = newId('circle');
    const me = this.circles().flatMap(({ members }) => members).find((own) => own.id === ME)!;
    this.circles.update((all) => [...all, { id, name, kind, groups: [], members: [{ ...me, runs: true, groups: [], since: now() }] }]);
    this.vaults.update((all) => [...all, { id: newId('vault'), name: 'Shared', icon: kind === 'family' ? 'pi pi-home' : 'pi pi-briefcase', circle: id, people: { [ME]: 'manage' }, groups: {} }]);
    this.frame.place.set({ page: 'share', circle: id });
    this.frame.undoable(`${name} is there. Now invite somebody`, () => { undo(); this.frame.show('share'); });
  }
  answer(id: string, yes: boolean): void {
    const undo = keep(this.circles, this.vaults, this.invitations);
    const own = this.invitations().find((invitation) => invitation.id === id)!;
    this.invitations.update((all) => all.filter((invitation) => invitation.id !== id));
    if (yes) {
      const me = this.circles().flatMap(({ members }) => members).find((member) => member.id === ME)!;
      const from: Member = { id: `${id}-from`, name: own.from, email: 'karim@clubdemeeuwen.example', state: 'in', runs: true, groups: [], since: now(), words: 'gravel tulip rocket spoon' };
      this.circles.update((all) => [...all, { id, name: own.name, kind: 'company', groups: [], members: [from, { ...me, runs: false, groups: [], since: now() }] }]);
      this.vaults.update((all) => [...all, { id: `${id}-vault`, name: 'Canteen', icon: 'pi pi-shop', circle: id, people: { [from.id]: 'manage', [ME]: 'see' }, groups: {} }]);
    }
    this.frame.undoable(yes ? `You are in ${own.name}` : `You said no to ${own.name}`, undo);
  }
}

function without<T>(all: Readonly<Record<string, T>>, id: string): Readonly<Record<string, T>> {
  return Object.fromEntries(Object.entries(all).filter(([key]) => key !== id));
}
/** `anna.de-wit@…` is probably called Anna De Wit; they put their own name in when they say yes. */
const nameFrom = (email: string): string => email.split('@')[0].split(/[._-]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(' ') || email;
