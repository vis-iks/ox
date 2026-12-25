import { Component, computed, inject } from '@angular/core';
import { OxToolRail, type OxToolRailItem } from 'optimus-ext/tool-rail';
import { AroundPanel } from './around-panel';
import { BookmarksPanel } from './bookmarks-panel';
import { DaysPanel } from './days-panel';
import { Desk } from './desk';
import { FilesPanel } from './files-panel';
import { LinksPanel } from './links-panel';
import type { LeftPanel, RightPanel } from './model';
import { OutlinePanel } from './outline-panel';
import { SearchPanel } from './search-panel';
import { TagsPanel } from './tags-panel';

const LEFT: readonly (OxToolRailItem & { readonly id: LeftPanel })[] = [
  { id: 'files', label: 'Files', icon: 'pi pi-folder' },
  { id: 'search', label: 'Search', icon: 'pi pi-search' },
  { id: 'bookmarks', label: 'Bookmarks', icon: 'pi pi-bookmark' },
];
const RIGHT: readonly (OxToolRailItem & { readonly id: RightPanel })[] = [
  { id: 'links', label: 'Links', icon: 'pi pi-link' },
  { id: 'outline', label: 'Outline', icon: 'pi pi-list' },
  { id: 'tags', label: 'Tags', icon: 'pi pi-tags' },
  { id: 'days', label: 'Calendar', icon: 'pi pi-calendar' },
  { id: 'around', label: 'Around this note', icon: 'pi pi-share-alt' },
];
const FRAME = `
  :host { display: flex; flex-direction: column; box-sizing: border-box; width: 100%; height: 100%; min-height: 0; background: var(--p-content-background); }
  .top { display: flex; flex: none; align-items: center; box-sizing: border-box; height: 2.5rem; padding-inline: 0.5rem; border-bottom: 1px solid var(--p-content-border-color); }
  .panel { flex: 1; min-height: 0; }
`;

/** The panels at the left: files, search and bookmarks. */
@Component({
  selector: 'ox-notes-left',
  imports: [BookmarksPanel, FilesPanel, OxToolRail, SearchPanel],
  template: `
    <div class="top"><ox-tool-rail orientation="horizontal" [card]="false" ariaLabel="Panels at the left" [tools]="tools" [active]="desk.left()" (activeChange)="desk.left.set($any($event))" /></div>
    <!-- Each keeps its place and its words while another one shows. -->
    <ox-notes-files class="panel" [hidden]="desk.left() !== 'files'" />
    <ox-notes-search class="panel" [hidden]="desk.left() !== 'search'" />
    @if (desk.left() === 'bookmarks') { <ox-notes-bookmarks class="panel" /> }
  `,
  styles: [FRAME, `[hidden] { display: none !important; }`],
})
export class LeftSide {
  protected readonly desk = inject(Desk);
  protected readonly tools = LEFT;
}

/** The panels at the right, about the note that shows: links, outline, tags, days and the small graph. */
@Component({
  selector: 'ox-notes-right',
  imports: [AroundPanel, DaysPanel, LinksPanel, OutlinePanel, OxToolRail, TagsPanel],
  template: `
    <div class="top"><ox-tool-rail orientation="horizontal" [card]="false" ariaLabel="Panels at the right" [tools]="tools" [active]="desk.right()" (activeChange)="desk.right.set($any($event))" /></div>
    <h2>{{ name() }}</h2>
    <div class="panel" [class.scroll]="desk.right() !== 'around'">
      @switch (desk.right()) {
        @case ('links') { <ox-notes-links /> }
        @case ('outline') { <ox-notes-outline /> }
        @case ('tags') { <ox-notes-tags /> }
        @case ('days') { <ox-notes-days /> }
        @case ('around') { <ox-notes-around /> }
      }
    </div>
  `,
  styles: [FRAME, `
    h2 { flex: none; display: flex; align-items: center; box-sizing: border-box; min-height: 2.75rem; margin: 0; padding: 0.375rem 1rem; font-size: 0.875rem; font-weight: 600; }
    .scroll { overflow: auto; }
  `],
})
export class RightSide {
  protected readonly desk = inject(Desk);
  protected readonly tools = RIGHT;
  protected readonly name = computed(() => RIGHT.find(({ id }) => id === this.desk.right())!.label);
}
