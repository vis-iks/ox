import { Injectable, computed, inject } from '@angular/core';
import { KNOWN } from './data-sites';
import { domainOf } from './matching';
import type { Item, Trouble } from './model';
import { TROUBLE_IDS } from './names';
import { Safe } from './safe';
import { isPlain, troublesOf } from './troubles';
import { byName, shortDay } from './words';

/** What is wrong with your logins, and how much of it. */
@Injectable()
export class Checks {
  private readonly safe = inject(Safe);
  private readonly found = computed(() => troublesOf(this.safe.live(), KNOWN));
  readonly logins = computed(() => this.safe.live().filter(({ kind }) => kind === 'login'));
  /** Those with nothing wrong. One step instead of two is a chance, not a fault. */
  readonly fine = computed(() => this.logins().filter(({ id }) => !this.of(id).some((own) => own !== 'steps')));
  /** Out of a hundred. */
  readonly score = computed(() => (this.logins().length ? Math.round((this.fine().length / this.logins().length) * 100) : 100));
  readonly lists = computed(() => new Map(TROUBLE_IDS.map((trouble) => [trouble, this.logins().filter(({ id }) => this.of(id).includes(trouble)).sort(byName)] as const)));
  readonly urgent = computed(() => this.lists().get('leaked')!.length);

  of(id: string): readonly Trouble[] {
    return this.found().get(id) ?? [];
  }
  list(trouble: Trouble): readonly Item[] {
    return this.lists().get(trouble) ?? [];
  }
  /** Left out by you, for this check. */
  skipped(trouble: Trouble): readonly Item[] {
    return this.logins().filter(({ skip }) => skip.includes(trouble)).sort(byName);
  }
  /** The others with the same password. */
  twins(item: Item): readonly Item[] {
    return this.logins().filter(({ id, facts }) => id !== item.id && !!facts.password && facts.password === item.facts.password);
  }
  /** Why it is in the list, in a few words. */
  why(item: Item, trouble: Trouble): string {
    switch (trouble) {
      case 'leaked': {
        const site = item.sites.map(({ address }) => KNOWN.sites[domainOf(address)]).find((day) => day > item.since);
        return site ? `The site lost its passwords on ${shortDay(site)}, after you chose this one` : 'This password is in a list of leaked ones';
      }
      case 'twice': return `The same as ${this.twins(item).map(({ name }) => name).join(', ')}`;
      case 'weak': return 'Easy to guess';
      case 'old': return `Since ${shortDay(item.since)}`;
      case 'plain': return item.sites.find(({ address }) => isPlain(address))?.address ?? '';
      case 'steps': return 'Can ask for a code as well';
    }
  }
  /** Changes every http address of it into https. */
  secure(item: Item): void {
    this.safe.change(item.id, { sites: item.sites.map((site) => (isPlain(site.address) ? { ...site, address: site.address.replace(/^http:/i, 'https:') } : site)) }, (called) => `${called} now opens with https`);
  }
}
