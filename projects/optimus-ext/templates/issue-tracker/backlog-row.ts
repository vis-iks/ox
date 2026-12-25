import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Menu } from '@openng/optimus-ui/menu';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import { EpicTag, IssueLinkTo, KindIcon, Stuck } from './parts';
import { Pick } from './pick';
import { Project } from './project';
import { Selection } from './selection';
import { Sprints } from './sprints';

/** One issue in the backlog. Every value in it can be changed on the spot. */
@Component({
  selector: 'ox-tracker-row',
  imports: [Button, Checkbox, EpicTag, FormsModule, IssueLinkTo, KindIcon, Menu, Pick, Stuck],
  template: `
    @let own = issue();
    <p-checkbox [binary]="true" [ariaLabel]="'Select ' + own.key" [ngModel]="selection.has(own.key)" (ngModelChange)="selection.toggle(own.key)" (mousedown)="$event.stopPropagation()" />
    <ox-tracker-kind [kind]="own.kind" />
    <span class="muted small key" [class.done]="issues.isDone(own)">{{ own.key }}</span>
    <a class="link cut title" [oxIssue]="own.key" [title]="own.title" draggable="false">{{ own.title }}</a>
    <ox-tracker-stuck [issue]="own" />
    <span class="grow"></span>
    <ox-tracker-epic class="wide" [id]="own.epic" />
    <ox-tracker-pick class="status" field="status" [issue]="own" />
    <ox-tracker-pick field="points" [issue]="own" />
    <ox-tracker-pick class="wide" field="priority" [issue]="own" />
    <ox-tracker-pick field="assignee" [issue]="own" />
    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" [ariaLabel]="'More for ' + own.key" (onClick)="menu.toggle($event)" (mousedown)="$event.stopPropagation()" />
    <p-menu #menu [popup]="true" appendTo="body" [model]="more()" />
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; align-items: center; gap: 0.5rem; min-width: 0; min-height: 2.75rem; box-sizing: border-box; padding: 0.125rem 0.25rem 0.125rem 0.75rem; background: var(--p-content-background); }
      :host(:hover) { background: var(--p-content-hover-background); }
      :host(.open) { background: linear-gradient(var(--p-highlight-background), var(--p-highlight-background)) var(--p-content-background); }
      .key { flex: none; min-width: 3.5rem; }
      .key.done { text-decoration: line-through; }
      .title { flex: 0 1 auto; }
      .wide { max-width: 13rem; }
      @container (max-width: 44rem) { .wide { display: none; } }
      @container (max-width: 30rem) { :host { padding-inline-start: 0.5rem; } .status, .key { display: none; } }
    `,
  ],
  host: { '[class.open]': 'project.place().issue === issue().key' },
})
export class BacklogRow {
  protected readonly project = inject(Project);
  protected readonly issues = inject(Issues);
  protected readonly selection = inject(Selection);
  private readonly sprints = inject(Sprints);
  readonly issue = input.required<Issue>();

  /** The same as dragging, for the keyboard and for a long list. */
  protected readonly more = computed(() => {
    const { key, sprint } = this.issue();
    const near = this.issues.work().filter((own) => own.sprint === sprint && own.key !== key);
    const go = (label: string, icon: string, to: string | null) => ({ label, icon, command: () => this.project.undoable(`${key} is in ${to ? this.sprints.get(to)?.name : 'the backlog'}`, this.issues.move([key], { sprint: to }, null)) });
    return [
      { label: 'To the top', icon: 'pi pi-angle-double-up', disabled: !near.length, command: () => void this.issues.move([key], {}, near[0].key) },
      { label: 'To the bottom', icon: 'pi pi-angle-double-down', disabled: !near.length, command: () => void this.issues.move([key], {}, near.at(-1)!.key, true) },
      { separator: true },
      ...this.sprints.open().filter(({ id }) => id !== sprint).map(({ id, name }) => go(`Put in ${name}`, 'pi pi-calendar', id)),
      ...(sprint ? [go('Put in the backlog', 'pi pi-inbox', null)] : []),
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.issues.remove([key]) },
    ];
  });
}
