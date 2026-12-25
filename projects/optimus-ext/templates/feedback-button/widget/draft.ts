import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { finished } from './capture';
import { ErrorLog } from './facts';
import type { Answer, Answers, Attached, Fact, FeedbackApi, Kind, KindId, Part, Picture } from './model';
import { KINDS, asked, kept, missing, titleOf } from './questions';

export type View = 'start' | 'form' | 'check' | 'done' | 'mine' | 'one';
interface Kept {
  readonly kind: KindId | null;
  readonly answers: Answers;
  readonly part: Part | null;
  readonly mail: string;
}

/** What somebody is telling: it stays when the widget closes, also when the page is loaded again, until it is sent. */
@Injectable()
export class Draft {
  private readonly log = inject(ErrorLog);
  readonly view = signal<View>('start');
  readonly kindId = signal<KindId | null>(null);
  readonly kind = computed<Kind | null>(() => (this.kindId() ? KINDS[this.kindId()!] : null));
  readonly answers = signal<Answers>({});
  readonly part = signal<Part | null>(null);
  readonly pictures = signal<readonly Picture[]>([]);
  readonly files = signal<readonly Attached[]>([]);
  readonly mail = signal('');
  /** The facts that do not go along. */
  readonly leftOut = signal<readonly string[]>([]);
  readonly facts = signal<readonly Fact[]>([]);

  /** Somebody is pointing at the page: the widget is out of the way. */
  readonly pointing = signal(false);
  /** The picture that is drawn on. */
  readonly drawing = signal<string | null>(null);
  /** The report of your own that you look at. */
  readonly looking = signal<string | null>(null);
  readonly sending = signal(false);
  /** Why it did not arrive. */
  readonly problem = signal<string | null>(null);
  readonly sent = signal<{ readonly id: string; readonly number: number } | null>(null);
  /** Somebody wanted to go on: now the form says what is missing. */
  readonly tried = signal(false);

  readonly questions = computed(() => (this.kind() ? asked(this.kind()!, this.answers()) : []));
  readonly missing = computed(() => (this.kind() ? missing(this.kind()!, this.answers()) : []));
  readonly title = computed(() => (this.kind() ? titleOf(this.kind()!, this.answers()) : ''));
  /** Whether there is something to lose. */
  readonly begun = computed(() => !!this.kind() && (Object.keys(kept(this.kind()!, this.answers())).length > 0 || !!this.part() || this.pictures().length + this.files().length > 0));

  private readonly place = signal<string | null>(null);

  constructor() {
    effect(() => {
      const own: Kept = { kind: this.kindId(), answers: this.answers(), part: this.part(), mail: this.mail() };
      this.store('', this.begun() ? own : null);
    });
    // Apart from the words: they are large, and change less often than every key.
    effect(() => this.store('-pictures', this.pictures().length ? this.pictures() : null));
  }
  /** Where the draft is kept in the browser; without a name it is not. */
  keepAt(place: string | null): void {
    this.place.set(place);
    const own = this.stored<Kept>('');
    if (!own?.kind || !KINDS[own.kind]) return;
    this.kindId.set(own.kind);
    this.answers.set(own.answers ?? {});
    this.part.set(own.part ?? null);
    this.mail.set(own.mail ?? '');
    this.pictures.set(this.stored<readonly Picture[]>('-pictures') ?? []);
    this.view.set('form');
  }
  private stored<T>(what: string): T | null {
    try {
      return this.place() ? (JSON.parse(localStorage.getItem(this.place() + what) ?? 'null') as T | null) : null;
    } catch {
      return null;
    }
  }
  private store(what: string, own: unknown): void {
    const place = untracked(this.place);
    if (!place) return;
    try {
      if (own) localStorage.setItem(place + what, JSON.stringify(own));
      else localStorage.removeItem(place + what);
    } catch { /* The browser keeps no more than some megabytes: this part is there until the page is closed. */ }
  }

  begin(kind: KindId, answers: Answers = {}): void {
    if (this.kindId() !== kind) this.tried.set(false);
    this.kindId.set(kind);
    this.answers.update((all) => ({ ...all, ...answers }));
    this.view.set('form');
  }
  put(id: string, answer: Answer): void {
    this.answers.update((all) => ({ ...all, [id]: answer }));
  }
  change(picture: Picture): void {
    this.pictures.update((all) => all.map((own) => (own.id === picture.id ? picture : own)));
  }
  clear(): void {
    this.kindId.set(null);
    this.answers.set({});
    this.part.set(null);
    this.pictures.set([]);
    this.files.set([]);
    this.leftOut.set([]);
    this.problem.set(null);
    this.tried.set(false);
  }
  /** Goes on to the last look, when nothing is missing. */
  check(facts: readonly Fact[]): boolean {
    this.tried.set(true);
    if (this.missing().length) return false;
    this.facts.set(facts);
    this.problem.set(null);
    this.view.set('check');
    return true;
  }
  /** Sends it. When that fails everything is still there. */
  async send(api: FeedbackApi): Promise<void> {
    const kind = this.kind();
    if (!kind || this.sending()) return;
    this.sending.set(true);
    this.problem.set(null);
    try {
      const pictures = await Promise.all(this.pictures().map(finished));
      const facts = this.facts().filter(({ id }) => !this.leftOut().includes(id));
      this.sent.set(await api.send({ kind: kind.id, title: this.title(), answers: kept(kind, this.answers()), part: asked(kind, this.answers()).some(({ type }) => type === 'part') ? this.part() : null, pictures, files: this.files(), facts, mail: this.mail().trim() }));
      this.clear();
      this.view.set('done');
    } catch (error) {
      this.problem.set(error instanceof Error && error.message ? error.message : 'It did not arrive.');
    } finally {
      this.sending.set(false);
    }
  }
  /** The errors so far, for the facts. */
  readonly errors = this.log.errors.asReadonly();
}
