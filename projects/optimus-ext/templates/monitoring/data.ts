import { BOARDS } from './data-boards';
import type { Board, Folder, Mark, Member, Notice, Playlist, Source, Version } from './model';
import { DAY, HOUR, MINUTE } from './noise';
import { BROKEN, OPENED, SALE, SLOW } from './story';

/** The people, folders and sources of Row Seven, and what happened there. Everything is made up. */
export const TEAM: readonly Member[] = [
  { id: 'ilse', name: 'Ilse Brandt', role: 'Platform', access: 'admin' },
  { id: 'tomas', name: 'Tomas Reyes', role: 'Payments', access: 'editor' },
  { id: 'mila', name: 'Mila Okafor', role: 'Customer service', access: 'viewer' },
  { id: 'jonas', name: 'Jonas Vermeer', role: 'Shop', access: 'editor' },
  { id: 'sanne', name: 'Sanne Kuiper', role: 'Platform', access: 'editor' },
];
export const ACCESS = { admin: 'May change everything', editor: 'May change dashboards and alerts', viewer: 'May only look' } as const;

export const FOLDERS: readonly Folder[] = [
  { id: 'shop', name: 'Shop', icon: 'pi pi-shopping-cart' },
  { id: 'services', name: 'Services', icon: 'pi pi-box' },
  { id: 'machines', name: 'Machines', icon: 'pi pi-server' },
  { id: 'duty', name: 'On duty', icon: 'pi pi-shield' },
];

export const SOURCES: readonly Source[] = [
  { id: 'metrics', name: 'Metrics', kind: 'metrics', address: 'https://metrics.rowseven.example', timeout: 30, user: '', secret: '', main: true },
  { id: 'logs', name: 'Logs', kind: 'logs', address: 'https://logs.rowseven.example', timeout: 30, user: 'reader', secret: 'made-up-secret', main: false },
  { id: 'traces', name: 'Requests', kind: 'traces', address: 'https://traces.rowseven.example', timeout: 60, user: '', secret: '', main: false },
];

const deploy = (at: number, text: string, by: string): Mark => ({ id: `deploy-${at}`, kind: 'deploy', at, text, by });
export const MARKS: readonly Mark[] = [
  deploy(BROKEN.deploy, 'payments 3.18.0', 'tomas'),
  deploy(BROKEN.back, 'payments back to 3.17.4', 'ilse'),
  { id: 'incident-pay', kind: 'incident', at: BROKEN.from + 4 * MINUTE, until: BROKEN.to, text: 'Nobody can pay', by: 'ilse' },
  { id: 'note-sale', kind: 'note', at: SALE, text: 'The sale of Night Ferries opens', by: 'jonas' },
  deploy(OPENED - 21 * HOUR, 'web 8.41.2', 'jonas'),
  deploy(OPENED - 27 * HOUR, 'seats 2.9.0', 'sanne'),
  deploy(OPENED - 2 * DAY - 3 * HOUR, 'web 8.41.1', 'jonas'),
  deploy(SLOW.to - 6 * MINUTE, 'search 5.2.1', 'sanne'),
  { id: 'incident-search', kind: 'incident', at: SLOW.from + 5 * MINUTE, until: SLOW.to, text: 'Search is slow', by: 'sanne' },
  deploy(OPENED - 4 * DAY - 2 * HOUR, 'payments 3.17.4', 'tomas'),
  deploy(OPENED - 5 * DAY - 6 * HOUR, 'orders 4.4.0', 'tomas'),
  { id: 'note-disk', kind: 'note', at: OPENED - 26 * HOUR, text: 'Ordered a larger disk for db-2', by: 'sanne', board: 'database' },
];

export const PLAYLISTS: readonly Playlist[] = [
  { id: 'wall', name: 'Screen at the coffee machine', boards: ['duty', 'shop', 'sale'], seconds: 20 },
  { id: 'night', name: 'Night shift', boards: ['duty', 'database'], seconds: 60 },
];
export const STARRED: readonly string[] = ['shop', 'payments', 'duty'];

const at = (ms: number): string => new Date(ms).toISOString();
const without = (own: Board, ...panels: readonly string[]): Board => ({ ...own, sections: own.sections.map((section) => ({ ...section, panels: section.panels.filter(({ id }) => !panels.includes(id)) })) });
/** Who saved each dashboard last, how long ago, and why. */
const SAVED: readonly (readonly [by: string, ago: number, note: string])[] = [
  ['ilse', 3 * HOUR + 40 * MINUTE, 'Show the connections of db-1, for the sale'],
  ['jonas', 22 * HOUR, 'Ready for tomorrow'],
  ['sanne', 9 * DAY, 'Added the heat map'],
  ['tomas', 50 * MINUTE, 'Put the connections beside the log, after the incident'],
  ['sanne', 3 * DAY - 4 * HOUR, 'Compare with last week'],
  ['ilse', 5 * DAY, ''],
  ['sanne', 26 * HOUR, 'See how fast the disk of db-2 fills up'],
  ['ilse', 2 * DAY, 'Larger numbers'],
];
/** How the dashboards came to be what they are, newest first. */
export const VERSIONS: Readonly<Record<string, readonly Version[]>> = Object.fromEntries(BOARDS.map((own, nth) => {
  const [by, ago, note] = SAVED[nth];
  const [first] = own.sections;
  const start: Board = { ...own, sections: [first], note: '', tags: own.tags.slice(0, 1) };
  const all: Version[] = [
    { id: `${own.id}-3`, at: at(OPENED - ago), by, note, board: own },
    { id: `${own.id}-2`, at: at(OPENED - 6 * DAY), by: 'tomas', note: own.id === 'shop' ? 'Errors of the services beside the payments' : '', board: own.id === 'shop' ? without({ ...own, refresh: 30, sections: own.sections.map((section) => (section.id === 'shop-pay' ? { ...section, title: 'Payments' } : section)) }, 'pool', 'who') : { ...own, refresh: 60, from: 'now-24h' } },
    { id: `${own.id}-1`, at: at(OPENED - 41 * DAY), by: 'ilse', note: 'First version', board: start },
  ];
  return [own.id, all];
}));

export const NOTICES: readonly Notice[] = [
  { id: 'n1', title: 'The disk of db-2 is 91% full', body: 'Since this night, and it grows about 1% a day', icon: 'pi pi-exclamation-triangle', at: at(OPENED - 7 * HOUR), read: false, place: { page: 'alerts', tab: 'rules', rule: 'disk' } },
  { id: 'n2', title: 'Nobody can pay: over', body: 'Payments work again since payments went back to 3.17.4', icon: 'pi pi-check-circle', at: at(BROKEN.to + 2 * MINUTE), read: false, place: { page: 'boards', board: 'payments' } },
  { id: 'n3', title: 'Ilse saved The shop now', body: 'Show the connections of db-1, for the sale', icon: 'pi pi-save', at: at(OPENED - 3 * HOUR - 40 * MINUTE), read: true, place: { page: 'boards', board: 'shop' } },
];
