import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { Select } from '@openng/optimus-ui/select';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { WORKFLOWS, WORKFLOW_FILES } from './data-runs';
import { LOOK } from './look';
import { CAUSES, Go, RunIcon } from './parts';
import { Repo } from './repo';
import { RunView } from './run-view';
import { Runs, statusOf } from './runs';
import { took } from './text-tools';

const STATES = [{ id: 'passed', label: 'Passed' }, { id: 'failed', label: 'Failed' }, { id: 'running', label: 'Running' }, { id: 'skipped', label: 'Cancelled' }] as const;

/** Every run of every workflow, to filter; and one of them open. */
@Component({
  selector: 'ox-code-host-runs',
  imports: [Button, FormsModule, Go, IconField, InputIcon, InputText, OX_ROW_LIST_IMPORTS, OxEmptyState, OxFocusBack, OxItemPicker, OxTimeAgo, Popover, RunIcon, RunView, Select],
  template: `
    @if (open(); as own) {
      <a class="link small muted back" [oxGo]="{ tab: 'runs' }"><i class="pi pi-arrow-left" aria-hidden="true"></i> All runs</a>
      <div class="line"><ox-code-host-run-icon [status]="status(own)" /><h2 class="grow">{{ own.title }}&ngsp;<span class="muted number">{{ own.workflow }} {{ own.id }}</span></h2></div>
      <ox-code-host-run [run]="own" [job]="repo.place().job" (jobChange)="repo.go({ tab: 'runs', run: own.id, job: $event })" />
    } @else if (repo.place().run) {
      <ox-empty-state title="This run is gone" actionLabel="All runs" (onAction)="repo.go({ tab: 'runs' })" />
    } @else {
      <div class="columns">
        <nav aria-label="Workflows">
          <ul oxRowList class="flows">@for (item of flows; track item.name) { <li><button type="button" oxRow dense [name]="item.name" [selected]="flow() === item.id" (click)="flow.set(item.id)"></button></li> }</ul>
        </nav>
        <div class="stack">
          <div class="line wrap">
            <h2 class="grow">{{ flow() ?? 'All runs' }}</h2>
            @if (flow(); as flow) { <p-button severity="secondary" [text]="true" icon="pi pi-file" label="Open its file" (onClick)="repo.go({ tab: 'code', path: paths[flow] })" /> }
            <p-button icon="pi pi-play" label="Run by hand" (onClick)="panel.toggle($event)" />
            <p-popover #panel ariaLabel="Run by hand">
              <div class="stack panel">
                <div class="field"><label for="run-flow">Workflow</label><p-select inputId="run-flow" [options]="names" [ngModel]="which()" (ngModelChange)="which.set($event)" /></div>
                <div class="field"><label for="run-branch">On branch</label><p-select inputId="run-branch" [options]="branches()" [ngModel]="branch()" (ngModelChange)="branch.set($event)" /></div>
                <p-button class="go" size="small" label="Run" (onClick)="panel.hide(); start()" />
              </div>
            </p-popover>
          </div>
          <div class="line wrap">
            <p-iconfield class="grow search"><p-inputicon class="pi pi-search" /><input pInputText type="search" placeholder="Search runs" aria-label="Search runs" [ngModel]="query()" (ngModelChange)="query.set($event)" /></p-iconfield>
            <ox-item-picker [icon]="null" [label]="named(states, state()) ?? 'State'" [items]="states" [searchable]="false" [selected]="state() ? [state()!] : []" (selectedChange)="state.set($event[0] ?? null)" />
            <ox-item-picker [icon]="null" [label]="on() ?? 'Branch'" [items]="branchItems()" [selected]="on() ? [on()!] : []" (selectedChange)="on.set($event[0] ?? null)" />
            <ox-item-picker [icon]="null" [label]="who() ? repo.person(who()!).name : 'Started by'" [items]="people" [selected]="who() ? [who()!] : []" (selectedChange)="who.set($event[0] ?? null)" />
            @if (filtered()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" label="Clear" (onClick)="clear()" /> }
          </div>
          <ul class="box rows">
            @for (run of found().slice(0, many()); track run.id) {
              <li>
                <ox-code-host-run-icon [status]="status(run)" />
                <span class="grow"><a class="link strong title" [oxGo]="{ tab: 'runs', run: run.id }">{{ run.title }}</a><span class="muted small line"><span class="cut">{{ run.workflow }} {{ run.id }}, {{ causes[run.cause] }} {{ repo.person(run.author).name }}</span></span></span>
                <a class="link small muted cut branch" [oxGo]="{ tab: 'code', ref: run.branch }">{{ run.branch }}</a>
                <span class="muted small when"><ox-time-ago [at]="run.at" /><span>{{ time(run) }}</span></span>
              </li>
            } @empty { <li><ox-empty-state class="grow" kind="no-results" title="No runs fit" actionLabel="Clear search and filters" (onAction)="clear()" /></li> }
          </ul>
          @if (found().length > many()) { <p-button class="more" size="small" severity="secondary" [outlined]="true" label="Show older runs" (onClick)="many.set(many() + 20)" /> }
        </div>
      </div>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      .back { justify-self: start; }
      .number { font-weight: 400; }
      nav { --p-oxrowlist-name-font-weight: 400; --p-oxrowlist-row-font-size: 0.875rem; --p-oxrowlist-row-dense-padding: 0.4375rem 0.875rem; }
      .columns { display: grid; grid-template-columns: 13rem minmax(0, 1fr); gap: 2rem; }
      .search { flex-basis: 12rem; }
      .search input { width: 100%; }
      .title { overflow-wrap: anywhere; }
      .branch { flex: 0 1 9rem; }
      .when { display: grid; width: 7rem; text-align: end; }
      .panel { width: min(18rem, 80vw); }
      .go { justify-self: end; }
      .more { justify-self: center; }
      @media (max-width: 56rem) { .columns { grid-template-columns: minmax(0, 1fr); gap: 1rem; } .flows { display: flex; overflow-x: auto; } .branch { display: none; } }
    `,
  ],
})
export class RunsPage {
  protected readonly repo = inject(Repo);
  private readonly runs = inject(Runs);
  private readonly code = inject(Code);
  protected readonly status = statusOf;
  protected readonly states = STATES;
  protected readonly causes = CAUSES;
  protected readonly paths = WORKFLOW_FILES;
  protected readonly names = Object.keys(WORKFLOWS);
  protected readonly flows = [{ id: null, name: 'All workflows' }, ...this.names.map((name) => ({ id: name, name }))];
  protected readonly people = this.repo.people.map(({ id, name, role }) => ({ id, label: name, detail: role }));
  protected readonly branches = computed(() => this.code.branches().map(({ name }) => name));
  protected readonly branchItems = computed(() => this.branches().map((name) => ({ id: name, label: name })));
  protected readonly open = computed(() => this.runs.get(this.repo.place().run));

  protected readonly flow = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly state = signal<string | null>(null);
  protected readonly on = signal<string | null>(null);
  protected readonly who = signal<string | null>(null);
  protected readonly filtered = computed(() => !!(this.query().trim() || this.state() || this.on() || this.who()));
  protected readonly found = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.runs.all().filter((run) => (!this.flow() || run.workflow === this.flow()) && (!query || `${run.title} ${run.id} ${run.branch}`.toLowerCase().includes(query)) && (!this.state() || statusOf(run) === this.state()) && (!this.on() || run.branch === this.on()) && (!this.who() || run.author === this.who()));
  });
  protected readonly many = linkedSignal({ source: this.found, computation: (_, before): number => before?.value ?? 20 });
  protected readonly which = linkedSignal(() => this.flow() ?? 'Checks');
  protected readonly branch = linkedSignal(() => this.code.main());

  protected named(items: readonly { readonly id: string; readonly label: string }[], id: string | null): string | undefined {
    return items.find((item) => item.id === id)?.label;
  }
  protected time(run: Parameters<typeof statusOf>[0]): string {
    const longest = Math.max(0, ...run.jobs.map((job) => job.durationMs ?? 0));
    return longest ? took(longest) : '';
  }
  protected clear(): void {
    this.query.set('');
    for (const filter of [this.state, this.on, this.who]) filter.set(null);
  }
  protected start(): void {
    const branch = this.branch();
    const id = this.runs.start(this.which(), 'by hand', branch, this.code.head(branch), `${this.which()} on ${branch}`, this.code.filesOf(branch));
    this.repo.go({ tab: 'runs', run: id });
  }
}
