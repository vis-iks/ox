import { Injectable, computed, inject, signal } from '@angular/core';
import { JOBS, VIEWERS } from './data';
import { CANDIDATES, MEETINGS, SCORES, TRACES } from './data-work';
import type { Candidate, Job, Meeting, Score, StepId, Trace } from './model';
import { STEPS } from './names';
import { type Adding, Office, keep } from './office';
import { Staff } from './staff';
import { dayWord, listed, sum } from './words';

/** The jobs that are open, who wants them, and what everybody thinks of them. */
@Injectable()
export class Hiring {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  readonly jobs = signal<readonly Job[]>(JOBS);
  readonly candidates = signal<readonly Candidate[]>(CANDIDATES);
  readonly scores = signal<readonly Score[]>(SCORES);
  readonly meetings = signal<readonly Meeting[]>(MEETINGS);
  readonly traces = signal<readonly Trace[]>(TRACES);
  /** The job whose candidates are on the board. */
  readonly shown = signal(JOBS[0].id);
  /** Those a viewer has to do with: all of them for the office, for others what they lead or were asked to talk about. */
  readonly mine = computed(() => {
    const viewer = this.office.viewer();
    const asked = new Set(this.meetings().filter((own) => own.with.includes(viewer)).map(({ candidate }) => this.candidate(candidate)?.job));
    return this.jobs().filter(({ id, lead }) => this.office.access() === 'hr' || lead === viewer || asked.has(id));
  });
  readonly current = computed(() => this.mine().find(({ id }) => id === this.shown()) ?? this.mine().at(0));
  /** The form for a new candidate is open. */
  readonly adding = signal(false);
  /** The candidate to plan a talk with. */
  readonly planning = signal<string | null>(null);
  /** The candidate to say no to. */
  readonly refusing = signal<string | null>(null);
  private readonly made = signal(0);

  job(id: string): Job {
    return this.jobs().find((own) => own.id === id) ?? this.jobs()[0];
  }
  candidate(id: string | null | undefined): Candidate | undefined {
    return this.candidates().find((own) => own.id === id);
  }
  of(job: string): readonly Candidate[] {
    return this.candidates().filter((own) => own.job === job);
  }
  scoresOf(candidate: string): readonly Score[] {
    return this.scores().filter((own) => own.candidate === candidate).sort((a, b) => a.at.localeCompare(b.at));
  }
  /** You see what others think once you have said what you think, so nobody copies. */
  maySee(candidate: string): boolean {
    const viewer = this.office.viewer();
    const asked = this.meetings().some((own) => own.candidate === candidate && own.with.includes(viewer));
    return !asked || this.scoresOf(candidate).some(({ by }) => by === viewer);
  }
  mark(scores: readonly Score[]): number | null {
    const all = scores.flatMap(({ marks }) => Object.values(marks));
    return all.length ? Math.round((sum(all) / all.length) * 10) / 10 : null;
  }
  meetingsOf(candidate: string): readonly Meeting[] {
    return this.meetings().filter((own) => own.candidate === candidate).sort((a, b) => a.at.localeCompare(b.at));
  }
  tracesOf({ id, made, source }: Candidate): readonly Trace[] {
    return [...this.traces().filter((own) => own.candidate === id), { id: `${id}-made`, candidate: id, by: '', at: made, icon: 'pi pi-inbox', text: `wrote to us, found us by: ${source.toLowerCase()}` }].sort((a, b) => b.at.localeCompare(a.at));
  }
  trace(candidate: string, icon: string, text: string, html?: string): void {
    this.traces.update((all) => [{ id: `x-${this.next()}`, candidate, by: this.office.viewer(), at: new Date().toISOString(), icon: `pi pi-${icon}`, text, html }, ...all]);
  }

  private patch(id: string, patch: Partial<Candidate>): void {
    this.candidates.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  /** To another step. Yes and no ask something first; a move inside a column only changes the order. */
  move(id: string, step: StepId, before: string | null = null): void {
    const own = this.candidate(id)!;
    if (own.step !== step && step === 'no') return this.refusing.set(id);
    if (own.step !== step && step === 'hired') return this.hire(id);
    const undo = keep(this.candidates, this.traces);
    const moved: Candidate = own.step === step ? own : { ...own, step, since: new Date().toISOString(), why: undefined };
    this.candidates.update((all) => {
      const rest = all.filter((other) => other.id !== id);
      const at = before ? rest.findIndex((other) => other.id === before) : rest.length;
      return [...rest.slice(0, at), moved, ...rest.slice(at)];
    });
    if (own.step === step) return;
    const { name } = STEPS.find((other) => other.id === step)!;
    this.trace(id, 'arrow-right', `moved them to ${name}`);
    this.office.undoable(`${own.name}: ${name}`, undo);
  }
  refuse(id: string, why: string, html: string): void {
    const undo = keep(this.candidates, this.traces);
    this.patch(id, { step: 'no', since: new Date().toISOString(), why });
    this.trace(id, 'times-circle', `said no: ${why.toLowerCase()}`);
    if (html) this.trace(id, 'envelope', 'wrote to them', html);
    this.refusing.set(null);
    this.office.undoable(`${this.candidate(id)!.name}: not this time${html ? ', and they have a mail' : ''}`, undo);
  }
  /** A note, a mail to them, or what was said on the phone. */
  write(id: string, kind: 'note' | 'mail' | 'call', html: string): void {
    const undo = keep(this.traces);
    const [icon, text] = { note: ['comment', 'wrote a note'], mail: ['envelope', 'wrote to them'], call: ['phone', 'called them'] }[kind];
    this.trace(id, icon, text, html);
    if (kind === 'mail') this.office.undoable('Mail sent', undo);
  }
  /** Opens the form for a new colleague with what we know. Only the office makes contracts; a lead asks for it. */
  hire(id: string): void {
    const own = this.candidate(id)!;
    if (this.office.access() !== 'hr') {
      for (const { id: office } of VIEWERS.filter(({ access }) => access === 'hr')) this.office.tell(office, 'user-plus', `Hire ${own.name}`, `${this.staff.me().name} asks for a contract`, { page: 'hiring', candidate: id });
      this.trace(id, 'send', 'asked the office to hire them');
      return this.office.say('The office knows, and makes the contract');
    }
    const { title, team, lead, hours, place } = this.job(own.job);
    this.office.adding.set({ candidate: id, name: own.name, privateEmail: own.email, phone: own.phone, role: title, team, lead, hours, place } satisfies Adding);
  }
  hired(id: string): void {
    this.patch(id, { step: 'hired', since: new Date().toISOString() });
    this.trace(id, 'check-circle', 'hired them');
  }
  add(job: string, candidate: Pick<Candidate, 'name' | 'email' | 'phone' | 'source' | 'letter'>): string {
    const id = `a-${this.next()}`;
    const now = new Date().toISOString();
    this.candidates.update((all) => [{ ...candidate, id, job, step: 'new', since: now, made: now, past: [] }, ...all]);
    return id;
  }

  score(candidate: string, score: Pick<Score, 'marks' | 'verdict' | 'text'>): void {
    const undo = keep(this.scores);
    const by = this.office.viewer();
    this.scores.update((all) => [...all.filter((own) => own.candidate !== candidate || own.by !== by), { ...score, id: `c-${this.next()}`, candidate, by, at: new Date().toISOString() }]);
    this.office.undoable('Your marks are in', undo);
  }
  /** Those who talked with somebody and gave no marks yet. */
  waiting(candidate: string): readonly string[] {
    const talked = new Set(this.meetingsOf(candidate).filter(({ at }) => at <= new Date().toISOString().slice(0, 16)).flatMap((own) => own.with));
    return [...talked].filter((id) => !this.scoresOf(candidate).some(({ by }) => by === id));
  }
  meet(meeting: Omit<Meeting, 'id'>): void {
    const undo = keep(this.meetings, this.traces);
    this.meetings.update((all) => [...all, { ...meeting, id: `m-${this.next()}` }]);
    const { name } = this.candidate(meeting.candidate)!;
    this.trace(meeting.candidate, 'calendar-plus', `planned a talk with ${listed(meeting.with.map((id) => this.staff.person(id).name))}`);
    for (const own of meeting.with) this.office.tell(own, 'calendar', `A talk with ${name}`, `${dayWord(meeting.at)}, ${meeting.where}`, { page: 'hiring', candidate: meeting.candidate });
    this.office.undoable(`Talk with ${name}: ${dayWord(meeting.at)}`, undo);
  }
  cancel(id: string): void {
    const undo = keep(this.meetings);
    this.meetings.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable('The talk is off', undo);
  }

  save(job: Omit<Job, 'id' | 'made'> & { readonly id?: string }): void {
    if (job.id) this.jobs.update((all) => all.map((own) => (own.id === job.id ? { ...own, ...job, id: own.id } : own)));
    else {
      const id = `j-${this.next()}`;
      this.jobs.update((all) => [...all, { ...job, id, made: new Date().toISOString().slice(0, 10) }]);
      this.shown.set(id);
      this.office.say(`${job.title} is open`);
    }
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
