import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { codeAt, readKey } from './codes';
import { WEB_PAGES, type WebPage } from './data-pages';
import { Frame } from './frame';
import { Lock } from './lock';
import { fits, looksLike, matches } from './matching';
import { type Item, OWN } from './model';
import { Safe } from './safe';

export interface Typed {
  readonly user: string;
  readonly password: string;
  readonly code: string;
}
const NOTHING: Typed = { user: '', password: '', code: '' };

/** The page the made-up browser is on, what is typed there, and what the vault has for it. An extension does this from a content script, and only in the frame you clicked in. */
@Injectable()
export class Visiting {
  private readonly frame = inject(Frame);
  private readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  readonly page = computed<WebPage>(() => WEB_PAGES.find(({ id }) => id === this.frame.place().part) ?? WEB_PAGES[0]);
  readonly typed = linkedSignal<string, Typed>({ source: () => this.page().id, computation: () => NOTHING });
  readonly step = linkedSignal<string, 'form' | 'code' | 'in'>({ source: () => this.page().id, computation: () => 'form' });
  readonly wrong = linkedSignal<string, string>({ source: () => this.page().id, computation: () => '' });
  /** Something to keep that is not in the vault yet. */
  readonly offer = linkedSignal<string, Typed | null>({ source: () => this.page().id, computation: () => null });

  /** The logins for this page, the last used first. */
  readonly fitting = computed(() => this.safe.live().filter((item) => fits(item, this.page().address)).sort((a, b) => (b.used ?? '').localeCompare(a.used ?? '')));
  readonly passkeys = computed(() => (this.page().passkey ? this.safe.live().filter(({ kind, sites }) => kind === 'passkey' && sites.some((site) => matches(site, this.page().address))) : []));
  /** The site this one pretends to be. */
  readonly fake = computed(() => (this.fitting().length ? undefined : looksLike(this.page().address, this.safe.live())));

  type(patch: Partial<Typed>): void {
    this.typed.update((own) => ({ ...own, ...patch }));
    this.wrong.set('');
  }
  /** Fills in what the page asks for now. */
  fill(item: Item): void {
    this.lock.ask(item, () => {
      const key = readKey(item.facts.code ?? '');
      if (this.step() === 'code') {
        if (key) void codeAt(key, Date.now()).then((code) => this.type({ code }));
      } else this.type({ user: item.facts.user ?? '', password: item.facts.password ?? '' });
      this.safe.use(item.id);
    });
  }
  usePasskey(item: Item): void {
    this.lock.ask(item, () => {
      this.safe.use(item.id);
      this.step.set('in');
    });
  }

  async submit(): Promise<void> {
    const { user, password, code } = this.typed();
    if (this.fake()) return this.wrong.set('fake');
    if (this.page().kind === 'new') {
      this.step.set('in');
      return this.offer.set({ user, password, code: '' });
    }
    const item = this.fitting().find(({ facts }) => facts.user === user && facts.password === password);
    if (!item) return this.wrong.set('This user name and password do not belong together');
    if (this.step() === 'form' && item.facts.code) return this.step.set('code');
    if (item.facts.code && !(await this.lock.isCode(code, item.facts.code))) return this.wrong.set('That is not the code of this moment');
    this.step.set('in');
  }
  /** Keeps the new account in your own vault. */
  keepIt(): void {
    const { user, password } = this.offer()!;
    const { name, address } = this.page();
    this.offer.set(null);
    this.safe.add({ kind: 'login', name, vault: OWN, folder: null, again: false, notes: '', facts: { user, password }, sites: [{ address: new URL(address).origin, match: 'domain' }], own: [], files: [] });
  }
  again(): void {
    this.typed.set(NOTHING);
    this.step.set('form');
    this.offer.set(null);
    this.wrong.set('');
  }
}
