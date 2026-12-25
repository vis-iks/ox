import { Injectable, computed, inject, signal } from '@angular/core';
import { Channels } from './channels';
import { Chat } from './chat';
import { POLLS, PREDICTIONS, REWARDS } from './data';
import { ME, type Poll, type Prediction, shares, winnings } from './model';
import { Playback } from './playback';
import { Timers } from './timers';
import { View } from './view';

/** What you earn by watching, what you spend it on, and the polls and predictions of the open channel. */
@Injectable()
export class Points {
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly playback = inject(Playback);
  private readonly view = inject(View);
  private readonly all = signal<Readonly<Record<string, number>>>({ clay: 3420, chess: 1260, letters: 480 });
  readonly mine = computed(() => this.all()[this.chat.channelId() ?? ''] ?? 250);
  /** A bonus lies ready. */
  readonly bonus = signal(true);
  private readonly polls = signal<Readonly<Record<string, Poll>>>({});
  private readonly predictions = signal<Readonly<Record<string, Prediction>>>({});
  readonly poll = computed(() => this.polls()[this.chat.channelId() ?? ''] ?? null);
  readonly prediction = computed(() => this.predictions()[this.chat.channelId() ?? ''] ?? null);
  private readonly started = new Set<string>();
  private readonly ticks = signal(0);

  constructor() {
    inject(Timers).every(1000, () => this.tick());
  }

  /** What runs in a channel when you come in. */
  enter(id: string): void {
    if (this.started.has(id)) return;
    this.started.add(id);
    const poll = POLLS[id];
    if (poll) this.ask(id, poll.question, poll.options, 150, 60);
    const prediction = PREDICTIONS[id];
    if (prediction) this.predictions.update((all) => ({ ...all, [id]: { question: prediction.question, outcomes: prediction.outcomes.map((label, i) => ({ label, points: 41_200 - i * 17_800, people: 212 - i * 71 })), mine: null, seconds: 120, left: 105, winner: null } }));
  }

  ask(id: string, question: string, options: readonly string[], seconds: number, votes = 0): void {
    this.polls.update((all) => ({ ...all, [id]: { question, options: options.map((label, i) => ({ label, votes: votes * (i === 1 ? 3 : 2) - i * Math.min(votes, 7) })), choice: null, seconds, left: seconds } }));
  }

  vote(choice: number): void {
    this.changePoll((poll) => (poll.left && poll.choice === null ? { ...poll, choice, options: poll.options.map((option, i) => (i === choice ? { ...option, votes: option.votes + 1 } : option)) } : poll));
  }

  endPoll(): void {
    this.changePoll((poll) => ({ ...poll, left: 0 }));
  }

  dropPoll(): void {
    this.polls.update(({ [this.chat.channelId() ?? '']: _, ...rest }) => rest);
  }

  predict(id: string, question: string, outcomes: readonly string[], seconds: number): void {
    this.predictions.update((all) => ({ ...all, [id]: { question, outcomes: outcomes.map((label) => ({ label, points: 0, people: 0 })), mine: null, seconds, left: seconds, winner: null } }));
  }

  /** Puts points on one outcome; more on the same one adds up. */
  bet(outcome: number, points: number): void {
    const stake = Math.min(points, this.mine());
    const now = this.prediction();
    if (!now?.left || stake <= 0 || (now.mine && now.mine.outcome !== outcome)) return;
    this.earn(-stake);
    this.changePrediction((own) => ({ ...own, mine: { outcome, points: (own.mine?.points ?? 0) + stake }, outcomes: own.outcomes.map((it, i) => (i === outcome ? { ...it, points: it.points + stake, people: it.people + (own.mine ? 0 : 1) } : it)) }));
  }

  /** The answer is known: whoever was right shares everything. */
  settle(winner: number): void {
    this.changePrediction((own) => ({ ...own, left: 0, winner }));
    const now = this.prediction();
    if (!now?.mine) return;
    const won = winnings(now);
    this.earn(won);
    this.view.say(won ? `You were right: ${won.toLocaleString('en')} points for you` : 'Not this time. Your points went to the others');
  }

  dropPrediction(): void {
    const now = this.prediction();
    if (now?.mine && now.winner === null) this.earn(now.mine.points);
    this.predictions.update(({ [this.chat.channelId() ?? '']: _, ...rest }) => rest);
  }

  claim(): void {
    this.bonus.set(false);
    this.earn(50);
  }

  /** Buys a reward. What you wrote with it goes to the chat. */
  redeem(id: string, words = ''): boolean {
    const reward = REWARDS.find((own) => own.id === id);
    if (!reward || reward.cost > this.mine()) return false;
    this.earn(-reward.cost);
    this.chat.say(words || ' ', { kind: 'reward', headline: reward.name, text: words });
    return true;
  }

  private earn(points: number): void {
    const id = this.chat.channelId();
    if (id) this.all.update((all) => ({ ...all, [id]: this.mine() + points }));
  }

  private changePoll(change: (poll: Poll) => Poll): void {
    const id = this.chat.channelId() ?? '';
    this.polls.update((all) => (all[id] ? { ...all, [id]: change(all[id]) } : all));
  }

  private changePrediction(change: (prediction: Prediction) => Prediction): void {
    const id = this.chat.channelId() ?? '';
    this.predictions.update((all) => (all[id] ? { ...all, [id]: change(all[id]) } : all));
  }

  private tick(): void {
    const id = this.chat.channelId();
    if (!id) return;
    this.ticks.update((own) => own + 1);
    if (this.ticks() % 20 === 0 && this.playback.playing() && id !== ME) this.earn(10);
    if (this.ticks() % 90 === 0) this.bonus.set(true);
    const live = this.channels.of(id).viewers;
    const poll = this.poll();
    if (poll?.left) {
      this.changePoll((own) => ({ ...own, left: own.left - 1, options: own.options.map((option, i) => ({ ...option, votes: option.votes + (live && Math.random() > 0.5 ? (this.ticks() + i) % 3 : 0) })) }));
      if (poll.left === 1) this.told(id, poll);
    }
    const prediction = this.prediction();
    if (prediction?.left) this.changePrediction((own) => ({ ...own, left: own.left - 1, outcomes: own.outcomes.map((it, i) => (live && (this.ticks() + i) % 3 === 0 ? { ...it, points: it.points + 120 + i * 60, people: it.people + 1 } : it)) }));
    // Where you are not the moderator, somebody else gives the answer after a while.
    else if (prediction && prediction.winner === null && !this.channels.moderates(id) && this.ticks() % 25 === 0) this.settle(this.ticks() % 2);
  }

  /** The chat hears how a poll ended. */
  private told(id: string, { question }: Poll): void {
    const options = this.poll()?.options ?? [];
    const parts = shares(options.map((option) => option.votes));
    const best = parts.indexOf(Math.max(...parts));
    if (options[best]) this.chat.tell(id, `“${options[best].label}” won the poll “${question}” with ${parts[best]}%`);
  }
}
