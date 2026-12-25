import { domainOf } from './matching';
import type { Item, Trouble } from './model';
import { strengthOf } from './strength';
import { DAY } from './words';

/** What is known about the sites outside. Yours comes from a service such as Have I Been Pwned, and from a list of who offers two steps. */
export interface Known {
  /** Passwords that are in a list of leaked ones. */
  readonly passwords: readonly string[];
  /** Sites that lost their list, and when. */
  readonly sites: Readonly<Record<string, string>>;
  readonly steps: readonly string[];
}
const OLD = 3 * 365 * DAY;
/** At home or on this computer nobody else listens. */
const LOCAL = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
export const isPlain = (address: string): boolean => /^http:\/\//i.test(address) && !LOCAL.test(address.replace(/^http:\/\//i, ''));

/** What is wrong with every login, without what you said is all right. */
export function troublesOf(items: readonly Item[], known: Known, time = Date.now()): ReadonlyMap<string, readonly Trouble[]> {
  const logins = items.filter(({ kind, removed }) => kind === 'login' && !removed);
  const many = new Map<string, number>();
  for (const { facts } of logins) if (facts.password) many.set(facts.password, (many.get(facts.password) ?? 0) + 1);
  return new Map(logins.map((item) => {
    const { facts, sites, since, skip } = item;
    const password = facts.password ?? '';
    const domains = sites.map(({ address }) => domainOf(address));
    const found: Trouble[] = [];
    if (password) {
      if (known.passwords.includes(password) || domains.some((domain) => known.sites[domain] > since)) found.push('leaked');
      if (many.get(password)! > 1) found.push('twice');
      if (strengthOf(password).level < 2) found.push('weak');
      if (time - Date.parse(since) > OLD) found.push('old');
    }
    if (sites.some(({ address }) => isPlain(address))) found.push('plain');
    if (!facts.code && domains.some((domain) => known.steps.includes(domain))) found.push('steps');
    return [item.id, found.filter((own) => !skip.includes(own))] as const;
  }));
}
