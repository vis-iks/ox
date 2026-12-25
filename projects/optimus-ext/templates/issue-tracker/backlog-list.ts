import { CdkDrag, type CdkDragDrop, CdkDragPlaceholder, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tag } from '@openng/optimus-ui/tag';
import { OxReorderList } from 'optimus-ext/reorder-list';
import { BacklogRow } from './backlog-row';
import { Filters } from './filters';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Sprint } from './model';
import { pointsOf } from './names';
import { Project } from './project';
import { QuickAdd } from './quick-add';
import { Selection } from './selection';
import { Sprints } from './sprints';
import { count, shortDay } from './words';

/** A sprint, or without one the backlog: its issues in order. Drag them up, down, and to another list. */
@Component({
  selector: 'ox-tracker-backlog-list',
  imports: [BacklogRow, Button, CdkDrag, CdkDragPlaceholder, CdkDragPreview, CdkDropList, Menu, OxReorderList, QuickAdd, Tag],
  template: `
    <section class="box" [attr.aria-label]="name()">
      <header>
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="folded() ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" [ariaLabel]="(folded() ? 'Unfold ' : 'Fold ') + name()" (onClick)="folded.set(!folded())" />
        <div class="grow line wrap names">
          <h2 class="sub">{{ name() }}</h2>
          @if (sprint(); as own) {
            @if (own.state === 'running') { <p-tag severity="info" value="Runs now" /> }
            @if (own.from && own.to) { <span class="muted small">{{ day(own.from) }} to {{ day(own.to) }}</span> }
          }
          <span class="muted small">{{ issues().length === all().length ? words(all().length, 'issue') : issues().length + ' of ' + words(all().length, 'issue') }}</span>
          @if (sprint()?.goal) { <span class="muted small goal">{{ sprint()!.goal }}</span> }
        </div>
        <span class="line sums" [title]="sums().open + ' points not begun, ' + sums().busy + ' busy, ' + sums().done + ' done'">
          <p-tag severity="secondary" [value]="'' + sums().open" /><p-tag severity="info" [value]="'' + sums().busy" /><p-tag severity="success" [value]="'' + sums().done" />
        </span>
        <ng-content />
        @if (sprint(); as own) {
          @if (own.state === 'running') { <p-button size="small" severity="secondary" [outlined]="true" label="Complete" (onClick)="complete.emit()" /> }
          @else { <p-button size="small" [outlined]="!!sprints.running()" severity="secondary" label="Start" [disabled]="!!sprints.running() || !all().length" [title]="sprints.running() ? sprints.running()!.name + ' runs still' : all().length ? '' : 'Put something in it first'" (onClick)="start.emit()" /> }
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" [ariaLabel]="'More for ' + own.name" (onClick)="menu.toggle($event)" />
          <p-menu #menu [popup]="true" appendTo="body" [model]="more()" />
        }
      </header>
      @if (!folded()) {
        <div class="rows" cdkDropList [cdkDropListData]="sprint()?.id ?? null" [cdkDropListLockAxis]="null" [oxReorderList]="keys()" (onReorder)="put([$event.id], $event.toIndex)" (cdkDropListDropped)="dropped($event)">
          @for (issue of issues(); track issue.key) {
            <div cdkDrag class="row" [cdkDragData]="issue.key" [cdkDragStartDelay]="{ touch: 250, mouse: 0 }" [attr.data-reorder-label]="issue.key">
              <ox-tracker-row [issue]="issue" />
              <div *cdkDragPreview class="preview">{{ selection.has(issue.key) && selection.keys().length > 1 ? words(selection.keys().length, 'issue') : issue.key + ' ' + issue.title }}</div>
              <div *cdkDragPlaceholder class="gap"></div>
            </div>
          } @empty { <p class="muted small none">{{ all().length ? 'Nothing here fits what you look for.' : sprint() ? 'Drag issues here to plan this sprint.' : 'The backlog is empty.' }}</p> }
        </div>
        <ox-tracker-quick-add [sprint]="sprint()?.id ?? null" />
      }
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: block; container-type: inline-size; }
      .box > header { padding: 0.375rem 0.5rem; background: color-mix(in srgb, var(--p-content-hover-background) 45%, var(--p-content-background)); }
      .names { gap: 0.125rem 0.75rem; }
      .goal { flex-basis: 100%; }
      .sums { gap: 0.25rem; font-variant-numeric: tabular-nums; }
      .rows { min-height: 2.75rem; }
      .row + .row { border-top: 1px solid var(--p-content-border-color); }
      .row { cursor: grab; }
      .rows:not(:empty) + ox-tracker-quick-add { border-top: 1px solid var(--p-content-border-color); }
      .none { padding: 0.875rem 1rem; }
      .preview { max-width: 28rem; padding: 0.625rem 1rem; box-sizing: border-box; border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); color: var(--p-text-color); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .gap { height: 2.75rem; background: var(--p-highlight-background); }
      @container (max-width: 44rem) { .sums { display: none; } }
      @container (max-width: 30rem) { .goal { display: none; } }
    `,
  ],
})
export class BacklogList {
  private readonly project = inject(Project);
  private readonly store = inject(Issues);
  private readonly filters = inject(Filters);
  protected readonly sprints = inject(Sprints);
  protected readonly selection = inject(Selection);
  /** `null` is the backlog. */
  readonly sprint = input<Sprint | null>(null);
  readonly start = output<void>();
  readonly change = output<void>();
  readonly complete = output<void>();
  protected readonly words = count;
  protected readonly day = shortDay;
  protected readonly folded = signal(false);
  protected readonly name = computed(() => this.sprint()?.name ?? 'Backlog');
  /** What is finished without ever being in a sprint is not waiting any more. */
  protected readonly all = computed(() => this.store.work().filter((issue) => issue.sprint === (this.sprint()?.id ?? null) && (this.sprint() || !this.store.isDone(issue))));
  protected readonly issues = computed(() => this.all().filter(this.filters.test()));
  protected readonly keys = computed(() => this.issues().map(({ key }) => key));
  protected readonly sums = computed(() => {
    const of = (group: string) => pointsOf(this.all().filter((issue) => this.store.statusOf(issue).group === group));
    return { open: of('open'), busy: of('busy'), done: of('done') };
  });
  protected readonly more = computed(() => [
    { label: 'Change', icon: 'pi pi-pencil', command: () => this.change.emit() },
    ...(this.sprint()?.state === 'planned' ? [{ label: 'Delete', icon: 'pi pi-trash', command: () => this.remove() }] : []),
  ]);

  /** From another list: with everything that is ticked, when the one you drag is. */
  protected dropped(event: CdkDragDrop<string | null, string | null, string>): void {
    if (event.previousContainer === event.container) return;
    const key = event.item.data;
    const keys = this.selection.has(key) ? this.selection.keys() : [key];
    const undo = this.put(keys, event.currentIndex);
    this.project.undoable(`${keys.length === 1 ? key : count(keys.length, 'issue')} in ${this.sprint()?.name ?? 'the backlog'}`, undo);
  }
  protected put(keys: readonly string[], index: number): () => void {
    const others = this.keys().filter((key) => !keys.includes(key));
    const before = others[index];
    return this.store.move(keys, { sprint: this.sprint()?.id ?? null }, before ?? others.at(-1) ?? null, !before);
  }
  private remove(): void {
    const sprint = this.sprint()!;
    const before = this.sprints.all();
    const undo = this.store.change(this.all().map(({ key }) => key), { sprint: null });
    this.sprints.remove(sprint.id);
    this.project.undoable(`${sprint.name} is deleted, its issues are in the backlog`, () => {
      this.sprints.all.set(before);
      undo();
    });
  }
}
