import { Component, ElementRef, afterRenderEffect, computed, inject, input, signal, viewChild } from '@angular/core';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Menu } from '@openng/optimus-ui/menu';
import { Button } from '@openng/optimus-ui/button';
import { Code } from './code';
import { blame } from './git';
import { highlight } from './highlight';
import { LOOK } from './look';
import { Ago, Face, Go, linkTo } from './parts';
import { Repo } from './repo';
import { copyText, escapeHtml } from './text-tools';

/** The text of a file with its numbers. Press a number to pick a line, with Shift for more; with `blame` every part says who wrote it, and when. */
@Component({
  selector: 'ox-code-host-lines',
  imports: [Ago, Button, ContextMenu, Face, Go, Menu],
  template: `
    <div class="code" role="group" [attr.aria-label]="path()" [class.blame]="blamed()">
      @for (pieces of lines(); track $index) {
        @let number = $index + 1;
        @let on = isOn(number);
        <div class="row" [class.on]="on" [class.first]="blocks()[$index]" (contextmenu)="menuAt($event, number)">
          @if (blamed()) {
            <span class="who small">
              @if (blocks()[$index]; as commit) {
                <ox-code-host-face size="small" [id]="commit.author" />
                <a class="link grow cut" [oxGo]="{ tab: 'code', view: 'commit', sha: commit.sha }" [title]="commit.message">{{ commit.message }}</a>
                <ox-code-host-ago class="muted" [at]="commit.at" />
              }
            </span>
          }
          @if (on && number === picked()![0]) {
            <p-button class="more" size="small" severity="secondary" [rounded]="true" [outlined]="true" icon="pi pi-ellipsis-h" ariaLabel="What to do with these lines" (onClick)="menu.toggle($event)" />
          }
          <button type="button" class="no" [attr.data-line]="number" [attr.aria-label]="'Line ' + number" [attr.aria-pressed]="on" (click)="pick(number, $event.shiftKey)">{{ number }}</button>
          <code>@for (piece of pieces; track $index) {<span [class]="piece.tone">{{ piece.text }}</span>}</code>
        </div>
      }
    </div>
    <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
    <p-contextmenu #context appendTo="body" [model]="items()" />
  `,
  styles: [
    LOOK,
    `
      :host { display: block; }
      .code { position: relative; padding-block: 0.5rem; overflow-x: auto; }
      .row { position: relative; display: flex; width: max-content; min-width: 100%; }
      .row.on { background: color-mix(in srgb, var(--p-primary-color) 12%, transparent); }
      .no { position: sticky; left: 0; z-index: 1; flex: none; width: 3.75rem; padding: 0 1rem 0 0.5rem; border: 0; background: var(--p-content-background); color: var(--p-text-muted-color); font: 0.8125rem/1.6 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; text-align: end; cursor: pointer; }
      .on .no { background: color-mix(in srgb, var(--p-primary-color) 12%, var(--p-content-background)); }
      .no:hover { color: var(--p-text-color); }
      .no:focus-visible { outline: 1px solid var(--p-focus-ring-color); outline-offset: -2px; }
      .row code { padding-inline-end: 1rem; font-size: 0.8125rem; line-height: 1.6; white-space: pre; tab-size: 2; overflow-wrap: normal; min-height: 1.6em; }
      .more { position: sticky; left: 0.125rem; z-index: 2; width: 0; height: 0; --p-button-sm-icon-only-width: 1.375rem; --p-button-outlined-secondary-border-color: var(--p-content-border-color); }
      .more ::ng-deep .p-button { height: 1.375rem; padding: 0; background: var(--p-content-background); }
      .who { display: flex; flex: none; align-items: center; gap: 0.5rem; box-sizing: border-box; width: 22rem; max-height: 1.3rem; padding-inline: 1rem 0.5rem; border-inline-end: 1px solid var(--p-content-border-color); }
      .who { --p-avatar-width: 1.125rem; --p-avatar-height: 1.125rem; }
      .blame .row.first:not(:first-child)::before { position: absolute; inset: 0 0 auto; border-top: 1px solid var(--p-content-border-color); content: ''; }
      .keyword { color: color-mix(in srgb, var(--p-violet-500), var(--p-text-color) 30%); }
      .string { color: color-mix(in srgb, var(--p-emerald-500), var(--p-text-color) 35%); }
      .number { color: color-mix(in srgb, var(--p-orange-500), var(--p-text-color) 25%); }
      .name { color: color-mix(in srgb, var(--p-sky-500), var(--p-text-color) 30%); }
      .comment { color: var(--p-text-muted-color); font-style: italic; }
      @media (max-width: 48rem) { .who { width: 9rem; padding-inline-start: 0.5rem; } .who ox-code-host-ago { display: none; } .no { width: 2.75rem; padding-inline-end: 0.625rem; } }
    `,
  ],
})
export class Lines {
  private readonly repo = inject(Repo);
  private readonly code = inject(Code);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly context = viewChild.required<ContextMenu>('context');
  readonly path = input.required<string>();
  readonly text = input.required<string>();
  readonly blamed = input(false);
  /** Where a Shift press counts from. */
  private readonly from = signal(0);
  protected readonly lines = computed(() => highlight(this.text(), this.path()));
  protected readonly picked = computed(() => this.repo.place().lines);
  /** Per line the commit it is from, only where that changes. */
  protected readonly blocks = computed(() => (this.blamed() ? blame(this.code.log(), this.code.head(this.code.ref()), this.path()) : []).map((commit, i, all) => (commit === all[i - 1] ? null : commit)));

  constructor() {
    // A link to a line opens there.
    let shown = '';
    afterRenderEffect(() => {
      const [line] = this.picked() ?? [];
      const key = this.path();
      if (line && shown !== key && line > 20) this.element.nativeElement.querySelector(`[data-line="${line}"]`)?.scrollIntoView?.({ block: 'center' });
      shown = key;
    });
  }

  protected isOn(line: number): boolean {
    const own = this.picked();
    return !!own && line >= own[0] && line <= own[1];
  }
  protected pick(line: number, more: boolean): void {
    const now = this.picked();
    const { lines: _, ...place } = this.repo.place();
    if (!more || !now) this.from.set(line);
    const start = this.from() || line;
    const off = !more && now?.[0] === line && now[1] === line;
    this.repo.go(off ? place : { ...place, lines: [Math.min(start, line), Math.max(start, line)] });
  }
  protected menuAt(event: MouseEvent, line: number): void {
    if (!this.isOn(line)) this.pick(line, false);
    this.context().show(event);
    event.preventDefault();
    event.stopPropagation();
  }

  protected readonly items = computed(() => {
    const [from, to] = this.picked() ?? [1, 1];
    const text = this.text().split('\n').slice(from - 1, to).join('\n');
    const link = linkTo(this.repo, { ...this.repo.place(), ref: this.code.ref() });
    const copy = async (what: string, said: string) => this.repo.say((await copyText(what)) ? said : 'Your browser does not let this page copy');
    return [
      { label: from === to ? 'Copy line' : 'Copy lines', icon: 'pi pi-copy', command: () => void copy(text, 'Copied') },
      { label: 'Copy link', icon: 'pi pi-link', command: () => void copy(link, 'The link is copied') },
      { separator: true },
      this.blamed() ? { label: 'Show the code', icon: 'pi pi-code', command: () => this.repo.go({ ...this.repo.place(), view: undefined }) } : { label: 'Who wrote this', icon: 'pi pi-users', command: () => this.repo.go({ ...this.repo.place(), view: 'blame' }) },
      {
        label: 'Open an issue about this',
        icon: 'pi pi-circle',
        command: () => {
          this.repo.drafts.set('new-issue', `<p><a href="${link}">${escapeHtml(this.path())}, line ${from}${from === to ? '' : ` to ${to}`}</a></p><pre><code>${escapeHtml(text)}</code></pre><p></p>`);
          this.repo.go({ tab: 'issues', view: 'new' });
        },
      },
    ];
  });
}
