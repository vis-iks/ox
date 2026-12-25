import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Splitter } from '@openng/optimus-ui/splitter';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { HistoryPage } from './history-page';
import { LOOK } from './look';
import type { Doc } from './model';
import { PageView } from './page-view';
import { Pages } from './pages';
import { PageRef } from './parts';
import { WriteBusy } from './write-busy';
import { WritePage } from './write-page';

/** The page you are at, with a second one beside it if you opened one with Shift. */
@Component({
  selector: 'ox-wiki-page-route',
  imports: [Button, HistoryPage, OxEmptyState, PageRef, PageView, Splitter, WriteBusy, WritePage],
  template: `
    @if (doc(); as own) {
      @if (mode() === 'write') { @if (other(); as who) { <ox-wiki-busy [doc]="own" [who]="who" /> } @else { <ox-wiki-write [doc]="own" /> } }
      @else if (mode() === 'history') { <ox-wiki-history [doc]="own" /> }
      @else if (beside(); as other) {
        <p-splitter [panelSizes]="[55, 45]" [minSizes]="[30, 25]">
          <ng-template #panel><ox-wiki-page-view alone [doc]="own" /></ng-template>
          <ng-template #panel>
            <section class="other" aria-label="The second page">
              <header class="line"><ox-wiki-link class="row grow" [id]="other.id" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-window-maximize" ariaLabel="Open it alone" title="Open it alone" (onClick)="desk.page(other.id)" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close the second page" title="Close" (onClick)="desk.beside(undefined)" /></header>
              <ox-wiki-page-view alone [doc]="other" />
            </section>
          </ng-template>
        </p-splitter>
      } @else { <ox-wiki-page-view [doc]="own" /> }
    } @else { <ox-empty-state kind="permission" title="You cannot open this page" text="It is deleted, or it is not for you. Ask somebody who manages the space." actionLabel="To the home page" actionIcon="pi pi-home" (onAction)="desk.show('home')" /> }
  `,
  styles: [
    LOOK,
    `
      :host { display: block; container-type: inline-size; height: 100%; min-height: 0; }
      p-splitter { height: 100%; border: 0; border-radius: 0; }
      .other { display: flex; flex-direction: column; width: 100%; min-width: 0; }
      .other > header { min-height: 2.75rem; padding: 0.25rem 0.5rem 0.25rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
      .other > ox-wiki-page-view { flex: 1; }
      :host ::ng-deep .p-splitterpanel { min-width: 0; min-height: 0; }
      :host ::ng-deep .p-splitterpanel > ox-wiki-page-view { flex: 1; }
      ox-empty-state { display: block; padding-top: 4rem; }
    `,
  ],
})
export class PageRoute {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly screen = injectScreen();
  protected readonly doc = computed(() => this.seen(this.desk.place().page));
  /** Who may only read has nothing to write in. */
  protected readonly mode = computed(() => {
    const [{ mode }, doc] = [this.desk.place(), this.doc()];
    return mode === 'write' && doc && (doc.state === 'gone' || doc.state === 'archived' || !this.pages.may(doc, 'write')) ? undefined : mode;
  });
  /** Somebody else is writing on it. */
  protected readonly other = computed(() => (this.doc()?.draft && this.doc()!.draft!.by !== this.desk.viewer() ? this.doc()!.draft!.by : null));
  protected readonly beside = computed(() => (this.screen.phone() ? null : this.seen(this.desk.place().beside)));

  private seen(id: string | undefined): Doc | null {
    const own = this.pages.doc(id);
    return own && this.pages.may(own) ? own : null;
  }
}
