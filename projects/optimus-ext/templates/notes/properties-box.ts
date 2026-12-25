import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Desk } from './desk';
import { Follow } from './follow';
import { Links } from './links';
import type { Property, PropertyKind, PropertyValue, VaultFile } from './model';
import { Options } from './options';
import { asKind, removeProperty, renameProperty, setProperty } from './properties';
import { PropertyRow } from './property-row';
import { Vault } from './vault';

/** The properties above a note. They are the first lines of its text, and only the line that you change is written anew. */
@Component({
  selector: 'ox-notes-properties',
  imports: [Button, Follow, FormsModule, PropertyRow],
  template: `
    <section aria-label="Properties" class="note-text" [oxNotesFollow]="file().id">
      @for (property of properties(); track property.name) {
        <ox-notes-property [property]="property" [kind]="kindOf(property)" (onValue)="set(property.name, $event)" (onRename)="rename(property.name, $event)" (onKind)="change(property, $event)" (onRemove)="remove(property)" />
      }
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a property" (onClick)="add($event)" />
    </section>
  `,
  styles: `
    :host { display: block; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.0625rem; font-size: 1rem; }
    p-button { justify-self: start; --p-button-sm-padding-x: 0.4375rem; --p-button-text-secondary-color: var(--p-text-muted-color); }
  `,
})
export class PropertiesBox {
  private readonly vault = inject(Vault);
  private readonly links = inject(Links);
  private readonly options = inject(Options);
  private readonly desk = inject(Desk);
  readonly file = input.required<VaultFile>();
  protected readonly properties = computed(() => this.links.facts(this.file()).properties);

  protected kindOf({ name, kind, value }: Property): PropertyKind {
    return value === '' ? (this.options.kinds()[name.toLowerCase()] ?? kind) : kind;
  }
  protected set(name: string, value: PropertyValue): void {
    this.vault.write(this.file().id, setProperty(this.file().text, name, value));
  }
  protected rename(from: string, to: string): void {
    if (from === to) return;
    if (this.properties().some(({ name }) => name === to)) return this.desk.say(`This note already has “${to}”`);
    this.options.kinds.update((all) => ({ ...all, [to.toLowerCase()]: all[from.toLowerCase()] ?? 'text' }));
    this.vault.write(this.file().id, renameProperty(this.file().text, from, to.replace(/[:#\n]/g, ' ').trim()));
  }
  protected change({ name, value }: Property, kind: PropertyKind): void {
    this.options.kinds.update((all) => ({ ...all, [name.toLowerCase()]: kind }));
    this.set(name, asKind(value, kind));
  }
  protected remove({ name }: Property): void {
    const { id, text } = this.file();
    this.vault.write(id, removeProperty(text, name));
    this.desk.undoable(`“${name}” is taken away`, () => this.vault.write(id, text));
  }
  /** A new one, with the caret in its name. */
  protected add(event: MouseEvent): void {
    let name = 'property';
    for (let next = 2; this.properties().some((own) => own.name === name); next++) name = `property ${next}`;
    this.set(name, '');
    const section = (event.target as Element).closest('section');
    setTimeout(() => section?.querySelector<HTMLInputElement>('ox-notes-property:last-of-type .name')?.select());
  }
}
