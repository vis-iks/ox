import { BAKERY, RYE_DRAFT, RYE_FIRST, RYE_SECOND } from './data-bakery';
import { REST } from './data-rest';
import { SHOPS } from './data-shops';
import { fresh } from './html';
import type { Doc, Version } from './model';
import { dayFromNow, daysAgo } from './words';

/** A page as the example writes it: in days ago, and only what is not the usual. */
export interface PageSeed {
  readonly id: string;
  readonly space: string;
  readonly under?: string;
  readonly icon: string;
  readonly title: string;
  readonly cover?: string;
  readonly owner: string;
  readonly made: number;
  readonly changed: number;
  readonly by?: string;
  readonly state?: Doc['state'];
  readonly away?: number;
  readonly status: Doc['status'];
  readonly labels?: readonly string[];
  /** `until` is in days from now. */
  readonly checked?: { readonly by: string; readonly at: number; readonly until: number };
  readonly only?: Doc['only'];
  readonly likes?: readonly string[];
  readonly full?: boolean;
  readonly html: string;
}
const SEEDS = [...BAKERY, ...SHOPS, ...REST];
const titleOf = (id: string): string => SEEDS.find((own) => own.id === id)?.title ?? id;

export const DOCS: readonly Doc[] = SEEDS.map(({ under = null, cover = null, state = 'live', labels = [], checked, only = { read: null, write: null }, likes = [], full = false, made, changed, away, by, html, ...own }) => ({
  ...own,
  under,
  cover,
  state,
  labels,
  only,
  likes,
  full,
  html: fresh(html, titleOf),
  made: daysAgo(made),
  changed: daysAgo(changed + 0.13),
  by: by ?? own.owner,
  ...(away === undefined ? {} : { away: daysAgo(away) }),
  checked: checked ? { by: checked.by, at: daysAgo(checked.at), until: dayFromNow(checked.until) } : null,
  talk: true,
  shared: false,
  draft: own.id === 'rye' ? { title: own.title, icon: own.icon, cover, html: fresh(RYE_DRAFT, titleOf), by: 'idris', at: daysAgo(0.8) } : null,
}));

const versionsOf = (page: string, title: string, all: readonly (readonly [days: number, by: string, note: string, html: string])[]): readonly Version[] =>
  all.map(([days, by, note, html], at) => ({ id: `${page}-${at + 1}`, page, number: at + 1, by, at: daysAgo(days), note, title, html: fresh(html, titleOf) }));
const RICH: Readonly<Record<string, readonly Version[]>> = {
  rye: versionsOf('rye', 'Rye with seeds', [
    [600, 'idris', 'First version', RYE_FIRST],
    [340, 'idris', 'Pumpkin seeds, and hotter at the start', RYE_SECOND],
    [30, 'priya', 'Where the traces of sesame come from', RYE_SECOND + BAKERY.find(({ id }) => id === 'rye')!.html.slice(BAKERY.find(({ id }) => id === 'rye')!.html.indexOf('<h2>Allergens'))],
    [3.13, 'idris', 'Soak longer, and what to do when it goes wrong', BAKERY.find(({ id }) => id === 'rye')!.html],
  ]),
  stollen: versionsOf('stollen', 'Christmas stollen 2026', [
    [60, 'idris', 'First version', BAKERY.find(({ id }) => id === 'stollen')!.html.replace('1,200 this year, 200 more', '1,000 this year, as many').replace(/<h2>Next year[\s\S]*/, '')],
    [2.13, 'kofi', 'Batch 3 is baked', BAKERY.find(({ id }) => id === 'stollen')!.html],
  ]),
  prices: versionsOf('prices', 'Prices from January', [
    [20, 'marit', 'First version', SHOPS.find(({ id }) => id === 'prices')!.html.replace('>€2.30<', '>€2.20<').replace('€5.40', '€5.50')],
    [5.13, 'marit', 'After talking to Femke', SHOPS.find(({ id }) => id === 'prices')!.html],
  ]),
};
/** Every page that was published has at least the version it is now. */
export const VERSIONS: readonly Version[] = DOCS.filter(({ state }) => state !== 'new').flatMap(({ id, title, html, by, changed }) => RICH[id] ?? [{ id: `${id}-1`, page: id, number: 1, by, at: changed, note: '', title, html }]);
