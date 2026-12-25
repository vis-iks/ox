import type { Item, Site } from './model';

/** An address as the browser reads it; `null` when it is none. */
export function urlOf(address: string): URL | null {
  const text = address.trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) && !/^[\w.-]+:\d+/.test(text) ? text : `https://${text}`);
    // Some browsers make a host of words with spaces.
    return url.hostname && !url.hostname.includes('%') ? url : null;
  } catch {
    return null;
  }
}
/** Two names of a country's own (`shop.co.uk`). A real app takes them from the public suffix list. */
const DOUBLE = /\.(co|com|org|net|gov|ac)\.[a-z]{2}$/;
/** The part of an address that somebody buys: `mail.shop.example` is `shop.example`. */
export function domainOf(address: string): string {
  const host = urlOf(address)?.hostname ?? '';
  if (/^[\d.]+$|^\[/.test(host)) return host;
  return host.split('.').slice(DOUBLE.test(host) ? -3 : -2).join('.');
}
/** The address without what is always there. */
export const shortAddress = (address: string): string => address.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** Whether a login may be offered on a page. */
export function matches({ address, match }: Site, page: string): boolean {
  const [own, here] = [urlOf(address), urlOf(page)];
  if (match === 'never' || !here) return false;
  if (match === 'pattern') {
    try {
      return new RegExp(address, 'i').test(page);
    } catch {
      return false;
    }
  }
  if (!own) return false;
  if (match === 'exact') return own.href === here.href;
  if (match === 'start') return here.href.startsWith(own.href);
  return match === 'host' ? own.host === here.host : domainOf(address) === domainOf(page);
}
export const fits = (item: Item, page: string): boolean => item.kind === 'login' && !item.removed && item.sites.some((site) => matches(site, page));

/** The site of yours that this address pretends to be: its name is in it, but it is somewhere else. */
export function looksLike(page: string, items: readonly Item[]): Item | undefined {
  const domain = domainOf(page);
  return items.find((item) => !item.removed && item.sites.some(({ address }) => {
    const own = domainOf(address);
    const name = own.split('.')[0];
    return own !== domain && name.length > 4 && domain.replace(/0/g, 'o').replace(/1/g, 'l').includes(name);
  }));
}
