import { Component, ElementRef, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { type DiffMode, OxDiff, anchorKey } from 'optimus-ext/diff';
import { FileTree } from './file-tree';
import type { FileChange } from './git';
import { LineComment } from './line-comment';
import { LOOK } from './look';
import type { Anchor, Topic } from './model';
import { Pulls } from './pulls';
import { count } from './text-tools';
import { ThreadView } from './thread';

const NEW = { added: { text: 'New', severity: 'success' }, removed: { text: 'Deleted', severity: 'danger' } } as const;

/** Changed files under each other, with a tree beside them. In a pull request you can tick them off and comment on a line. */
@Component({
  selector: 'ox-code-host-changed-files',
  imports: [Button, Checkbox, FileTree, FormsModule, LineComment, OxDiff, ProgressBar, SelectButton, Tag, ThreadView],
  template: `
    <div class="line wrap bar">
      <span class="grow"><span class="strong">{{ words(files().length, 'file') }}</span>&ngsp;<span class="small"><span class="good">+{{ added() }}</span>&ngsp;<span class="bad">-{{ removed() }}</span></span></span>
      @if (pull()) {
        <span class="line small muted read">{{ viewed().size }} of {{ files().length }} viewed <p-progressbar [value]="files().length ? (viewed().size / files().length) * 100 : 0" [showValue]="false" aria-label="Files viewed" /></span>
      }
      <p-selectbutton class="wide" size="small" ariaLabel="How to show changes" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="modes" [ngModel]="mode()" (ngModelChange)="mode.set($event)" />
      <ng-content />
    </div>
    <div class="columns" [class.alone]="files().length < 2">
      @if (files().length > 1) { <ox-code-host-tree class="side" label="Changed files" [all]="true" [files]="tree()" [path]="at()" (activated)="show($event)" /> }
      <div class="stack">
        @for (file of files(); track file.path) {
          @let closed = folded().has(file.path);
          <article class="box" [attr.data-path]="file.path" [attr.aria-label]="file.path">
            <header [class.closed]="closed">
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="closed ? 'pi pi-chevron-right' : 'pi pi-chevron-down'" [ariaLabel]="(closed ? 'Unfold ' : 'Fold ') + file.path" (onClick)="fold(file.path, !closed)" />
              <code class="grow">{{ file.path }}</code>
              @if (file.status !== 'changed') { <p-tag [severity]="fresh[file.status].severity" [value]="fresh[file.status].text" /> }
              <span class="small nowrap"><span class="good">+{{ file.added }}</span>&ngsp;<span class="bad">-{{ file.removed }}</span></span>
              @if (pull(); as pull) {
                <span class="line small"><p-checkbox [binary]="true" [inputId]="'viewed-' + file.path" [ngModel]="viewed().has(file.path)" (ngModelChange)="tick(pull, file.path, $event)" /><label [for]="'viewed-' + file.path">Viewed</label></span>
              }
            </header>
            @if (!closed) {
              <ox-diff flush [showBar]="false" [mode]="mode()" [oldText]="file.oldText" [newText]="file.newText" [commentable]="open()" [annotated]="anchors()[file.path] ?? none" [ariaLabel]="'Changes to ' + file.path" (onLineComment)="writing.set({ path: file.path, side: $event.side, line: $event.line })">
                <ng-template #lineAfter let-anchor>
                  <div class="talk">
                    @for (thread of threadsAt(file.path, anchor); track thread.id) { <ox-code-host-thread [number]="pull()!.number" [thread]="thread" /> }
                    @if (isWriting(file.path, anchor)) { <ox-code-host-line-comment [number]="pull()!.number" [path]="file.path" [anchor]="anchor" (left)="writing.set(null)" /> }
                  </div>
                </ng-template>
              </ox-diff>
            }
          </article>
        }
      </div>
    </div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      .read p-progressbar { width: 6rem; --p-progressbar-height: 0.375rem; }
      .columns { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: 1.5rem; }
      .columns.alone { grid-template-columns: minmax(0, 1fr); }
      .side { position: sticky; top: 0; align-self: start; max-height: 100vh; overflow: auto; }
      .box { scroll-margin-top: 1rem; }
      .box > header { padding-inline: 0.5rem 1rem; }
      header.closed { border-bottom: 0; }
      .nowrap { white-space: nowrap; }
      .talk { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; padding: 0.75rem 1rem; font-family: var(--p-font-family, inherit); white-space: normal; }
      @media (max-width: 60rem) { .columns { grid-template-columns: minmax(0, 1fr); } .side, .wide { display: none; } }
      @media (max-width: 40rem) { .box > header { flex-wrap: wrap; } .box > header code { flex-basis: calc(100% - 4rem); } .box > header > :last-child { margin-inline-start: auto; } .box > header > code + * { margin-inline-start: 0.5rem; } }
    `,
  ],
})
export class ChangedFiles {
  private readonly pulls = inject(Pulls);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly files = input.required<readonly FileChange[]>();
  /** What the changes are of; another one starts with everything unfolded. */
  readonly key = input('');
  /** The pull request they are of: with threads, and files to tick off. */
  readonly pull = input<Topic>();

  protected readonly words = count;
  protected readonly fresh = NEW;
  protected readonly none: readonly Anchor[] = [];
  protected readonly modes: { label: string; value: DiffMode }[] = [{ label: 'One column', value: 'unified' }, { label: 'Side by side', value: 'split' }];
  protected readonly mode = signal<DiffMode>('unified');
  protected readonly at = linkedSignal({ source: this.key, computation: (): string | undefined => undefined });
  protected readonly open = computed(() => this.pull()?.state === 'open' && !this.pull()!.locked);
  protected readonly added = computed(() => this.files().reduce((sum, file) => sum + file.added, 0));
  protected readonly removed = computed(() => this.files().reduce((sum, file) => sum + file.removed, 0));
  protected readonly viewed = computed(() => new Set((this.pull() ? (this.pulls.viewed().get(this.pull()!.number) ?? []) : []).filter((path) => this.files().some((file) => file.path === path))));
  protected readonly folded = linkedSignal<string, ReadonlySet<string>>({ source: this.key, computation: () => this.viewed() });
  protected readonly writing = linkedSignal<string, ({ readonly path: string } & Anchor) | null>({ source: this.key, computation: () => null });

  private readonly threads = computed(() => this.pull()?.change?.threads ?? []);
  protected readonly tree = computed(() => this.files().map(({ path, status }) => ({ path, count: this.threads().filter((thread) => thread.path === path && !thread.resolved).length || undefined, icon: status === 'added' ? 'pi pi-file-plus' : status === 'removed' ? 'pi pi-trash' : 'pi pi-file-edit' })));
  /** Per file the lines with something under them. */
  protected readonly anchors = computed(() => {
    const out: Record<string, Anchor[]> = {};
    const writing = this.writing();
    for (const { path, side, line } of [...this.threads(), ...(writing ? [writing] : [])]) {
      const own = (out[path] ??= []);
      if (!own.some((anchor) => anchorKey(anchor) === anchorKey({ side, line }))) own.push({ side, line });
    }
    return out;
  });
  protected threadsAt(path: string, anchor: Anchor) {
    return this.threads().filter((thread) => thread.path === path && anchorKey(thread) === anchorKey(anchor));
  }
  protected isWriting(path: string, anchor: Anchor): boolean {
    const own = this.writing();
    return own?.path === path && anchorKey(own) === anchorKey(anchor);
  }

  protected fold(path: string, on: boolean): void {
    this.folded.update((all) => new Set(on ? [...all, path] : [...all].filter((own) => own !== path)));
  }
  protected tick(pull: Topic, path: string, on: boolean): void {
    this.pulls.tick(pull.number, path, on);
    this.fold(path, on);
  }
  protected show(path: string): void {
    if (!this.files().some((file) => file.path === path)) return;
    this.at.set(path);
    this.element.nativeElement.querySelector(`[data-path="${CSS.escape(path)}"]`)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  }
}
