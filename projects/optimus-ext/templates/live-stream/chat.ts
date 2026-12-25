import { Injectable, computed, inject, signal } from '@angular/core';
import { Channels } from './channels';
import { RUDE, SAYINGS, VOICES } from './data';
import { type Badge, type Line, ME, type Modes, type Voice } from './model';
import { Timers } from './timers';

const OPEN: Modes = { slow: 0, followers: false, subscribers: false, emotes: false };
/** How each channel starts. */
const MODES: Readonly<Record<string, Modes>> = { chess: { ...OPEN, slow: 10 }, letters: { ...OPEN, followers: true }, laps: { ...OPEN, followers: true, slow: 5 }, dough: { ...OPEN, subscribers: true } };
const PINNED: Readonly<Record<string, string>> = { clay: 'Bowls from tonight go to people who write “bowl” in the last ten minutes.', chess: 'Write your move like this: e4, Nf3 or O-O. The move with the most votes is played.' };
/** Longer chats forget their first lines, as a stream runs for hours. */
const KEEP = 200;
const WELCOME = ['subscribed for the first time', 'subscribed for 6 months in a row', 'gave 5 subscriptions to the chat', 'came over with 84 people'];

/** The chat of the channel that is open: who says what, what is allowed, and what moderators do about it. */
@Injectable()
export class Chat {
  private readonly channels = inject(Channels);
  private readonly timers = inject(Timers);
  readonly channelId = signal<string | null>(null);
  private readonly all = signal<Readonly<Record<string, readonly Line[]>>>({});
  readonly lines = computed(() => this.all()[this.channelId() ?? ''] ?? []);
  /** You read back: the chat stands still and counts what comes in. */
  readonly paused = signal(false);
  readonly missed = signal(0);
  readonly drafts = signal<Readonly<Record<string, string>>>({});
  readonly replying = signal<Line | null>(null);
  private readonly allModes = signal(MODES);
  readonly modes = computed(() => this.allModes()[this.channelId() ?? ''] ?? OPEN);
  private readonly pins = signal<Readonly<Record<string, string | null>>>(PINNED);
  readonly pinned = computed(() => this.pins()[this.channelId() ?? ''] ?? null);
  /** Until when somebody may not write, per name; `Infinity` is for good. */
  readonly silenced = signal<Readonly<Record<string, number>>>({});
  /** People whose messages you do not want to see. */
  readonly blocked = signal<ReadonlySet<string>>(new Set());
  /** Seconds until you may write again. */
  readonly wait = signal(0);
  /** Everybody you can name: who is in the chat. */
  readonly people = signal<readonly Voice[]>(VOICES);
  /** What stops you from writing, if something does. */
  readonly closed = computed<'followers' | 'subscribers' | null>(() => {
    const id = this.channelId();
    if (!id || this.channels.moderates(id)) return null;
    if (this.modes().subscribers && !this.channels.subscriptions()[id]) return 'subscribers';
    return this.modes().followers && !this.channels.followed()[id] ? 'followers' : null;
  });
  private readonly stop = signal<(() => void) | undefined>(undefined);
  private readonly made = signal(0);
  private readonly said = signal(0);

  /** Opens the chat of a live channel, or closes it with `null`. */
  open(id: string | null): void {
    if (this.channelId() === id) return;
    this.stop()?.();
    this.channelId.set(id);
    this.paused.set(false);
    this.missed.set(0);
    this.replying.set(null);
    this.wait.set(0);
    if (!id || !this.channels.of(id).viewers) return;
    // An hour of talk went before you came in; your own chat starts empty.
    if (!this.all()[id] && id !== ME) for (let i = 18; i > 0; i--) this.hear(id, Date.now() - i * 9000);
    this.next(id);
  }

  draft(text: string): void {
    this.drafts.update((all) => ({ ...all, [this.channelId() ?? '']: text }));
  }

  /** Writes your line. */
  say(text: string, more: Partial<Line> = {}): void {
    const id = this.channelId();
    if (!id || !text.trim()) return;
    const reply = this.replying();
    this.add(id, { author: ME, badges: this.badges(id), text: text.trim(), replyTo: reply ? { author: reply.author, text: reply.text } : undefined, ...more });
    this.replying.set(null);
    this.resume();
    if (this.modes().slow && !this.channels.moderates(id)) this.count(this.modes().slow);
    if (text.trim().endsWith('?')) this.timers.after(2600, () => this.add(id, { author: 'noor', badges: ['moderator', 'subscriber'], text: 'good question, I will ask', replyTo: { author: ME, text } }));
  }

  /** The page tells what happened. */
  tell(id: string, text: string, more: Partial<Line> = {}): void {
    this.add(id, { kind: 'notice', author: '', badges: [], text, ...more });
  }

  celebrate(id: string, author: string, headline: string, text = ''): void {
    this.add(id, { kind: 'celebration', author, badges: author === ME ? this.badges(id) : [], headline, text });
  }

  resume(): void {
    this.paused.set(false);
    this.missed.set(0);
  }

  linesOf(name: string): readonly Line[] {
    return this.lines().filter((line) => line.author === name && line.kind === 'message');
  }

  /** Hides one message. Gives the way back. */
  remove(line: Line): () => void {
    this.change((own) => (own.id === line.id ? { ...own, deleted: true } : own));
    return () => this.restore(line);
  }

  restore(line: Line): void {
    this.change((own) => (own.id === line.id ? { ...own, deleted: false } : own));
  }

  /** Nobody hears from them for this many seconds; what they said goes too. Gives the way back. */
  silence(name: string, seconds: number): () => void {
    const gone = new Set(this.linesOf(name).filter((line) => !line.deleted).map((line) => line.id));
    this.silenced.update((all) => ({ ...all, [name]: Date.now() + seconds * 1000 }));
    this.change((line) => (gone.has(line.id) ? { ...line, deleted: true } : line));
    return () => {
      this.release(name);
      this.change((line) => (gone.has(line.id) ? { ...line, deleted: false } : line));
    };
  }

  release(name: string): void {
    this.silenced.update(({ [name]: _, ...rest }) => rest);
  }

  isSilenced(name: string): boolean {
    return (this.silenced()[name] ?? 0) > Date.now();
  }

  /** Makes somebody a moderator or guest of honour of this chat, or not any more. */
  toggleBadge(name: string, badge: Badge): void {
    const change = (badges: readonly Badge[]): readonly Badge[] => (badges.includes(badge) ? badges.filter((own) => own !== badge) : [badge, ...badges]);
    this.people.update((all) => all.map((voice) => (voice.name === name ? { ...voice, badges: change(voice.badges) } : voice)));
    this.change((line) => (line.author === name ? { ...line, badges: this.voice(name).badges } : line));
  }

  voice(name: string): Voice {
    return this.people().find((voice) => voice.name === name) ?? { name, badges: name === ME && this.channelId() ? this.badges(this.channelId() ?? '') : [] };
  }

  block(name: string): () => void {
    this.blocked.update((all) => new Set([...all, name]));
    return () => this.unblock(name);
  }

  unblock(name: string): void {
    this.blocked.update((all) => new Set([...all].filter((own) => own !== name)));
  }

  setModes(change: Partial<Modes>): void {
    const id = this.channelId();
    if (id) this.allModes.update((all) => ({ ...all, [id]: { ...this.modes(), ...change } }));
  }

  pin(text: string | null): void {
    const id = this.channelId();
    if (id) this.pins.update((all) => ({ ...all, [id]: text }));
  }

  clear(): () => void {
    const id = this.channelId() ?? '';
    const before = this.lines();
    this.all.update((all) => ({ ...all, [id]: [] }));
    return () => this.all.update((all) => ({ ...all, [id]: [...before, ...(all[id] ?? [])] }));
  }

  private badges(id: string): readonly Badge[] {
    const own: Badge[] = id === ME ? ['host'] : this.channels.moderates(id) ? ['moderator'] : [];
    return this.channels.subscriptions()[id] ? [...own, 'subscriber'] : own;
  }

  private add(id: string, line: Partial<Line> & Pick<Line, 'author' | 'text' | 'badges'>): void {
    const made: Line = { kind: 'message', at: Date.now(), ...line, id: this.nextId() };
    const waits = this.paused() && id === this.channelId();
    // Nothing goes from the top while you read there.
    this.all.update((all) => ({ ...all, [id]: [...(all[id] ?? []), made].slice(waits ? -1000 : -KEEP) }));
    if (waits) this.missed.update((count) => count + 1);
  }

  private change(change: (line: Line) => Line): void {
    const id = this.channelId() ?? '';
    this.all.update((all) => ({ ...all, [id]: (all[id] ?? []).map(change) }));
  }

  /** Somebody says something; now and then there is something to celebrate, or to moderate. */
  private hear(id: string, at = Date.now()): void {
    const turn = this.said();
    this.said.set(turn + 1);
    const voices = this.people().filter((voice) => !this.isSilenced(voice.name));
    const voice = voices[(turn * 7 + 3) % voices.length];
    if (!voice) return;
    if (turn % 23 === 19) return this.add(id, { kind: 'celebration', at, author: voice.name, badges: voice.badges, headline: WELCOME[Math.floor(turn / 23) % WELCOME.length], text: turn % 2 ? 'Thank you for the good evenings heyLove' : '' });
    if (turn % 31 === 11) return this.add(id, { at, author: 'cheap_fans_4u', badges: [], text: RUDE[turn % RUDE.length] });
    const earlier = turn % 9 === 5 ? (this.all()[id] ?? []).filter((line) => line.kind === 'message' && !line.deleted).at(-2) : undefined;
    this.add(id, { at, author: voice.name, badges: voice.badges, text: earlier ? 'the same here' : SAYINGS[(turn * 5 + 2) % SAYINGS.length], replyTo: earlier ? { author: earlier.author, text: earlier.text } : undefined });
  }

  /** A bigger audience talks faster. */
  private next(id: string): void {
    const viewers = this.channels.of(id).viewers;
    const pace = viewers > 2000 ? 1100 : viewers > 500 ? 1900 : 3200;
    this.stop.set(this.timers.after(pace * (0.5 + Math.random()), () => {
      if (!this.isSilenced('cheap_fans_4u') || this.said() % 31 !== 11) this.hear(id);
      else this.said.update((own) => own + 1);
      this.next(id);
    }));
  }

  private count(seconds: number): void {
    this.wait.set(seconds);
    if (seconds > 0) this.timers.after(1000, () => this.wait() === seconds && this.count(seconds - 1));
  }

  private nextId(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
