import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { ChangedFiles } from './changed-files';
import { Code } from './code';
import { CommitList } from './commit-list';
import { Editor } from './editor';
import { LOOK } from './look';
import { ME } from './model';
import { Face } from './parts';
import { Pickers } from './pickers';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { count } from './text-tools';

/** Compares two branches, and makes a pull request of the difference. */
@Component({
  selector: 'ox-code-host-new-pull',
  imports: [Button, ChangedFiles, Checkbox, CommitList, Editor, Face, FormsModule, InputText, OxEmptyState, OxItemPicker, Pickers],
  template: `
    <h2>New pull request</h2>
    <div class="box line wrap ends">
      <span class="muted small">Bring</span>
      <ox-item-picker icon="pi pi-share-alt" [label]="from() ?? 'Pick a branch'" [items]="branches()" [selected]="from() ? [from()!] : []" (selectedChange)="set($event[0], into())" />
      <span class="muted small">into</span>
      <ox-item-picker icon="pi pi-share-alt" [label]="into()" [items]="branches()" [selected]="[into()]" (selectedChange)="set(from(), $event[0])" />
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-arrow-right-arrow-left" ariaLabel="Swap the branches" title="Swap" [disabled]="!from()" (onClick)="set(into(), from() ?? undefined)" />
      @if (comparison()?.commits?.length) {
        <span class="small grow state">@if (conflicts()) { <i class="pi pi-exclamation-triangle warn" aria-hidden="true"></i> They changed the same lines. You can solve that later. } @else { <i class="pi pi-check good" aria-hidden="true"></i> They fit together. }</span>
      }
    </div>
    @if (!from()) {
      <ox-empty-state icon="pi pi-arrow-right-arrow-left" title="Pick the branch with your changes" text="Then you see what is in it before you ask others to look." [showActionButton]="false" />
    } @else if (existing(); as own) {
      <ox-empty-state icon="pi pi-arrow-right-arrow-left" title="There is a pull request for this branch" [text]="own.title + ' #' + own.number" actionLabel="Open it" (onAction)="repo.go({ tab: 'pulls', topic: own.number })" />
    } @else if (!comparison()!.commits.length) {
      <ox-empty-state icon="pi pi-equals" title="Nothing to compare" [text]="into() + ' has everything that is on ' + from() + '.'" actionLabel="Show all branches" (onAction)="repo.go({ tab: 'code', view: 'branches' })" />
    } @else {
      <div class="columns">
        <div class="stack">
          <div class="field"><label for="pull-title">Title</label><input pInputText id="pull-title" autocomplete="off" [ngModel]="title()" (ngModelChange)="title.set($event)" /></div>
          <ox-code-host-editor label="Text" placeholder="What changes, and why? “Closes #57” closes that issue when this goes in." optional [send]="draft() ? 'Create draft' : 'Create pull request'" [key]="'new-pull-' + from()" [busy]="busy() || !title().trim()" (sent)="create($event)">
            <span class="line small"><p-checkbox [binary]="true" inputId="draft" [ngModel]="draft()" (ngModelChange)="draft.set($event)" /><label for="draft">Not ready yet</label></span>
          </ox-code-host-editor>
        </div>
        <div>
          <section class="who">
            <div class="line"><h3 class="grow">Reviewers</h3><ox-item-picker label="Change reviewers" iconOnly multiple [items]="others" [selected]="reviewers()" (selectedChange)="reviewers.set($event)" /></div>
            @for (id of reviewers(); track id) { <div class="line small"><ox-code-host-face size="small" [id]="id" /><span class="cut">{{ repo.person(id).name }}</span></div> } @empty { <span class="muted small">Nobody yet</span> }
          </section>
          <ox-code-host-pickers [(assignees)]="assignees" [(labels)]="labels" [(milestone)]="milestone" />
        </div>
      </div>
      <h3>{{ words(comparison()!.commits.length, 'commit') }}</h3>
      <ox-code-host-commits [commits]="newest()" />
      <ox-code-host-changed-files [files]="comparison()!.files" [key]="from() + into()" />
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .ends { padding: 0.625rem 1rem; }
      .state { text-align: end; }
      .columns { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: 2rem; }
      .who { display: grid; gap: 0.5rem; padding-bottom: 1rem; border-bottom: 1px solid var(--p-content-border-color); }
      .who h3 { color: var(--p-text-muted-color); font-size: 0.875rem; }
      ox-code-host-pickers { padding-top: 0.75rem; }
      @media (max-width: 56rem) { .columns { grid-template-columns: minmax(0, 1fr); } .state { flex-basis: 100%; text-align: start; } }
    `,
  ],
})
export class NewPull {
  protected readonly repo = inject(Repo);
  private readonly code = inject(Code);
  private readonly pulls = inject(Pulls);
  protected readonly words = count;
  protected readonly from = computed(() => this.repo.place().from ?? null);
  protected readonly into = computed(() => this.repo.place().section ?? this.code.main());
  protected readonly branches = computed(() => this.code.branches().map(({ name, head }) => ({ id: name, label: name, detail: this.code.log().get(head)?.message, icon: 'pi pi-share-alt' })));
  protected readonly comparison = computed(() => (this.from() ? this.code.compare(this.into(), this.from()!) : null));
  protected readonly newest = computed(() => [...this.comparison()!.commits].reverse());
  protected readonly conflicts = computed(() => !!this.from() && this.code.conflicts(this.into(), this.from()!).length > 0);
  protected readonly existing = computed(() => this.pulls.ofBranch(this.from() ?? ''));
  protected readonly others = this.repo.people.filter(({ id }) => id !== ME).map(({ id, name, role }) => ({ id, label: name, detail: role }));

  protected readonly title = linkedSignal(() => this.comparison()?.commits.at(-1)?.message ?? '');
  protected readonly draft = signal(false);
  protected readonly reviewers = signal<readonly string[]>([]);
  protected readonly assignees = signal<readonly string[]>([ME]);
  protected readonly labels = signal<readonly string[]>([]);
  protected readonly milestone = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected set(from: string | null | undefined, into: string | undefined): void {
    this.repo.go({ tab: 'pulls', view: 'new', from: from ?? undefined, section: into ?? this.into() });
  }
  protected async create(html: string): Promise<void> {
    this.busy.set(true);
    await this.repo.wait();
    this.repo.go({ tab: 'pulls', topic: this.pulls.create(this.from()!, this.into(), this.title().trim(), html, { draft: this.draft(), reviewers: this.reviewers(), labels: this.labels(), assignees: this.assignees(), milestone: this.milestone() }) });
  }
}
