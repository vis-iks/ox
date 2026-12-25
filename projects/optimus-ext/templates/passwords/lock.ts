import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { codeAt, readKey } from './codes';
import { Clip } from './clip';
import { Clock } from './clock';
import { Frame } from './frame';

/** What opens the vault in this example, and the page says so. A real app never knows the main password. */
export const EXAMPLE_PASSWORD = 'three-example-otters';
export const EXAMPLE_PIN = '2468';
/** After so many wrong ones the PIN is no use any more, so nobody can go through all of them. */
export const MOST_TRIES = 5;

/** The door of the vault: open, locked (your PIN will do) or signed out (it takes the main password, and a code). */
export type Door = 'open' | 'locked' | 'out';

/**
 * Locks and unlocks. **Nothing here is encrypted**: the items are plain objects, and the password is compared with a
 * word in this file. In a real app `open` makes a key of the main password (Argon2, or PBKDF2 of Web Crypto as in
 * `seal.ts`), opens the encrypted vault with it, and `lock` throws the key and everything it opened away.
 */
@Injectable()
export class Lock {
  private readonly clock = inject(Clock);
  private readonly frame = inject(Frame);
  private readonly clip = inject(Clip);
  readonly door = signal<Door>('open');
  private readonly main = signal(EXAMPLE_PASSWORD);
  readonly hint = signal('Animals at a school desk');
  readonly pin = signal<string | null>(EXAMPLE_PIN);
  private readonly tries = signal(0);
  /** Whether the PIN will do now. */
  readonly pinWorks = computed(() => this.door() === 'locked' && !!this.pin() && this.tries() < MOST_TRIES);
  readonly triesLeft = computed(() => MOST_TRIES - this.tries());
  /** The secret of your authenticator app, when signing in takes two steps. */
  readonly steps = signal<string | null>(null);

  /** Minutes without a touch until it locks; `null` is never. */
  readonly after = signal<number | null>(15);
  private readonly touched = signal(Date.now());
  /** Seconds until it locks. */
  readonly left = computed(() => (this.after() === null ? Infinity : Math.ceil((this.touched() + this.after()! * 60_000 - this.clock.now()) / 1000)));

  /** What needs the main password once more, and what happens then. */
  readonly asking = signal<{ readonly name: string; readonly run: () => void } | null>(null);
  /** The thing you gave it for: it is not asked again while that is open. */
  private readonly trusted = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.door() === 'open' && this.left() <= 0) untracked(() => this.lock());
    });
    effect(() => {
      if (this.frame.place().item !== untracked(this.trusted)) this.trusted.set(null);
    });
    const touch = () => this.touch();
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
    for (const event of events) document.addEventListener(event, touch, { passive: true, capture: true });
    inject(DestroyRef).onDestroy(() => events.forEach((event) => document.removeEventListener(event, touch, { capture: true })));
  }

  /** Somebody is here. */
  touch(): void {
    if (Date.now() - untracked(this.touched) > 500) this.touched.set(Date.now());
  }
  lock(door: Door = 'locked'): void {
    this.frame.clear();
    this.asking.set(null);
    this.trusted.set(null);
    this.tries.set(0);
    void this.clip.clear();
    this.door.set(door);
  }
  isMain(password: string): boolean {
    return password === this.main();
  }
  open(password: string): boolean {
    if (!this.isMain(password)) return false;
    this.enter();
    return true;
  }
  openWithPin(pin: string): boolean {
    if (!this.pinWorks() || pin !== this.pin()) {
      this.tries.update((many) => many + 1);
      return false;
    }
    this.enter();
    return true;
  }
  private enter(): void {
    this.touched.set(Date.now());
    this.tries.set(0);
    this.door.set('open');
  }
  /** Whether this is the code of the moment, or of the one before: clocks are never quite the same. */
  async isCode(code: string, secret = this.steps()): Promise<boolean> {
    const key = readKey(secret ?? '');
    if (!key) return false;
    const now = Date.now();
    return (await Promise.all([0, -1].map((back) => codeAt(key, now + back * key.period * 1000)))).includes(code.replace(/\s/g, ''));
  }

  setMain(password: string, hint: string): void {
    this.main.set(password);
    this.hint.set(hint);
  }

  /** Runs it at once, or after the main password when this one asks for that. */
  ask(item: { readonly id: string; readonly name: string; readonly again: boolean }, run: () => void): void {
    if (!item.again || this.trusted() === item.id) return run();
    this.asking.set({ name: item.name, run: () => { this.trusted.set(item.id); run(); } });
  }
  /** Asks always: for an export, or a new main password. */
  askFor(name: string, run: () => void): void {
    this.asking.set({ name, run });
  }
  answer(password: string): boolean {
    if (!this.isMain(password)) return false;
    const run = this.asking()?.run;
    this.asking.set(null);
    run?.();
    return true;
  }
}
