import { BOATS } from './data-boats';
import { CANVASES } from './data-canvas';
import { DAILY, START_NOTES } from './data-daily';
import { LIFE } from './data-life';
import { PICTURES } from './data-pictures';
import { SHED } from './data-shed';
import { STUDY } from './data-study';
import type { Bookmark, Pane, VaultFile } from './model';
import { newTab } from './panes';
import { foldersTo, pathOf } from './paths';
import { today } from './words';

/** The notes of somebody who restores old boats, reads, bakes and goes to an evening course. Put your own here. */
export const FILES: readonly VaultFile[] = [...START_NOTES, ...BOATS, ...SHED, ...LIFE, ...STUDY, ...DAILY, ...CANVASES, ...PICTURES].map((file, at) => ({ ...file, id: `file-${at + 1}` }));
export const FOLDERS: readonly string[] = [...new Set(FILES.flatMap(({ folder }) => foldersTo(folder)))];

/** The id of an example file by its path. */
export const idOf = (path: string): string => FILES.find((file) => pathOf(file) === path)!.id;
const tabs = [idOf('Boats/Zwaluw'), idOf('Boats/Refit plan.canvas'), idOf(`Daily/${today()}`)].map((file) => newTab({ kind: 'file', file }));
/** What is open at first. */
export const START: Pane = { kind: 'pane', id: 'pane-1', tabs: [...tabs, newTab({ kind: 'graph' })], active: tabs[0].id };
export const BOOKMARKS: readonly Bookmark[] = [
  { id: 'mark-1', kind: 'file', file: idOf('Home') },
  { id: 'mark-2', kind: 'file', file: idOf('Boats/Zwaluw'), heading: 'To do', title: 'Zwaluw, to do' },
  { id: 'mark-3', kind: 'search', query: 'task-todo:""', title: 'Everything that is still to do' },
  { id: 'mark-4', kind: 'search', query: 'tag:#question', title: 'Questions' },
  { id: 'mark-5', kind: 'graph', title: 'The graph' },
];
