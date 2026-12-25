import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { LOOK } from './look';
import { ME } from './model';
import { Face, Go, RunIcon, StateIcon } from './parts';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { Runs, statusOf } from './runs';

/** Every branch with how far it is from the main one, and what you can do with it. */
@Component({
  selector: 'ox-code-host-branches',
  imports: [Button, Dialog, Face, FormsModule, Go, IconField, InputIcon, InputText, OxEmptyState, OxTimeAgo, RunIcon, Select, StateIcon, Tag],
  template: `
    <div class="line wrap">
      <h2 class="grow">Branches</h2>
      <p-iconfield><p-inputicon class="pi pi-search" /><input pInputText type="search" placeholder="Search" aria-label="Search branches" [ngModel]="query()" (ngModelChange)="query.set($event)" /></p-iconfield>
      <p-button icon="pi pi-plus" label="New branch" (onClick)="asking.set(true)" />
    </div>
    @for (group of groups(); track group.name) {
      <section class="stack tight">
        <h3>{{ group.name }}</h3>
        <ul class="box rows">
          @for (branch of group.branches; track branch.name) {
            <li>
              <span class="name grow"><a class="link strong" [oxGo]="{ tab: 'code', ref: branch.name }">{{ branch.name }}</a>
                <span class="muted small line"><ox-code-host-face alone size="small" [id]="branch.last.author" /><span class="cut">{{ branch.last.message }}</span><ox-time-ago [at]="branch.last.at" />@if (branch.run; as run) { <ox-code-host-run-icon [status]="status(run)" /> }</span>
              </span>
              @if (branch.main) { <p-tag severity="secondary" value="Main branch" /> } @else {
                <span class="muted small apart" [title]="branch.behind + ' behind and ' + branch.ahead + ' ahead of ' + code.main()"><span><i class="pi pi-arrow-down" aria-hidden="true"></i> {{ branch.behind }} behind</span><span><i class="pi pi-arrow-up" aria-hidden="true"></i> {{ branch.ahead }} ahead</span></span>
                <span class="pull">
                  @if (branch.pull; as pull) { <a class="link line small" [oxGo]="{ tab: 'pulls', topic: pull.number }"><ox-code-host-state [topic]="pull" /> #{{ pull.number }}</a> }
                  @else if (branch.ahead) { <p-button size="small" severity="secondary" [outlined]="true" label="Pull request" [ariaLabel]="'New pull request from ' + branch.name" (onClick)="repo.go({ tab: 'pulls', view: 'new', from: branch.name })" /> }
                </span>
                <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + branch.name" title="Delete" (onClick)="code.deleteBranch(branch.name)" />
              }
            </li>
          }
        </ul>
      </section>
    } @empty { <ox-empty-state kind="no-results" (onAction)="query.set('')" /> }
    @if (code.gone().length && !query()) {
      <section class="stack tight">
        <h3>Deleted</h3>
        <ul class="box rows">@for (branch of code.gone(); track branch.name) { <li><span class="grow muted">{{ branch.name }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" label="Bring back" [ariaLabel]="'Bring back ' + branch.name" (onClick)="code.restoreBranch(branch.name)" /></li> }</ul>
      </section>
    }
    <p-dialog closeAriaLabel="Close" header="New branch" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="asking()" (visibleChange)="asking.set($event)">
      <form class="stack" (ngSubmit)="create()">
        <div class="field"><label for="branch-name">Name</label><input pInputText id="branch-name" name="name" autocomplete="off" autofocus [ngModel]="name()" (ngModelChange)="name.set($event.trim())" />@if (name() && code.nameProblem(name()); as problem) { <span class="small bad">{{ problem }}</span> }</div>
        <div class="field"><label for="branch-from">Starts from</label><p-select inputId="branch-from" name="from" appendTo="body" [options]="names()" [ngModel]="from()" (ngModelChange)="from.set($event)" /></div>
        <div class="line end"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="asking.set(false)" /><p-button type="submit" label="Create" [disabled]="!name() || code.nameProblem(name()) !== null" /></div>
      </form>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
      .name { display: grid; gap: 0.25rem; }
      .name > a { justify-self: start; overflow-wrap: anywhere; }
      .apart { display: flex; gap: 1rem; font-variant-numeric: tabular-nums; }
      .apart span { width: 5.75rem; white-space: nowrap; }
      .pull { display: flex; justify-content: flex-end; width: 7.5rem; }
      @media (max-width: 48rem) { .rows > li { flex-wrap: wrap; gap: 0.5rem; } .rows .name { flex-basis: 100%; } .apart { flex: 1; } .apart span, .pull { width: auto; } }
      @media (max-width: 40rem) { h2 { flex-basis: 100%; } p-iconfield { flex: 1; } p-iconfield input { width: 100%; } }
    `,
  ],
})
export class BranchesPage {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  private readonly pulls = inject(Pulls);
  private readonly runs = inject(Runs);
  protected readonly status = statusOf;
  protected readonly query = signal('');
  protected readonly asking = linkedSignal(() => this.repo.place().section === 'new');
  protected readonly name = linkedSignal(() => (this.asking(), ''));
  protected readonly from = linkedSignal(() => this.code.main());
  protected readonly names = computed(() => this.code.branches().map(({ name }) => name));
  protected readonly groups = computed(() => {
    const main = this.code.main();
    const all = this.code
      .branches()
      .filter(({ name }) => name.toLowerCase().includes(this.query().trim().toLowerCase()))
      .map(({ name, head }) => ({ name, main: name === main, last: this.code.log().get(head)!, run: this.runs.of(head), pull: this.pulls.ofBranch(name), ...this.code.compare(main, name) }))
      .sort((a, b) => b.last.at.localeCompare(a.last.at));
    return [
      { name: 'Main', branches: all.filter((own) => own.main) },
      { name: 'Yours', branches: all.filter((own) => !own.main && own.last.author === ME) },
      { name: 'From others', branches: all.filter((own) => !own.main && own.last.author !== ME) },
    ].filter(({ branches }) => branches.length);
  });

  protected create(): void {
    const name = this.name();
    if (!name || this.code.nameProblem(name)) return;
    this.code.createBranch(name, this.from());
    this.asking.set(false);
    this.repo.go({ tab: 'code', ref: name });
    this.repo.say(`Branch ${name} is made from ${this.from()}`);
  }
}
