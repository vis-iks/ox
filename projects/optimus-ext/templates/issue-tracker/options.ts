import { Injectable, inject } from '@angular/core';
import type { PickerItem } from 'optimus-ext/item-picker';
import { Issues } from './issues';
import { type Issue, ME, type Priority } from './model';
import { GROUP_COLORS, PRIORITIES, PRIORITY_ORDER } from './names';
import { Project } from './project';
import { Sprints } from './sprints';

export type Field = 'status' | 'assignee' | 'priority' | 'points' | 'epic' | 'sprint';
export const FIELD_NAMES: Readonly<Record<Field, string>> = { status: 'Status', assignee: 'Who does it', priority: 'Priority', points: 'Points', epic: 'Epic', sprint: 'Sprint' };
/** Stands for "nothing", because a list needs an id for it. */
export const NONE = 'none';
const SIZES = [1, 2, 3, 5, 8, 13];

/** What you can choose for each field of an issue, and what a choice changes. A row, the panel, the form and the bar for many use the same. */
@Injectable()
export class Options {
  private readonly project = inject(Project);
  private readonly issues = inject(Issues);
  private readonly sprints = inject(Sprints);

  of(field: Field): readonly PickerItem[] {
    switch (field) {
      case 'status': return this.project.statuses().map(({ id, name, group }) => ({ id, label: name, color: GROUP_COLORS[group] }));
      case 'assignee': return [...[...this.project.people].sort((a, b) => Number(b.id === ME) - Number(a.id === ME)).map(({ id, name, role }) => ({ id, label: name, detail: role, icon: 'pi pi-user' })), { id: NONE, label: 'Nobody', icon: 'pi pi-times' }];
      case 'priority': return PRIORITY_ORDER.map((id) => ({ id, label: PRIORITIES[id].name, icon: PRIORITIES[id].icon }));
      case 'points': return [...SIZES.map((size) => ({ id: String(size), label: String(size) })), { id: NONE, label: 'No points' }];
      case 'epic': return [...this.issues.epics().map(({ key, title, color }) => ({ id: key, label: title, color })), { id: NONE, label: 'No epic', icon: 'pi pi-times' }];
      case 'sprint': return [...this.sprints.open().map(({ id, name, state }) => ({ id, label: name, detail: state === 'running' ? 'Runs now' : undefined, icon: 'pi pi-calendar' })), { id: NONE, label: 'Backlog', icon: 'pi pi-inbox' }];
    }
  }
  /** The id of what an issue has. */
  idOf(issue: Pick<Issue, Field>, field: Field): string {
    return String(issue[field] ?? NONE);
  }
  nameOf(issue: Pick<Issue, Field>, field: Field): string {
    const id = this.idOf(issue, field);
    return this.of(field).find((item) => item.id === id)?.label ?? (field === 'sprint' ? this.sprints.get(id)?.name : undefined) ?? id;
  }
  patch(field: Field, id: string): Partial<Issue> {
    const value = id === NONE ? null : id;
    if (field === 'points') return { points: value === null ? null : Number(value) };
    if (field === 'priority') return { priority: id as Priority };
    return { [field]: value };
  }
  /** Changes one or many issues, and says so. */
  set(keys: readonly string[], field: Field, id: string): void {
    const label = this.of(field).find((item) => item.id === id)?.label ?? id;
    this.issues.set(keys, this.patch(field, id), `${keys.length === 1 ? keys[0] : `${keys.length} issues`}: ${FIELD_NAMES[field].toLowerCase()} is now ${label}`);
  }
}
