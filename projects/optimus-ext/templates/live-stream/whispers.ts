import { Injectable, computed, inject, signal } from '@angular/core';
import { ME } from './model';
import { Prefs } from './prefs';
import { Timers } from './timers';
import { View } from './view';

export interface Whisper {
  readonly id: number;
  readonly from: string;
  readonly text: string;
  readonly at: number;
}
const ago = (minutes: number): number => Date.now() - minutes * 60_000;
const START: Readonly<Record<string, readonly Whisper[]>> = {
  lotte_b: [{ id: 1, from: 'lotte_b', text: 'Did you get one of the bowls last week?', at: ago(190) }, { id: 2, from: ME, text: 'I did! The blue one with the thumbprint.', at: ago(186) }, { id: 3, from: 'lotte_b', text: 'Lucky you. I keep trying.', at: ago(22) }],
  noor: [{ id: 4, from: 'noor', text: 'Can you watch the chat of Open Board on Sunday? I am away.', at: ago(1500) }, { id: 5, from: ME, text: 'Yes, from two until six.', at: ago(1490) }, { id: 6, from: 'noor', text: 'Perfect, thank you.', at: ago(1488) }],
};
const ANSWERS = ['Ha, true.', 'I was just thinking the same.', 'Tell me more after the stream?', 'See you in the chat!'];

/** Messages between you and one other person. */
@Injectable()
export class Whispers {
  private readonly timers = inject(Timers);
  private readonly view = inject(View);
  private readonly prefs = inject(Prefs);
  readonly all = signal(START);
  readonly drafts = signal<Readonly<Record<string, string>>>({});
  readonly unread = signal<ReadonlySet<string>>(new Set(['lotte_b']));
  /** Who writes to you now. */
  readonly typing = signal<string | null>(null);
  readonly names = computed(() => Object.keys(this.all()).sort((a, b) => (this.all()[b].at(-1)?.at ?? Infinity) - (this.all()[a].at(-1)?.at ?? Infinity)));
  /** People you follow, other than channels. */
  readonly friends = signal<ReadonlySet<string>>(new Set(['lotte_b', 'noor']));
  private readonly made = signal(10);

  open(name: string): void {
    if (name && !this.all()[name]) this.all.update((all) => ({ ...all, [name]: [] }));
    this.unread.update((all) => new Set([...all].filter((own) => own !== name)));
    this.view.person.set(null);
    this.view.whisper.set(name);
  }

  befriend(name: string): void {
    this.friends.update((all) => new Set(all.has(name) ? [...all].filter((own) => own !== name) : [...all, name]));
  }

  draft(name: string, text: string): void {
    this.drafts.update((all) => ({ ...all, [name]: text }));
  }

  send(name: string, text: string): void {
    if (!text.trim()) return;
    this.add(name, ME, text.trim());
    this.draft(name, '');
    this.timers.after(1400, () => this.typing.set(name));
    this.timers.after(3600, () => {
      this.typing.set(null);
      this.add(name, name, ANSWERS[this.made() % ANSWERS.length]);
      if (this.view.whisper() === name) return;
      this.unread.update((all) => new Set([...all, name]));
      if (this.prefs.whispers()) this.view.say(`${name} whispered to you`, { label: 'Read', run: () => this.open(name) });
    });
  }

  private add(name: string, from: string, text: string): void {
    this.all.update((all) => ({ ...all, [name]: [...(all[name] ?? []), { id: this.next(), from, text, at: Date.now() }] }));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
