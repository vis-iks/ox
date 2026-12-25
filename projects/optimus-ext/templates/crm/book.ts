import { Injectable, computed, inject, signal } from '@angular/core';
import { COMPANIES, CONTACTS, DEALS, total } from './data-book';
import { Desk } from './desk';
import { Log } from './log';
import { type Company, type Contact, type Deal, type Line, ME, type RecordKind, type Ref } from './model';
import { RECORDS, STANDINGS } from './names';
import { count, daysBetween, firstName, money, shortDay, sum, today } from './words';

type Patch = Partial<Deal> & Partial<Contact> & Partial<Company>;
interface State {
  readonly deals: readonly Deal[];
  readonly people: readonly Contact[];
  readonly companies: readonly Company[];
  readonly log: Log['all'] extends () => infer All ? All : never;
}
export const idOf = (ref: Ref): string => ref.slice(ref.indexOf('/') + 1);
export const kindOf = (ref: Ref): RecordKind => ref.slice(0, ref.indexOf('/')) as RecordKind;

/** The people, their companies and the deals, and all that can happen to them. Each change is a line in the history, and can be undone. */
@Injectable()
export class Book {
  private readonly desk = inject(Desk);
  private readonly log = inject(Log);
  readonly deals = signal<readonly Deal[]>(DEALS);
  readonly people = signal<readonly Contact[]>(CONTACTS);
  readonly companies = signal<readonly Company[]>(COMPANIES);
  readonly openDeals = computed(() => this.deals().filter((deal) => !this.desk.stage(deal.stage).end));
  private readonly made = signal(0);

  deal(id: string | null | undefined): Deal | undefined {
    return this.deals().find((own) => own.id === id);
  }
  person(id: string | null | undefined): Contact | undefined {
    return this.people().find((own) => own.id === id);
  }
  company(id: string | null | undefined): Company | undefined {
    return this.companies().find((own) => own.id === id);
  }
  nameOf(ref: Ref): string {
    const [kind, id] = [kindOf(ref), idOf(ref)];
    return (kind === 'deal' ? this.deal(id)?.title : kind === 'person' ? this.person(id)?.name : this.company(id)?.name) ?? 'Deleted';
  }
  has(ref: Ref): boolean {
    return this.nameOf(ref) !== 'Deleted';
  }
  dealsOf(ref: Ref): readonly Deal[] {
    return this.deals().filter(({ company, people }) => (kindOf(ref) === 'company' ? company === idOf(ref) : people.includes(idOf(ref))));
  }
  peopleOf(company: string): readonly Contact[] {
    return this.people().filter((own) => own.company === company);
  }
  /** What it is worth when you count the chance that it fails. */
  weighted(deals: readonly Deal[]): number {
    return Math.round(sum(deals.map(({ value, stage }) => (value * this.desk.stage(stage).chance) / 100)));
  }
  /** How many days it is longer in its stage than usual, or 0. */
  slow(deal: Deal): number {
    const { days } = this.desk.stage(deal.stage);
    return days === null ? 0 : Math.max(0, daysBetween(deal.since, today()) - days);
  }
  /** Where something about this record is shown as well: a deal's company and people, somebody's company. */
  around(ref: Ref): readonly Ref[] {
    const [kind, id] = [kindOf(ref), idOf(ref)];
    if (kind === 'deal') {
      const deal = this.deal(id);
      return [ref, ...(deal?.company ? [`company/${deal.company}` as const] : []), ...(deal?.people ?? []).map((own) => `person/${own}` as const)];
    }
    const company = kind === 'person' ? this.person(id)?.company : null;
    return company ? [ref, `company/${company}`] : [ref];
  }

  /** The way back to how everything is now. */
  private back(): () => void {
    const state: State = { deals: this.deals(), people: this.people(), companies: this.companies(), log: this.log.all() };
    return () => {
      this.deals.set(state.deals);
      this.people.set(state.people);
      this.companies.set(state.companies);
      this.log.all.set(state.log);
    };
  }
  private get(ref: Ref): (Deal & Contact & Company) | undefined {
    const [kind, id] = [kindOf(ref), idOf(ref)];
    return (kind === 'deal' ? this.deal(id) : kind === 'person' ? this.person(id) : this.company(id)) as (Deal & Contact & Company) | undefined;
  }
  private patch(refs: readonly Ref[], patch: Patch): void {
    const change = <T extends { readonly id: string }>(kind: RecordKind) => (all: readonly T[]): readonly T[] => all.map((own) => (refs.includes(`${kind}/${own.id}`) ? { ...own, ...patch } : own));
    this.deals.update(change('deal'));
    this.people.update(change('person'));
    this.companies.update(change('company'));
  }

  /** Changes records of one kind, writes in each what changed, and gives the way back. */
  change(refs: readonly Ref[], patch: Patch): () => void {
    const undo = this.back();
    // One moment for everything that changes at once, so the lines keep their order in the history.
    const at = new Date().toISOString();
    for (const ref of refs) {
      const before = this.get(ref);
      if (!before) continue;
      const own: Patch = patch.stage && patch.stage !== before.stage ? { ...this.stageOf(before, patch.stage), ...patch } : patch;
      this.patch([ref], own);
      for (const [icon, text] of this.describe(before, own)) this.log.event([ref], icon, text, at);
    }
    return undo;
  }
  /** The same, with a line at the bottom to undo it. */
  set(refs: readonly Ref[], patch: Patch, text: string): void {
    this.desk.undoable(text, this.change(refs, patch));
  }
  private stageOf(deal: Deal, stage: string): Partial<Deal> {
    const { end } = this.desk.stage(stage);
    const now = new Date().toISOString();
    return { since: now, reached: end ? deal.reached : stage, closed: end ? now : null, reason: null };
  }
  private describe(before: Patch, patch: Patch): readonly (readonly [string, string])[] {
    const lines: (readonly [string, string])[] = [];
    const now = { ...before, ...patch };
    const changed = (key: keyof Patch): boolean => key in patch && patch[key] !== before[key];
    if (changed('title') || changed('name')) lines.push(['pencil', `changed the name, it was “${before.title ?? before.name}”`]);
    if (changed('stage')) {
      const { name, end } = this.desk.stage(now.stage!);
      lines.push(end === 'won' ? ['trophy', `won this deal, ${money(now.value!)}`] : end === 'lost' ? ['times-circle', `lost this deal${now.reason ? `: ${now.reason.toLowerCase()}` : ''}`] : ['arrow-right', `moved this from ${this.desk.stage(before.stage!).name} to ${name}`]);
    }
    if (changed('owner')) lines.push(['user', now.owner === ME ? 'took this' : now.owner ? `gave this to ${this.desk.seller(now.owner).name}` : 'took the owner off']);
    if (changed('value')) lines.push(['euro', `changed the value from ${money(before.value!)} to ${money(now.value!)}`]);
    if (changed('closes')) lines.push(['calendar', now.closes ? `expects this on ${shortDay(now.closes)}` : 'took the date off']);
    if (changed('company')) lines.push(['building', now.company ? `put this at ${this.company(now.company)?.name}` : 'took the company off']);
    if (changed('standing')) lines.push(['tag', `made this a ${STANDINGS[now.standing!].name.toLowerCase()}`]);
    for (const key of ['role', 'email', 'phone', 'domain', 'industry', 'city', 'source'] as const) if (changed(key)) lines.push(['pencil', `changed ${key === 'role' ? 'what they do' : `the ${key}`} from “${before[key] || 'nothing'}” to “${now[key] || 'nothing'}”`]);
    return lines;
  }

  /** What they buy, and with it the value of the deal. */
  setLines(id: string, lines: readonly Line[]): void {
    this.change([`deal/${id}`], lines.length ? { lines, value: total(lines) } : { lines });
  }
  /** Whoever buys is a customer from now on. */
  win(id: string, value: number, day: string): void {
    const undo = this.change([`deal/${id}`], { stage: 'won', value, closes: day, closed: new Date(`${day}T12:00`).toISOString() });
    for (const ref of this.around(`deal/${id}`)) if (kindOf(ref) === 'person') this.change([ref], { standing: 'customer' });
    this.desk.undoable(`${this.deal(id)!.title} is won: ${money(value)}`, undo);
  }
  lose(id: string, reason: string, html: string): void {
    const undo = this.change([`deal/${id}`], { stage: 'lost', reason });
    if (html) this.log.add({ kind: 'note', about: this.around(`deal/${id}`), title: '', html });
    this.desk.undoable(`${this.deal(id)!.title} is lost`, undo);
  }

  /** Puts a deal in a stage and before another card, or after it. The order is the one on the board. */
  move(id: string, patch: Partial<Deal>, beside: string | null, after = false): () => void {
    const undo = this.change([`deal/${id}`], patch);
    this.deals.update((all) => {
      const own = all.find((deal) => deal.id === id)!;
      const rest = all.filter((deal) => deal.id !== id);
      const found = beside === null ? -1 : rest.findIndex((deal) => deal.id === beside);
      const at = found < 0 ? rest.length : found + Number(after);
      return [...rest.slice(0, at), own, ...rest.slice(at)];
    });
    return undo;
  }

  addCompany(patch: Partial<Company> & Pick<Company, 'name'>): string {
    const id = `c-own${this.next()}`;
    this.companies.update((all) => [...all, { domain: '', industry: '', size: null, city: '', owner: ME, made: new Date().toISOString(), ...patch, id }]);
    this.log.event([`company/${id}`], 'plus', 'added this company');
    return id;
  }
  addPerson(patch: Partial<Contact> & Pick<Contact, 'name'>): string {
    const id = `p-own${this.next()}`;
    this.people.update((all) => [...all, { role: '', email: '', phone: '', company: null, standing: 'lead', owner: ME, made: new Date().toISOString(), ...patch, id }]);
    this.log.event([`person/${id}`], 'plus', `added ${firstName(patch.name)}`);
    return id;
  }
  addDeal(patch: Partial<Deal> & Pick<Deal, 'title'>): string {
    const id = `d-own${this.next()}`;
    const now = new Date().toISOString();
    const stage = patch.stage ?? this.desk.openStages()[0].id;
    this.deals.update((all) => [{ company: null, people: [], value: 0, lines: [], owner: ME, source: 'Website', closes: null, closed: null, reason: null, since: now, made: now, ...patch, id, stage, reached: stage }, ...all]);
    this.log.event(this.around(`deal/${id}`), 'plus', `made the deal “${patch.title}”`);
    return id;
  }

  remove(refs: readonly Ref[]): void {
    const undo = this.back();
    const names = refs.length === 1 ? this.nameOf(refs[0]) : count(refs.length, RECORDS[kindOf(refs[0])].name.toLowerCase(), RECORDS[kindOf(refs[0])].page);
    const gone = (kind: RecordKind) => ({ id }: { readonly id: string }) => !refs.includes(`${kind}/${id}`);
    this.deals.update((all) => all.filter(gone('deal')).map((deal) => ({ ...deal, company: deal.company && refs.includes(`company/${deal.company}`) ? null : deal.company, people: deal.people.filter((id) => !refs.includes(`person/${id}`)) })));
    this.people.update((all) => all.filter(gone('person')).map((person) => (person.company && refs.includes(`company/${person.company}`) ? { ...person, company: null } : person)));
    this.companies.update((all) => all.filter(gone('company')));
    // What was only about them goes along, so nothing is left to do for somebody who is not there.
    this.log.all.update((all) => all.filter(({ about }) => !refs.includes(about[0])));
    const open = this.desk.place().record;
    if (open && refs.includes(open)) this.desk.close();
    this.desk.undoable(`${names} ${refs.length === 1 ? 'is' : 'are'} deleted`, undo);
  }

  /** Somebody who is in the book twice: keeps the first with these fields, and gives it the deals and the history of the other. */
  merge(keep: string, other: string, fields: Partial<Contact>): void {
    const undo = this.back();
    const { name } = this.person(other)!;
    this.patch([`person/${keep}`], fields);
    this.deals.update((all) => all.map((deal) => (deal.people.includes(other) ? { ...deal, people: [...new Set(deal.people.map((id) => (id === other ? keep : id)))] } : deal)));
    this.log.move(`person/${other}`, `person/${keep}`);
    this.people.update((all) => all.filter(({ id }) => id !== other));
    this.log.event([`person/${keep}`], 'users', `put “${name}” together with this one`);
    this.desk.undoable('They are one person now', undo);
  }
  /** Others that look like this person: the same address, number, or last name at the same company. */
  twins({ id, name, email, phone, company }: Pick<Contact, 'name' | 'email' | 'phone' | 'company'> & { readonly id?: string }): readonly Contact[] {
    const last = (own: string) => own.trim().toLowerCase().split(' ').at(-1);
    const digits = (own: string) => own.replace(/\D/g, '');
    return this.people().filter((own) => own.id !== id && ((!!email && own.email.toLowerCase() === email.trim().toLowerCase()) || (digits(phone).length > 5 && digits(own.phone) === digits(phone)) || (!!company && own.company === company && last(own.name) === last(name) && own.name[0]?.toLowerCase() === name[0]?.toLowerCase())));
  }

  /** People from a file: who has the same address is filled up, the others are new. */
  import(rows: readonly (Partial<Contact> & { readonly companyName?: string })[]): { readonly added: number; readonly filled: number } {
    const undo = this.back();
    let [added, filled] = [0, 0];
    for (const { companyName, ...row } of rows) {
      const name = companyName?.trim();
      const company = name ? (this.companies().find((own) => own.name.toLowerCase() === name.toLowerCase())?.id ?? this.addCompany({ name })) : null;
      const known = row.email && this.people().find((own) => own.email.toLowerCase() === row.email!.toLowerCase());
      if (known) {
        // Only what was empty: a file is seldom newer than the book.
        this.patch([`person/${known.id}`], { role: known.role || row.role || '', phone: known.phone || row.phone || '', company: known.company ?? company });
        filled++;
      } else {
        this.addPerson({ ...row, name: row.name || row.email || 'Without a name', company });
        added++;
      }
    }
    this.desk.undoable(`${count(added, 'person', 'people')} added, ${filled} filled up`, undo);
    return { added, filled };
  }

  /** Takes a step off the board; the deals in it go to the one beside it. */
  removeStage(id: string): void {
    const stages = this.desk.stages();
    const open = this.desk.openStages();
    const at = open.findIndex((stage) => stage.id === id);
    const next = open[at - 1] ?? open[at + 1];
    const undo = this.change(this.deals().filter((deal) => deal.stage === id).map((deal) => `deal/${deal.id}` as const), { stage: next.id });
    this.deals.update((all) => all.map((deal) => (deal.reached === id ? { ...deal, reached: next.id } : deal)));
    this.desk.stages.set(stages.filter((stage) => stage.id !== id));
    this.desk.undoable(`${open[at].name} is gone, its deals are in ${next.name}`, () => {
      this.desk.stages.set(stages);
      undo();
    });
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
