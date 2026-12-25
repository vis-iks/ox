import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { BacklogList } from './backlog-list';
import { BulkBar } from './bulk-bar';
import { CompleteDialog } from './complete-dialog';
import { FilterBar } from './filter-bar';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Sprint } from './model';
import { IssueLinkTo } from './parts';
import { Project } from './project';
import { SprintDialog } from './sprint-dialog';
import { Sprints } from './sprints';

/** What comes next: the sprints that are not over, and everything that waits below them. */
@Component({
  selector: 'ox-tracker-backlog',
  imports: [BacklogList, BulkBar, Button, CdkDropListGroup, CompleteDialog, FilterBar, IssueLinkTo, ProgressBar, SprintDialog],
  template: `
    <ox-tracker-filter-bar><p-button size="small" severity="secondary" [outlined]="!epics()" icon="pi pi-bolt" label="Epics" [pt]="{ root: { 'aria-pressed': epics() } }" (onClick)="epics.set(!epics())" /></ox-tracker-filter-bar>
    <div class="columns" [class.with]="epics()">
      @if (epics()) {
        <aside class="stack tight" aria-label="Epics">
          @for (epic of overview(); track epic.key) {
            <div class="epic" [class.on]="filters.epics().includes(epic.key)">
              <button type="button" [attr.aria-pressed]="filters.epics().includes(epic.key)" (click)="filters.toggle('epics', epic.key)"><span class="dot" [style.background]="epic.color"></span><span class="cut">{{ epic.title }}</span></button>
              <p-progressbar [attr.aria-label]="epic.title" [value]="epic.share" [showValue]="false" [style.--p-progressbar-value-background]="epic.color" />
              <span class="line small muted number"><span class="grow">{{ epic.done }} of {{ epic.all }} finished</span><a class="link" [oxIssue]="epic.key">Open</a></span>
            </div>
          }
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New epic" (onClick)="newEpic()" />
        </aside>
      }
      <div class="stack" cdkDropListGroup>
        @for (sprint of sprints.open(); track sprint.id) { <ox-tracker-backlog-list [sprint]="sprint" (start)="dialog.set({ id: sprint.id, start: true })" (change)="dialog.set({ id: sprint.id, start: false })" (complete)="completing.set(true)" /> }
        <ox-tracker-backlog-list><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="New sprint" (onClick)="sprints.add()" /></ox-tracker-backlog-list>
      </div>
    </div>
    <ox-tracker-bulk />
    @if (asked(); as asked) { <ox-tracker-sprint-dialog [sprint]="asked" [start]="dialog()!.start" (closed)="dialog.set(null)" /> }
    @if (sprints.running(); as running) { <ox-tracker-complete [sprint]="running" [(visible)]="completing" /> }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; padding-bottom: 4rem; }
      .columns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .with { grid-template-columns: 15rem minmax(0, 1fr); }
      .epic { display: grid; gap: 0.5rem; padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
      .epic.on { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
      .epic button { display: flex; align-items: center; gap: 0.5rem; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 500; text-align: start; cursor: pointer; }
      .dot { flex: none; width: 0.75rem; height: 0.75rem; border-radius: 50%; }
      p-progressbar { --p-progressbar-height: 0.25rem; }
      @media (max-width: 64rem) { .with { grid-template-columns: minmax(0, 1fr); } aside { grid-auto-flow: column; grid-auto-columns: 14rem; grid-template-columns: none; overflow-x: auto; } }
    `,
  ],
})
export class BacklogPage {
  private readonly project = inject(Project);
  private readonly issues = inject(Issues);
  protected readonly filters = inject(Filters);
  protected readonly sprints = inject(Sprints);
  protected readonly epics = signal(false);
  protected readonly completing = signal(false);
  protected readonly dialog = signal<{ readonly id: string; readonly start: boolean } | null>(null);
  protected readonly asked = computed<Sprint | undefined>(() => this.sprints.get(this.dialog()?.id));
  protected readonly overview = computed(() =>
    this.issues.epics().map(({ key, title, color }) => {
      const own = this.issues.under(key);
      const done = own.filter((issue) => this.issues.isDone(issue)).length;
      return { key, title, color, all: own.length, done, share: own.length ? (done / own.length) * 100 : 0 };
    }),
  );

  protected newEpic(): void {
    this.project.open(this.issues.create({ kind: 'epic', title: 'New epic' }));
  }
}
