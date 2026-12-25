import { Component, ElementRef, Injector, afterNextRender, computed, inject, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { About } from './about';
import { BranchesPage } from './branches-page';
import { Code } from './code';
import { CodeBar } from './code-bar';
import { CommitPage } from './commit-page';
import { CommitsPage } from './commits-page';
import { FileEditor } from './file-editor';
import { FileTree } from './file-tree';
import { FileView } from './file';
import { Folder } from './folder';
import { LOOK } from './look';
import { Go } from './parts';
import { Pulls } from './pulls';
import { ReleasesPage } from './releases-page';
import { Repo } from './repo';
import { count } from './text-tools';

/** Everything under "Code": the files, and the commits, branches and releases behind them. */
@Component({
  selector: 'ox-code-host-code',
  imports: [About, BranchesPage, Button, CodeBar, CommitPage, CommitsPage, FileEditor, FileTree, FileView, Folder, Go, OxCopyField, OxEmptyState, OxFocusBack, OxTimeAgo, Popover, ReleasesPage],
  template: `
    @let own = place();
    @switch (own.view) {
      @case ('commits') { <ox-code-host-commits-page /> }
      @case ('commit') { <ox-code-host-commit [sha]="own.sha!" /> }
      @case ('branches') { <ox-code-host-branches /> }
      @case ('releases') { <ox-code-host-releases /> }
      @case ('edit') { <ox-code-host-file-editor /> }
      @default {
        @for (branch of fresh(); track branch.name) {
          <div class="box line wrap hint"><i class="pi pi-share-alt muted" aria-hidden="true"></i><span class="grow"><span class="strong">{{ branch.name }}</span> has new commits, <ox-time-ago class="muted" [at]="branch.at" /></span><p-button size="small" severity="secondary" [outlined]="true" label="Compare and open a pull request" (onClick)="repo.go({ tab: 'pulls', view: 'new', from: branch.name })" /></div>
        }
        <ox-code-host-bar [path]="own.path ?? ''">
          <p-button size="small" icon="pi pi-download" label="Clone" (onClick)="clone.toggle($event)" />
          <p-popover #clone ariaLabel="Clone">
            <div class="clone"><span class="strong">Clone</span><ox-copy-field ariaLabel="Address" [value]="'git@code.example.org:' + repo.owner + '/' + repo.name() + '.git'" /><ox-copy-field ariaLabel="Command" [value]="'git clone https://code.example.org/' + repo.owner + '/' + repo.name() + '.git'" /></div>
          </p-popover>
        </ox-code-host-bar>
        <div class="line small links">
          <a class="link" [oxGo]="{ tab: 'code', view: 'commits', ref: own.ref, path: own.path }"><i class="pi pi-history muted" aria-hidden="true"></i> Commits</a>
          <a class="link" [oxGo]="{ tab: 'code', view: 'branches' }"><i class="pi pi-share-alt muted" aria-hidden="true"></i> {{ words(code.branches().length, 'branch', 'branches') }}</a>
          <a class="link" [oxGo]="{ tab: 'code', view: 'releases' }"><i class="pi pi-tag muted" aria-hidden="true"></i> {{ words(code.releases().length, 'release') }}</a>
          @if (apart(); as apart) { <span class="muted grow apart">{{ apart }}</span> }
        </div>
        @if (!code.head(code.ref())) {
          <ox-empty-state kind="empty" title="This branch is gone" actionLabel="Go to the main branch" (onAction)="repo.go({ tab: 'code' })" />
        } @else if (own.path) {
          <div class="columns">
            <ox-code-host-tree class="tree" [files]="files()" [path]="own.path" (activated)="open($event)" />
            @if (isFolder()) { <ox-code-host-folder [path]="own.path" /> } @else { <ox-code-host-file tabindex="-1" [path]="own.path" /> }
          </div>
        } @else {
          <div class="home"><ox-code-host-folder /><ox-code-host-about /></div>
        }
      }
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      .links { gap: 1.25rem; flex-wrap: wrap; }
      .apart { text-align: end; }
      .home { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; gap: 2rem; }
      .columns { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 1.5rem; }
      ox-code-host-file { outline: none; }
      .hint { padding: 0.625rem 1rem; }
      .clone { display: grid; gap: 0.75rem; width: min(24rem, 80vw); }
      @media (max-width: 64rem) { .home, .columns { grid-template-columns: minmax(0, 1fr); } .tree { display: none; } }
      @media (max-width: 40rem) { .apart { flex-basis: 100%; text-align: start; } }
    `,
  ],
})
export class CodePage {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  private readonly pulls = inject(Pulls);
  private readonly injector = inject(Injector);
  protected readonly place = this.repo.place;
  protected readonly words = count;
  protected readonly files = computed(() => [...this.code.files().keys()].map((path) => ({ path })));
  private readonly file = viewChild(FileView, { read: ElementRef });
  protected readonly isFolder = computed(() => [...this.code.files().keys()].some((path) => path.startsWith(`${this.place().path}/`)));
  /** From the tree you go on in the file, so its keys work; a folder keeps you in the tree. */
  protected open(path: string): void {
    this.repo.go({ tab: 'code', ref: this.place().ref, path });
    afterNextRender(() => this.file()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }
  /** How far this branch is from the main one. */
  protected readonly apart = computed(() => {
    const [ref, main] = [this.code.ref(), this.code.main()];
    if (ref === main || !this.code.isBranch(ref)) return '';
    const { ahead, behind } = this.code.compare(main, ref);
    return ahead || behind ? `${[ahead ? `${count(ahead, 'commit')} ahead of` : '', behind ? `${behind} behind` : ''].filter(Boolean).join(', ')} ${main}` : `The same as ${main}`;
  });
  /** Branches somebody pushed to in the last two days, without a pull request. */
  protected readonly fresh = computed(() => {
    if (this.place().path) return [];
    const main = this.code.main();
    return this.code
      .branches()
      .map(({ name, head }) => ({ name, at: this.code.log().get(head)!.at }))
      .filter(({ name, at }) => name !== main && Date.now() - Date.parse(at) < 48 * 3_600_000 && !this.pulls.ofBranch(name) && this.code.compare(main, name).ahead > 0)
      .slice(0, 2);
  });
}
