import { Component, computed, inject, input } from '@angular/core';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { historyOf } from './git';
import { LOOK } from './look';
import { markdownToHtml } from './markdown';
import { Face, Go, RunIcon } from './parts';
import { Repo } from './repo';
import { Runs, statusOf } from './runs';
import { TextView } from './text';
import { count } from './text-tools';

/** One folder: its last commit, what is in it, and its readme. */
@Component({
  selector: 'ox-code-host-folder',
  imports: [Face, Go, OxTimeAgo, RunIcon, TextView],
  template: `
    <section class="box" aria-label="Files">
      @if (last(); as last) {
        <header>
          <ox-code-host-face size="small" [id]="last.author" />
          <span class="grow cut"><span class="strong who">{{ repo.person(last.author).name }}</span>&ngsp;<a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: last.sha }" [title]="last.message">{{ last.message }}</a></span>
          @if (run(); as run) { <a class="link state" [oxGo]="{ tab: 'runs', run: run.id }"><ox-code-host-run-icon [status]="status(run)" /></a> }
          <span class="muted small wide"><code>{{ last.sha.slice(0, 7) }}</code> · <ox-time-ago [at]="last.at" /></span>
          <a class="link small nowrap" [oxGo]="{ tab: 'code', view: 'commits', ref: code.ref(), path: path() || undefined }"><i class="pi pi-history" aria-hidden="true"></i> {{ words(commits().length, 'commit') }}</a>
        </header>
      }
      <ul class="rows">
        @if (path()) { <li><i class="pi pi-folder muted" aria-hidden="true"></i><a class="link" aria-label="One folder up" [oxGo]="{ tab: 'code', ref: repo.place().ref, path: up() }">..</a></li> }
        @for (item of items(); track item.path) {
          <li>
            <i class="muted" [class]="item.folder ? 'pi pi-folder' : 'pi pi-file'" aria-hidden="true"></i>
            <a class="link name cut" [oxGo]="{ tab: 'code', ref: repo.place().ref, path: item.path }">{{ item.name }}</a>
            <a class="link muted small grow cut wide" [oxGo]="{ tab: 'code', view: 'commit', sha: item.last.sha }" [title]="item.last.message">{{ item.last.message }}</a>
            <ox-time-ago class="muted small" [at]="item.last.at" />
          </li>
        }
      </ul>
    </section>
    @if (readme(); as readme) {
      <section class="box" [attr.aria-label]="readme.path">
        <header><i class="pi pi-book muted" aria-hidden="true"></i><a class="link strong grow" [oxGo]="{ tab: 'code', ref: repo.place().ref, path: readme.path }">{{ readme.path }}</a></header>
        <ox-code-host-text class="readme" [html]="readme.html" />
      </section>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.5rem; }
      .rows > li { padding-block: 0.5rem; }
      .rows .name { flex: 0 0 14rem; }
      .rows ox-time-ago { width: 7.5rem; text-align: end; }
      .state { display: inline-flex; }
      .nowrap { white-space: nowrap; }
      .readme { padding: 1.5rem 2rem 2rem; }
      @media (max-width: 48rem) {
        .wide { display: none; }
        .rows .name { flex: 1 1 0; }
        .readme { padding: 1rem; }
        .who { display: none; }
      }
    `,
  ],
})
export class Folder {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  private readonly runs = inject(Runs);
  readonly path = input('');
  protected readonly words = count;
  protected readonly status = statusOf;
  protected readonly commits = computed(() => this.code.commits(this.code.ref(), this.path() || undefined));
  protected readonly last = computed(() => this.commits()[0]);
  protected readonly run = computed(() => this.runs.of(this.last().sha));
  protected readonly up = computed(() => this.path().split('/').slice(0, -1).join('/') || undefined);
  protected readonly items = computed(() => {
    const inside = this.path() ? `${this.path()}/` : '';
    const names = [...new Set([...this.code.files().keys()].filter((own) => own.startsWith(inside)).map((own) => own.slice(inside.length).split('/')[0]))];
    const head = this.code.head(this.code.ref());
    return names
      .map((name) => ({ name, path: inside + name, folder: !this.code.files().has(inside + name), last: historyOf(this.code.log(), head, inside + name)[0] }))
      .sort((a, b) => Number(b.folder) - Number(a.folder) || a.name.localeCompare(b.name));
  });
  protected readonly readme = computed(() => {
    const path = `${this.path() ? `${this.path()}/` : ''}README.md`;
    const text = this.code.files().get(path);
    return text === undefined ? null : { path, html: markdownToHtml(text) };
  });
}
