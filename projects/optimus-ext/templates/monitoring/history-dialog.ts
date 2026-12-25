import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { OxDiff } from 'optimus-ext/diff';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Boards } from './boards';
import { ChangeList } from './change-list';
import { changesBetween } from './changes';
import { Current } from './current';
import { Desk } from './desk';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Face } from './parts';

/** Every version of a dashboard: who saved it, what was different, and the way back to it. */
@Component({
  selector: 'ox-monitoring-history',
  imports: [Button, ChangeList, DIALOG, Face, FormsModule, OxDiff, OxTimeAgo, SelectButton, Tag],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Versions of ' + (current.saved()?.title ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(60rem, calc(100vw - 2rem))' }" [visible]="current.history()" (visibleChange)="current.history.set($event)">
      @if (current.history() && picked(); as own) {
        <div class="sides">
          <ul class="versions" aria-label="Versions">
            @for (one of all(); track one.id) {
              <li><button type="button" [class.active]="one.id === own.id" [attr.aria-current]="one.id === own.id" (click)="chosen.set(one.id)">
                <ox-monitoring-face size="small" [id]="one.by" />
                <span class="text"><span class="cut strong">{{ one.note || 'Without a note' }}</span><span class="small by">{{ desk.member(one.by).name }}, <ox-time-ago [at]="one.at" /></span></span>
                @if ($first) { <p-tag severity="success" value="Now" /> }
              </button></li>
            }
          </ul>
          <section class="what" aria-label="What was different">
            <div class="line wrap"><h3 class="grow">{{ before() ? 'What changed with it' : 'This is where it began' }}</h3>@if (before()) { <p-selectbutton size="small" [options]="ways" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="How to show it" [(ngModel)]="way" /> }</div>
            @if (before(); as was) {
              @if (way() === 'words') { <ox-monitoring-changes class="box" [changes]="changes()" /> }
              @else { <ox-diff [oldText]="textOf(was.board)" [newText]="textOf(own.board)" oldLabel="Before" newLabel="This version" /> }
            } @else { <p class="muted">{{ own.note }}</p> }
            @if (own.id !== all()[0].id) {
              <h3>Going back to it</h3>
              <ox-monitoring-changes class="box" [changes]="back()" />
              @if (desk.edits()) { <div><p-button icon="pi pi-history" label="Go back to this version" [disabled]="current.dirty()" (onClick)="restore(own.id)" /></div>@if (current.dirty()) { <p class="small muted">Save or throw away your changes first.</p> } }
            }
          </section>
        </div>
      }
    </p-dialog>
  `,
  styles: [LOOK, `
    .sides { display: grid; grid-template-columns: 18rem minmax(0, 1fr); gap: 1.25rem; }
    .versions { display: grid; align-content: start; gap: 0.125rem; }
    .versions button { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.625rem; width: 100%; padding: 0.5rem 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; outline-color: transparent; }
    .versions button:hover { background: var(--p-content-hover-background); }
    .versions button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); box-shadow: var(--p-focus-ring-shadow); }
    .versions .active, .versions .active:hover { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .versions .text { display: grid; min-width: 0; }
    .versions .strong { font-weight: 500; }
    .by { opacity: 0.8; }
    .what { display: grid; align-content: start; gap: 0.75rem; min-width: 0; }
    @media (max-width: 48rem) { .sides { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class HistoryDialog {
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  private readonly boards = inject(Boards);
  protected readonly ways = [{ id: 'words', name: 'In words' }, { id: 'text', name: 'Line by line' }];
  protected readonly way = linkedSignal(() => (this.current.history(), 'words'));
  protected readonly all = computed(() => this.boards.versions()[this.current.id() ?? ''] ?? []);
  protected readonly chosen = linkedSignal(() => (this.current.history() ? (this.all()[0]?.id ?? null) : null));
  protected readonly picked = computed(() => this.all().find(({ id }) => id === this.chosen()) ?? this.all()[0]);
  /** The version before the one you look at. */
  protected readonly before = computed(() => this.all()[this.all().indexOf(this.picked()) + 1]);
  protected readonly changes = computed(() => (this.before() ? changesBetween(this.before().board, this.picked().board) : []));
  protected readonly back = computed(() => (this.picked() ? changesBetween(this.all()[0].board, this.picked().board) : []));

  protected textOf(own: object): string {
    return JSON.stringify(own, null, 2);
  }
  protected restore(version: string): void {
    this.current.history.set(false);
    this.boards.restore(this.current.id()!, version);
  }
}
