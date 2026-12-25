import { Component, DOCUMENT, DestroyRef, effect, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxDockLayout, OxDockLeft, OxDockRight } from 'optimus-ext/dock-layout';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { Bookmarks } from './notes/bookmarks';
import { Commands } from './notes/commands';
import { Daily } from './notes/daily';
import { Desk } from './notes/desk';
import { Dialogs } from './notes/dialogs';
import { Filing } from './notes/filing';
import { Finder } from './notes/finder';
import { FocusBack } from './notes/focus-back';
import { GraphSetup } from './notes/graph-setup';
import { Inserts } from './notes/inserts';
import { Links } from './notes/links';
import { Menus } from './notes/menus';
import { Options } from './notes/options';
import { Palettes } from './notes/palettes';
import { NoteProse } from './notes/prose';
import { Reading } from './notes/reading';
import { Ribbon } from './notes/ribbon';
import { SettingsDialog } from './notes/settings-dialog';
import { LeftSide, RightSide } from './notes/side-panels';
import { StatusBar } from './notes/status-bar';
import { Stencils } from './notes/stencils';
import { Vault } from './notes/vault';
import { Views } from './notes/views';
import { Walk } from './notes/walk';
import { WorkArea } from './notes/work-area';

/**
 * A folder of notes that link to each other, as Obsidian has it. The Markdown text of a note is the truth: links,
 * tags, tasks, properties and the graph are read from it. This file only puts the parts together. `Vault` has the
 * files (put your own there), `Links` what they say about each other, `Desk` what is open, `Options` the settings and
 * `Commands` everything you can do: one more there is in the palette, on the keyboard and in the settings.
 */
@Component({
  selector: 'ox-notes-page',
  imports: [Button, Dialogs, Drawer, FocusBack, LeftSide, NoteProse, OxDockLayout, OxDockLeft, OxDockRight, OxSnackbar, Palettes, Ribbon, RightSide, SettingsDialog, StatusBar, WorkArea],
  providers: [Bookmarks, Commands, Daily, Desk, Filing, Finder, GraphSetup, Inserts, Links, Menus, Options, Reading, Stencils, Vault, Views, Walk],
  template: `
    <ox-notes-prose />
    @if (desk.phone()) {
      <main><ox-notes-work /></main>
      <nav class="thumb" aria-label="Notes">
        <p-button severity="secondary" [text]="true" icon="pi pi-align-left" ariaLabel="Files and search" (onClick)="desk.fold('left')" />
        <p-button severity="secondary" [text]="true" icon="pi pi-search" ariaLabel="Open a note" (onClick)="desk.asking.set('switcher')" />
        <p-button severity="secondary" [text]="true" icon="pi pi-file-plus" ariaLabel="New note" (onClick)="filing.add()" />
        <p-button severity="secondary" [text]="true" icon="pi pi-calendar" ariaLabel="Note of today" (onClick)="daily.open()" />
        <p-button severity="secondary" [text]="true" icon="pi pi-angle-right" ariaLabel="All commands" (onClick)="desk.asking.set('commands')" />
        <p-button severity="secondary" [text]="true" icon="pi pi-align-right" ariaLabel="About this note" (onClick)="desk.fold('right')" />
      </nav>
      <p-drawer [oxNotesFocusBack]="desk.drawer() === 'left'" [visible]="desk.drawer() === 'left'" (visibleChange)="$event || desk.drawer.set(null)" position="left" [showCloseIcon]="false" [style]="{ width: 'min(22rem, 88vw)' }" ariaCloseLabel="Close">@if (desk.drawer() === 'left') { <ng-template #headless><ox-notes-left /></ng-template> }</p-drawer>
      <p-drawer [oxNotesFocusBack]="desk.drawer() === 'right'" [visible]="desk.drawer() === 'right'" (visibleChange)="$event || desk.drawer.set(null)" position="right" [showCloseIcon]="false" [style]="{ width: 'min(22rem, 88vw)' }" ariaCloseLabel="Close">@if (desk.drawer() === 'right') { <ng-template #headless><ox-notes-right /></ng-template> }</p-drawer>
    } @else {
      <div class="page">
        <ox-notes-ribbon />
        <ox-dock-layout [collapsed]="desk.folded()" (collapsedChange)="desk.folded.set($event)" [leftWidth]="{ size: 264, min: 200, max: 420 }" [rightWidth]="{ size: 300, min: 220, max: 480 }">
          <ox-notes-left oxDockLeft />
          <main><ox-notes-work /><ox-notes-status /></main>
          <ox-notes-right oxDockRight />
        </ox-dock-layout>
      </div>
    }
    <ox-notes-palettes />
    <ox-notes-dialogs />
    <ox-notes-settings />
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; overflow: clip; background: var(--p-content-background); color: var(--p-text-color); }
    p-drawer { display: contents; }
    .page { display: flex; flex: 1; min-height: 0; }
    ox-dock-layout { flex: 1; min-width: 0; }
    main { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; height: 100%; }
    .thumb { display: flex; flex: none; justify-content: space-around; padding: 0.25rem 0.5rem; border-top: 1px solid var(--p-content-border-color); }
    ox-snackbar { inset-block-end: 5.5rem; }
    @media (max-width: 40rem) { ox-snackbar { inset-block-end: 6.5rem; } }
  `,
})
export class NotesPage {
  protected readonly desk = inject(Desk);
  protected readonly filing = inject(Filing);
  protected readonly daily = inject(Daily);
  private readonly commands = inject(Commands);
  private readonly screen = injectScreen();

  constructor() {
    effect(() => this.desk.phone.set(this.screen.phone()));
    // With less room the text goes before what is about it.
    if (typeof matchMedia !== 'undefined' && matchMedia('(max-width: 70rem)').matches) this.desk.folded.update((all) => ({ ...all, right: true }));
    // Before the editor gets them, where Ctrl with E is code. Angular's own listeners cannot do that.
    const page = inject(DOCUMENT);
    const keys = (event: KeyboardEvent) => this.keys(event);
    page.addEventListener('keydown', keys, { capture: true });
    inject(DestroyRef).onDestroy(() => page.removeEventListener('keydown', keys, { capture: true }));
  }

  private keys(event: KeyboardEvent): void {
    // Under a dialog or an open list the page does nothing.
    if (event.defaultPrevented || document.querySelector('.p-dialog-mask:not(.p-overlay-mask-leave-active), .ox-lightbox') || (event.target as Element).closest?.('[role=dialog], [role=menu]')) return;
    if (!this.commands.press(event)) return;
    event.preventDefault();
    event.stopPropagation();
  }
}
