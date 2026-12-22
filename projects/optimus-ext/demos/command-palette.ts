import { Component, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxCommandPalette, OxCommandPaletteFooter, OxCommandPaletteItem, type PaletteGroup, type PaletteItem, type PalettePick } from 'optimus-ext/command-palette';

const GROUPS: readonly PaletteGroup[] = [
  {
    id: 'pages',
    label: 'Pages',
    items: [
      { id: 'mail', label: 'Mail', detail: 'Three-pane mailbox', icon: 'pi pi-envelope', href: '#/mail' },
      { id: 'calendar', label: 'Calendar', detail: 'Day, week and month views', icon: 'pi pi-calendar', href: '#/calendar' },
      { id: 'notes', label: 'Notes', detail: 'Page tree and editor', icon: 'pi pi-book', href: '#/notes' },
    ],
  },
  {
    id: 'commands',
    label: 'Commands',
    items: [
      { id: 'dark', label: 'Switch between light and dark', icon: 'pi pi-moon', keywords: ['theme', 'appearance'], shortcut: ['Ctrl', 'D'] },
      { id: 'density', label: 'Switch between compact and comfortable', icon: 'pi pi-sliders-h', keywords: ['spacing'] },
    ],
  },
];

/**
 * Dialog
 * `[(visible)]` opens it as a dialog of its own: a backdrop, trapped focus, Escape to close, focus back on the button. Items with an `href` are real links; `onPick` reports what was chosen.
 */
@Component({
  selector: 'ox-demo-command-palette-dialog',
  imports: [OxCommandPalette, Button],
  template: `
    <p-button label="Open the palette" icon="pi pi-search" severity="secondary" (onClick)="open.set(true)" />
    <ox-command-palette [(visible)]="open" [groups]="groups" [recent]="recent" placeholder="Search pages and commands" (onPick)="picked($event)" />
    <p>Picked: {{ last() }}</p>
  `,
})
export class CommandPaletteDialogDemo {
  readonly groups = GROUPS;
  readonly recent: readonly PaletteItem[] = [{ id: 'notes', label: 'Notes', detail: 'Opened a minute ago', icon: 'pi pi-clock' }];
  readonly open = signal(false);
  readonly last = signal('nothing yet');

  picked(pick: PalettePick): void {
    pick.originalEvent.preventDefault();
    this.last.set(pick.item.label);
  }
}

/**
 * Inline, answered by you
 * `inline` draws just the panel in the page. With `filter` off the palette only reports the text (`onSearch`); you answer with new `groups`, from a server say, and `loading` while you wait. Results come in batches.
 */
@Component({
  selector: 'ox-demo-command-palette-inline',
  imports: [OxCommandPalette],
  template: `<ox-command-palette inline [filter]="false" [groups]="groups()" [loading]="loading()" [debounceMs]="200" [batch]="4" [total]="total()" showCount placeholder="Search the archive" (onSearch)="search($event)" (onMore)="more($event)" style="max-width: 36rem" />`,
})
export class CommandPaletteInlineDemo {
  readonly groups = signal<readonly PaletteGroup[]>([]);
  readonly loading = signal(false);
  readonly total = signal<number | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  search(text: string): void {
    clearTimeout(this.timer);
    if (!text) {
      this.groups.set([]);
      this.total.set(null);
      return;
    }
    this.loading.set(true);
    this.timer = setTimeout(() => {
      const items = Array.from({ length: 10 }, (_, index) => ({ id: `${text}-${index}`, label: `${text} ${index + 1}`, detail: 'Archive', icon: 'pi pi-file' }));
      this.groups.set([{ id: 'archive', label: 'Archive', items }]);
      this.total.set(items.length);
      this.loading.set(false);
    }, 400);
  }

  more(shown: number): void {
    void shown;
  }
}

/**
 * Slots
 * `oxCommandPaletteItem` draws what is inside an option and `oxCommandPaletteFooter` the footer; the option keeps its role, link and click.
 */
@Component({
  selector: 'ox-demo-command-palette-slots',
  imports: [OxCommandPalette, OxCommandPaletteItem, OxCommandPaletteFooter],
  template: `
    <ox-command-palette inline [groups]="groups" style="max-width: 36rem">
      <ng-template oxCommandPaletteItem let-item let-active="active">
        <strong>{{ item.label }}</strong>
        <small>{{ active ? 'Enter to open' : item.detail }}</small>
      </ng-template>
      <ng-template oxCommandPaletteFooter>Press <kbd>Enter</kbd> to open the first result.</ng-template>
    </ox-command-palette>
  `,
})
export class CommandPaletteSlotsDemo {
  readonly groups = GROUPS;
}
