import { Component, computed, inject, linkedSignal } from '@angular/core';
import { OxCommandPalette, type PaletteGroup, type PaletteItem, type PalettePick } from 'optimus-ext/command-palette';
import { Commands } from './commands';
import { Desk, type Asking, type Where } from './desk';
import { Filing } from './filing';
import { Links } from './links';
import { iconOf, titleOf } from './paths';
import { Stencils } from './stencils';
import { Vault } from './vault';
import { since } from './words';

const HINTS: Readonly<Record<string, string>> = { switcher: 'Which note', commands: 'What do you want to do', templates: 'Which template', heading: 'Which heading' };
const NOTHING: Readonly<Record<string, string>> = { switcher: 'No notes yet. Type a name to make one.', templates: 'No templates yet. Every note in the folder for templates is one; the settings say which folder that is.', heading: 'This note has no headings.' };

/** The lists you search by typing: notes, commands, templates and the headings of this note. */
@Component({
  selector: 'ox-notes-palettes',
  imports: [OxCommandPalette],
  template: `
    <ox-command-palette [visible]="!!kind()" (visibleChange)="$event || close()" [(query)]="query" [placeholder]="hint()" [groups]="groups()" [recent]="recent()" [emptyTemplate]="none" (onPick)="pick($event)" />
    <ng-template #none><p class="none">{{ query().trim() ? 'Nothing matches “' + query().trim() + '”.' : nothing() }}</p></ng-template>
  `,
  styles: `.none { margin: 0; padding: 1rem; color: var(--p-text-muted-color); }`,
})
export class Palettes {
  private readonly desk = inject(Desk);
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly filing = inject(Filing);
  private readonly commands = inject(Commands);
  private readonly stencils = inject(Stencils);
  protected readonly kind = computed<Asking>(() => (this.desk.asking() === 'settings' ? null : this.desk.asking()));
  protected readonly query = linkedSignal({ source: this.kind, computation: () => '' });
  protected readonly hint = computed(() => HINTS[this.kind() ?? ''] ?? '');
  /** What stands there when the list has nothing in it, before anything is typed. */
  protected readonly nothing = computed(() => NOTHING[this.kind() ?? ''] ?? '');

  /** The notes you were in last, without the one that shows. */
  protected readonly recent = computed<readonly PaletteItem[]>(() => {
    if (this.kind() !== 'switcher') return [];
    const seen = [...new Set([...this.desk.trail()].reverse())].filter((id) => id !== this.desk.shown()?.id);
    return seen.flatMap((id) => this.vault.file(id) ?? []).slice(0, 5).map((file) => ({ id: file.id, label: titleOf(file), detail: file.folder, icon: iconOf(file) }));
  });
  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    switch (this.kind()) {
      case 'switcher': {
        const files = [...this.vault.files()].sort((a, b) => b.changed.localeCompare(a.changed));
        const typed = this.query().trim();
        const missing = [...this.links.missing().keys()];
        const fresh = typed && !this.links.find(typed) ? [...missing.filter((name) => name.toLowerCase() === typed.toLowerCase()), typed].slice(0, 1) : [];
        return [
          { id: 'files', label: 'Notes', items: files.map((file) => ({ id: file.id, label: titleOf(file), detail: [file.folder, since(file.changed)].filter(Boolean).join(', '), icon: iconOf(file), keywords: file.kind === 'note' ? this.links.facts(file).aliases : [`${titleOf(file)} ${file.kind}`] })) },
          { id: 'new', label: 'Not there yet', items: [...fresh.map((name) => ({ id: `new:${name}`, label: name, detail: 'make this note', icon: 'pi pi-file-plus' })), ...missing.filter((name) => !fresh.includes(name)).map((name) => ({ id: `new:${name}`, label: name, detail: 'linked, make this note', icon: 'pi pi-file-plus' }))] },
        ];
      }
      case 'commands': {
        const all = this.commands.all().filter((command) => command.id !== 'commands' && command.when?.() !== false);
        return [...new Set(all.map(({ group }) => group))].map((group) => ({ id: group, label: group, items: all.filter((own) => own.group === group).map(({ id, name, icon, keys }) => ({ id, label: name, icon, shortcut: keys[0] })) }));
      }
      case 'templates': {
        const items = this.stencils.all().map(({ id, name }) => ({ id, label: name, icon: 'pi pi-clone' }));
        const here = this.desk.shown()?.kind === 'note';
        return [...(here ? [{ id: 'here', label: 'Put in this note', items }] : []), { id: 'start', label: 'Begin a new note with', items: items.map((item) => ({ ...item, id: `start:${item.label}`, icon: 'pi pi-file-plus' })) }];
      }
      case 'heading': {
        const file = this.desk.shown();
        return [{ id: 'headings', label: file ? titleOf(file) : '', items: file ? this.links.facts(file).headings.map(({ text, level }, at) => ({ id: String(at), label: text, detail: '#'.repeat(level), icon: 'pi pi-hashtag' })) : [] }];
      }
      default:
        return [];
    }
  });

  protected close(): void {
    if (this.kind()) this.desk.asking.set(null);
  }
  protected pick({ item: { id, label }, newTab }: PalettePick): void {
    const kind = this.kind();
    const where: Where = newTab ? 'tab' : 'here';
    this.close();
    if (kind === 'commands') return void setTimeout(() => this.commands.get(id).run());
    if (kind === 'heading') return this.desk.openFile(this.desk.shown()!.id, 'here', { heading: label });
    if (kind === 'templates') return id.startsWith('start:') ? this.stencils.start(label) : this.stencils.insert(this.vault.file(id)!);
    if (id.startsWith('new:')) this.desk.openFile(this.filing.addNamed(label).id, where);
    else this.desk.openFile(id, where);
  }
}
