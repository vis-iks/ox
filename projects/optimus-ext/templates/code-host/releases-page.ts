import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { Editor } from './editor';
import { LOOK } from './look';
import type { Release } from './model';
import { Face, Go } from './parts';
import { Repo } from './repo';
import { TextView } from './text';
import { escapeHtml } from './text-tools';

/** The versions that went out, and a form for the next one. */
@Component({
  selector: 'ox-code-host-releases',
  imports: [Button, Checkbox, Editor, Face, FormsModule, Go, InputText, OxTimeAgo, Select, Tag, TextView],
  template: `
    <div class="line"><h2 class="grow">{{ writing() ? 'New release' : 'Releases' }}</h2>@if (!writing()) { <p-button icon="pi pi-plus" label="New release" (onClick)="writing.set(true)" /> }</div>
    @if (writing()) {
      <div class="stack form">
        <div class="pair">
          <div class="field"><label for="tag">Tag</label><input pInputText id="tag" autocomplete="off" [placeholder]="next()" [ngModel]="tag()" (ngModelChange)="tag.set($event.trim())" />@if (tag() && code.nameProblem(tag()); as problem) { <span class="small bad">{{ problem }}</span> }</div>
          <div class="field"><label for="target">Of branch</label><p-select inputId="target" appendTo="body" [options]="branches()" [ngModel]="target()" (ngModelChange)="target.set($event)" /></div>
        </div>
        <div class="field"><label for="release-title">Title</label><input pInputText id="release-title" autocomplete="off" [ngModel]="title()" (ngModelChange)="title.set($event)" /></div>
        <div class="stack tight">
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-list" label="Fill in what changed" (onClick)="fill()" />
          @for (round of [{ id: rounds() }]; track round.id) {
            <ox-code-host-editor closable optional send="Publish" key="release" label="What is new" placeholder="What is new in this version?" [busy]="busy() || !tag() || code.nameProblem(tag()) !== null" (sent)="publish($event)" (left)="writing.set(false)">
              <span class="line small"><p-checkbox [binary]="true" inputId="early" [ngModel]="early()" (ngModelChange)="early.set($event)" /><label for="early">Not ready for everyone</label></span>
            </ox-code-host-editor>
          }
        </div>
      </div>
    } @else {
      @for (release of code.releases(); track release.tag) {
        <article class="release">
          <div class="side small muted">
            <ox-time-ago [at]="release.at" />
            <span class="line"><ox-code-host-face size="small" [id]="release.author" />{{ repo.person(release.author).name }}</span>
            <a class="link" [oxGo]="{ tab: 'code', ref: release.tag }"><i class="pi pi-tag" aria-hidden="true"></i> {{ release.tag }}</a>
            <a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: release.sha }"><i class="pi pi-history" aria-hidden="true"></i> <code>{{ release.sha.slice(0, 7) }}</code></a>
          </div>
          <div class="box">
            <header><h3 class="grow">{{ release.title }}</h3>
              @if (release.early) { <p-tag severity="warn" value="Early" /> } @else if (release === latest()) { <p-tag severity="success" value="Latest" /> }
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + release.tag" title="Delete" (onClick)="code.removeRelease(release.tag)" />
            </header>
            <ox-code-host-text [html]="release.html" />
            <footer class="small"><button type="button" class="file" (click)="download(release)"><i class="pi pi-download" aria-hidden="true"></i> {{ repo.name() }}-{{ release.tag }}.txt</button><span class="muted">All files in one</span></footer>
          </div>
        </article>
      }
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
      .release { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 1.5rem; }
      .side { display: grid; align-content: start; gap: 0.625rem; padding-top: 0.75rem; }
      .box ox-code-host-text { padding: 1rem 1.25rem; }
      footer { display: flex; justify-content: space-between; gap: 1rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--p-content-border-color); }
      .file { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
      .file:hover { text-decoration: underline; }
      .form { max-width: 48rem; }
      .form p-button { justify-self: start; }
      .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
      @media (max-width: 48rem) { .release { grid-template-columns: minmax(0, 1fr); gap: 0.5rem; } .side { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; } }
    `,
  ],
})
export class ReleasesPage {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  protected readonly writing = linkedSignal(() => this.repo.place().section === 'new');
  protected readonly tag = signal('');
  protected readonly title = signal('');
  protected readonly early = signal(false);
  protected readonly busy = signal(false);
  protected readonly rounds = signal(0);
  protected readonly target = linkedSignal(() => this.code.main());
  protected readonly branches = computed(() => this.code.branches().map(({ name }) => name));
  protected readonly latest = computed(() => this.code.releases().find((release) => !release.early));
  /** The next small version after the last one. */
  protected readonly next = computed(() => {
    const [major, minor] = (this.code.releases()[0]?.tag ?? 'v0.0.0').replace('v', '').split('.').map(Number);
    return `v${major}.${minor + 1}.0`;
  });

  /** The commits since the last release, as a list to change. */
  protected fill(): void {
    const last = this.latest();
    const commits = last ? this.code.compare(last.tag, this.target()).commits : this.code.commits(this.target());
    if (!this.tag()) this.tag.set(this.next());
    this.repo.drafts.set('release', `<h3>New</h3><ul>${[...commits].reverse().map(({ message }) => `<li><p>${escapeHtml(message)}</p></li>`).join('')}</ul>`);
    this.rounds.update((round) => round + 1);
  }
  protected async publish(html: string): Promise<void> {
    this.busy.set(true);
    await this.repo.wait(600);
    this.busy.set(false);
    const tag = this.tag();
    this.code.release({ tag, title: this.title().trim() || tag, html, early: this.early() }, this.target());
    this.writing.set(false);
    this.tag.set('');
    this.title.set('');
    this.repo.say(`${tag} is on its way`);
  }
  protected download(release: Release): void {
    const text = [...this.code.filesOf(release.sha)].map(([path, own]) => `=== ${path}\n${own}`).join('\n');
    const address = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    Object.assign(document.createElement('a'), { href: address, download: `${this.repo.name()}-${release.tag}.txt` }).click();
    setTimeout(() => URL.revokeObjectURL(address), 10_000);
  }
}
