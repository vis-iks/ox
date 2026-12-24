import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { Code } from './code';
import { Jump } from './jump-state';
import { LOOK } from './look';
import { Go } from './parts';
import { Repo } from './repo';

/** Above the files: the branch, the way to where you are, and what you can add. */
@Component({
  selector: 'ox-code-host-bar',
  imports: [Button, Go, Menu, OxItemPicker],
  template: `
    <div class="line wrap">
      <ox-item-picker class="branch" [label]="code.ref().length === 40 ? code.ref().slice(0, 7) : code.ref()" [icon]="isTag() ? 'pi pi-tag' : 'pi pi-share-alt'" creatable [items]="refs()" [selected]="[code.ref()]" (selectedChange)="pick($event[0])" (onCreate)="create($event)" />
      <nav aria-label="Path" class="trail">
        <a class="link strong" [oxGo]="{ tab: 'code', ref: place().ref }">{{ repo.name() }}</a>
        @for (part of trail(); track part.path) {
          <span class="muted">/</span>
          @if ($last) { <span class="strong" aria-current="page">{{ part.name }}</span> } @else { <a class="link" [oxGo]="{ tab: 'code', ref: place().ref, path: part.path }">{{ part.name }}</a> }
        }
      </nav>
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-search" label="Go to file" (onClick)="jump.open('files')" />
      @if (code.isBranch(code.ref())) {
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="Add file" (onClick)="menu.toggle($event)" />
        <p-menu #menu [popup]="true" appendTo="body" [model]="adds()" />
      }
      <ng-content />
    </div>
  `,
  styles: [
    LOOK,
    `
      .trail { display: flex; flex: 1 1 12rem; flex-wrap: wrap; align-items: center; gap: 0.375rem; min-width: 0; margin-inline-start: 0.25rem; }
      .trail > * { overflow-wrap: anywhere; }
      .branch { max-width: 16rem; }
    `,
  ],
})
export class CodeBar {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  protected readonly jump = inject(Jump);
  protected readonly place = this.repo.place;
  readonly path = input('');

  protected readonly refs = computed<readonly PickerItem[]>(() => [
    ...this.code.branches().map(({ name }) => ({ id: name, label: name, detail: name === this.code.main() ? 'The main branch' : undefined, icon: 'pi pi-share-alt' })),
    ...this.code.releases().map(({ tag, title }) => ({ id: tag, label: tag, detail: title, icon: 'pi pi-tag' })),
  ]);
  protected readonly isTag = computed(() => this.code.releases().some(({ tag }) => tag === this.code.ref()));
  protected readonly trail = computed(() => this.path().split('/').filter(Boolean).map((name, i, all) => ({ name, path: all.slice(0, i + 1).join('/') })));
  protected readonly adds = computed(() => {
    const files = this.code.files();
    const folder = files.has(this.path()) ? this.path().split('/').slice(0, -1).join('/') : this.path();
    return [
      { label: 'New file', icon: 'pi pi-file-plus', command: () => this.repo.go({ tab: 'code', view: 'edit', ref: this.place().ref, section: folder }) },
      { label: 'New branch', icon: 'pi pi-share-alt', command: () => this.repo.go({ tab: 'code', view: 'branches', section: 'new' }) },
    ];
  });

  /** The same file on the other branch, or the closest folder that is there. */
  protected pick(ref: string | undefined): void {
    if (!ref) return;
    const files = [...this.code.filesOf(ref).keys()];
    let path = this.path();
    while (path && !files.some((own) => own === path || own.startsWith(`${path}/`))) path = path.split('/').slice(0, -1).join('/');
    const { view } = this.place();
    this.repo.go({ tab: 'code', ref, path: path || undefined, view: view === 'edit' ? undefined : view });
  }
  protected create(name: string): void {
    const problem = this.code.nameProblem(name);
    if (problem) return this.repo.say(problem);
    const from = this.code.ref();
    this.code.createBranch(name, from);
    this.pick(name);
    this.repo.say(`Branch ${name} is made from ${from}`);
  }
}
