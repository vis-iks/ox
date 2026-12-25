import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { CommitList } from './commit-list';
import { Lines } from './lines';
import { LOOK } from './look';
import { markdownToHtml } from './markdown';
import { Face, Go, linkTo } from './parts';
import { Repo } from './repo';
import { TextView } from './text';
import { copyText, count, sizeOf } from './text-tools';

type Mode = 'read' | 'code' | 'blame' | 'history';

/** One file: as text, as a page when it is Markdown, with who wrote each line, or with its history. */
@Component({
  selector: 'ox-code-host-file',
  imports: [Button, CommitList, Face, FormsModule, Go, Lines, Menu, OxEmptyState, OxTimeAgo, SelectButton, TextView],
  template: `
    @if (text() === undefined) {
      <ox-empty-state kind="empty" icon="pi pi-file" title="This file is not here" [text]="path() + ' is not on ' + code.ref() + '.'" actionLabel="Show all files" (onAction)="repo.go({ tab: 'code', ref: repo.place().ref })" />
    } @else {
      @if (last(); as last) {
        <div class="line small last">
          <ox-code-host-face size="small" [id]="last.author" />
          <span class="grow cut"><span class="strong">{{ repo.person(last.author).name }}</span>&ngsp;<a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: last.sha }">{{ last.message }}</a></span>
          <ox-time-ago class="muted" [at]="last.at" />
        </div>
      }
      <section class="box" [attr.aria-label]="path()">
        <header class="wrap">
          <p-selectbutton size="small" ariaLabel="How to show it" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="modes()" [ngModel]="mode()" (ngModelChange)="show($event)" />
          <span class="muted small grow facts">{{ facts() }}</span>
          <span class="line buttons">
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-copy" ariaLabel="Copy the whole file" title="Copy the whole file" (onClick)="copy(text()!, 'The file is copied')" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-external-link" ariaLabel="Open as plain text" title="Open as plain text" (onClick)="raw(false)" />
            @if (code.isBranch(code.ref())) {
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" ariaLabel="Edit this file" title="Edit this file (e)" (onClick)="repo.go({ tab: 'code', view: 'edit', ref: repo.place().ref, path: path() })" />
            }
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More for this file" (onClick)="menu.toggle($event)" />
            <p-menu #menu [popup]="true" appendTo="body" [model]="more()" />
          </span>
        </header>
        @switch (mode()) {
          @case ('read') { <ox-code-host-text class="page" [html]="html()" [folder]="folder()" /> }
          @case ('history') { <ox-code-host-commits class="page" [commits]="history()" /> }
          @default { <ox-code-host-lines [path]="path()" [text]="text()!" [blamed]="mode() === 'blame'" /> }
        }
      </section>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; }
      .last { min-height: 2rem; }
      .buttons { gap: 0; }
      .page { padding: 1.5rem 2rem 2rem; }
      @media (max-width: 48rem) { .page { padding: 1rem; } p-selectbutton { flex-basis: 100%; } .wrap > .facts.grow:not(:empty) { min-width: 0; } }
    `,
  ],
})
export class FileView {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  readonly path = input.required<string>();
  protected readonly text = computed(() => this.code.files().get(this.path()));
  private readonly isPage = computed(() => this.path().endsWith('.md'));
  private readonly plain = linkedSignal({ source: this.path, computation: () => false });
  protected readonly mode = computed<Mode>(() => {
    const { view, lines } = this.repo.place();
    return view === 'blame' || view === 'history' ? view : this.isPage() && !this.plain() && !lines ? 'read' : 'code';
  });
  protected readonly modes = computed(() => [...(this.isPage() ? [{ label: 'Read', value: 'read' }] : []), { label: 'Code', value: 'code' }, { label: 'Blame', value: 'blame' }, { label: 'History', value: 'history' }]);
  protected readonly html = computed(() => markdownToHtml(this.text() ?? ''));
  protected readonly folder = computed(() => this.path().split('/').slice(0, -1).map((part) => `${part}/`).join(''));
  protected readonly history = computed(() => this.code.commits(this.code.ref(), this.path()));
  protected readonly last = computed(() => this.history()[0]);
  protected readonly facts = computed(() => `${count(this.text()!.split('\n').length - 1, 'line')} · ${sizeOf(this.text()!)}`);
  protected readonly more = computed(() => [
    { label: 'Copy path', icon: 'pi pi-copy', command: () => void this.copy(this.path(), 'The path is copied') },
    { label: 'Copy link', icon: 'pi pi-link', command: () => void this.copy(linkTo(this.repo, this.repo.place()), 'The link is copied') },
    { label: 'Download', icon: 'pi pi-download', command: () => this.raw(true) },
    ...(this.code.isBranch(this.code.ref()) ? [{ separator: true }, { label: 'Delete file', icon: 'pi pi-trash', command: () => this.remove() }] : []),
  ]);

  protected show(mode: Mode): void {
    this.plain.set(mode === 'code');
    const { lines, ...place } = this.repo.place();
    this.repo.go({ ...place, view: mode === 'blame' || mode === 'history' ? mode : undefined, lines: mode === 'read' || mode === 'history' ? undefined : lines });
  }
  protected async copy(text: string, said: string): Promise<void> {
    this.repo.say((await copyText(text)) ? said : 'Your browser does not let this page copy');
  }
  /** The file itself, in a new tab or as a download. */
  protected raw(download: boolean): void {
    const address = URL.createObjectURL(new Blob([this.text()!], { type: 'text/plain' }));
    if (download) Object.assign(document.createElement('a'), { href: address, download: this.path().split('/').at(-1) }).click();
    else window.open(address, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(address), 10_000);
  }
  private remove(): void {
    const [branch, path, text] = [this.code.ref(), this.path(), this.text()!];
    this.code.commit(branch, { message: `Delete ${path.split('/').at(-1)}`, changes: { [path]: null } });
    this.repo.go({ tab: 'code', ref: this.repo.place().ref, path: this.folder().slice(0, -1) || undefined });
    this.repo.say(`${path} is deleted`, () => {
      this.code.commit(branch, { message: `Bring back ${path.split('/').at(-1)}`, changes: { [path]: text } });
      this.repo.go({ tab: 'code', ref: branch, path });
    });
  }
}
