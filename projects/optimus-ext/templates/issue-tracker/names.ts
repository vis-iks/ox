import type { Issue, Kind, LinkKind, Priority } from './model';

/** What everything is called and how it looks, in one place. */
export const KINDS: Readonly<Record<Kind, { readonly name: string; readonly icon: string; readonly color: string; readonly about: string }>> = {
  epic: { name: 'Epic', icon: 'pi pi-bolt', color: 'var(--p-violet-500)', about: 'Something large, with issues in it' },
  story: { name: 'Story', icon: 'pi pi-bookmark-fill', color: 'var(--p-emerald-500)', about: 'Something people can do afterwards' },
  task: { name: 'Task', icon: 'pi pi-check-square', color: 'var(--p-sky-500)', about: 'Something that has to be done' },
  bug: { name: 'Bug', icon: 'pi pi-exclamation-circle', color: 'var(--p-red-500)', about: 'Something that does not work' },
  part: { name: 'Part', icon: 'pi pi-minus-circle', color: 'var(--p-text-muted-color)', about: 'A piece of an issue' },
};
/** What you can choose for an issue of the backlog. */
export const WORK_KINDS: readonly Kind[] = ['story', 'task', 'bug'];

export const PRIORITIES: Readonly<Record<Priority, { readonly name: string; readonly icon: string; readonly color: string }>> = {
  urgent: { name: 'Urgent', icon: 'pi pi-angle-double-up', color: 'var(--p-red-500)' },
  high: { name: 'High', icon: 'pi pi-angle-up', color: 'var(--p-orange-500)' },
  normal: { name: 'Normal', icon: 'pi pi-equals', color: 'var(--p-text-muted-color)' },
  low: { name: 'Low', icon: 'pi pi-angle-down', color: 'var(--p-sky-500)' },
};
export const PRIORITY_ORDER = Object.keys(PRIORITIES) as readonly Priority[];

export const LINKS: Readonly<Record<LinkKind, string>> = { blocks: 'blocks', blocked: 'is blocked by', relates: 'relates to', copies: 'copies', copied: 'is copied by' };

export const GROUP_COLORS = { open: 'var(--p-text-muted-color)', busy: 'var(--p-sky-500)', done: 'var(--p-green-500)' } as const;
export const pointsOf = (issues: readonly Issue[]): number => issues.reduce((sum, { points }) => sum + (points ?? 0), 0);
