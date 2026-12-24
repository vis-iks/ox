import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSwatches } from 'optimus-ext/swatches';
import { LOOK } from './look';
import type { Label } from './model';
import { Places } from './places';
import { SpotList } from './spot-list';
import { Trip } from './trip';

const ICONS = [['flag', 'Flag'], ['heart', 'Heart'], ['star', 'Star'], ['bookmark', 'Bookmark'], ['users', 'People'], ['gift', 'Gift'], ['camera', 'Camera'], ['sun', 'Sun'], ['shopping-bag', 'Bag'], ['trophy', 'Trophy']].map(([id, label]) => ({ id: `pi pi-${id}`, label, icon: `pi pi-${id}` }));
const COLORS = ['green', 'pink', 'sky', 'amber', 'violet', 'orange', 'slate'].map((name) => ({ value: `var(--p-${name}-500)`, color: `var(--p-${name}-500)`, label: name.charAt(0).toUpperCase() + name.slice(1) }));

/** What you keep: home and work, and lists of places with a look, a note per place and a link to share. */
@Component({
  selector: 'ox-explore-lists',
  imports: [Button, FormsModule, InputText, OxCopyField, OxEmptyState, OxInlineEdit, OxItemPicker, OxSwatches, SpotList, ToggleSwitch],
  template: `
    @if (list(); as it) {
      <div class="line between">
        <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All lists" (onClick)="places.shell()?.returnFocus(); open.set(null)" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete this list" (onClick)="places.removeList(it.id); open.set(null)" />
      </div>
      <h2><ox-inline-edit ariaLabel="Name of the list" [value]="it.name" (onCommit)="rename(it.id, $event)" /></h2>
      <div class="line">
        <ox-item-picker iconOnly label="Icon" [icon]="it.icon" [searchable]="false" [items]="icons" [selected]="[it.icon]" (selectedChange)="places.changeList(it.id, { icon: $event[0] ?? it.icon })" />
        <ox-swatches ariaLabel="Colour" size="small" [options]="colors" [ngModel]="it.color" (ngModelChange)="places.changeList(it.id, { color: $event })" />
      </div>
      <label class="line between share"><span class="text"><span>Anyone with the link</span><span class="muted">{{ it.shared ? 'Can see this list, with your notes' : 'Only you see this list' }}</span></span><p-toggleswitch [ngModel]="it.shared" (ngModelChange)="places.changeList(it.id, { shared: $event })" /></label>
      @if (it.shared) { <ox-copy-field ariaLabel="Link to this list" [value]="'https://maps.example/list/' + it.id" /> }
      @if (spots().length) {
        <div class="line"><span class="muted grow">{{ spots().length }} {{ spots().length === 1 ? 'place' : 'places' }}</span>
          @if (spots().length > 1) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-directions" label="Go past all" (onClick)="all()" /> }
        </div>
        <ox-explore-spots [spots]="spots()" [list]="it" />
      } @else {
        <ox-empty-state icon="pi pi-bookmark" title="Nothing in this list" text="Open a place and press Save." actionLabel="Find places" actionIcon="pi pi-search" (onAction)="places.panel.set('explore')" />
      }
    } @else {
      <ul class="rows">
        @for (label of labels(); track label.id) {
          <li class="row">
            <i [class]="label.icon" aria-hidden="true"></i>
            <span class="text"><button type="button" class="main" (click)="trip.to(label.name, label.position)">{{ label.name }}</button><span class="muted">{{ label.address }}</span></span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + label.name" (onClick)="change(label.id)" />
          </li>
          @if (changing() === label.id) {
            <li class="change">
              <input pInputText pSize="small" autocomplete="off" placeholder="Street or place" [attr.aria-label]="'New address of ' + label.name" [ngModel]="address()" (ngModelChange)="address.set($event)" (keydown.escape)="stop()" />
              <ul>
                @for (it of found(); track it.id) {
                  <li class="row"><i class="pi pi-map-marker" aria-hidden="true"></i><button type="button" class="main" (click)="move(label.id, { name: label.name, address: it.address ?? it.title, position: it.position })">{{ it.title }}</button></li>
                }
              </ul>
              <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="stop()" />
            </li>
          }
        }
      </ul>
      <h3>Your lists</h3>
      <ul class="rows">
        @for (it of places.lists(); track it.id) {
          <li class="row">
            <i [class]="it.icon" [style.color]="it.color" aria-hidden="true"></i>
            <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="it.id" (click)="show(it.id)">{{ it.name }}</button><span class="muted">{{ it.places.length }} {{ it.places.length === 1 ? 'place' : 'places' }} · {{ it.shared ? 'Shared by link' : 'Only you' }}</span></span>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="hidden().has(it.id) ? 'pi pi-eye-slash' : 'pi pi-eye'" [ariaLabel]="(hidden().has(it.id) ? 'Show ' : 'Hide ') + it.name + ' on the map'" (onClick)="toggle(it.id)" />
          </li>
        }
      </ul>
      @if (making()) {
        <form class="line" (ngSubmit)="make()">
          <input #field pInputText pSize="small" class="grow" name="name" autocomplete="off" placeholder="Name of the list" aria-label="Name of the list" [ngModel]="name()" (ngModelChange)="name.set($event)" (keydown.escape)="making.set(false)" />
          <p-button type="submit" size="small" label="Make" [disabled]="!name().trim()" />
        </form>
      } @else {
        <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New list" (onClick)="making.set(true); focus()" />
      }
    }
  `,
  styles: [LOOK, `
    .back { justify-self: start; margin-inline-start: -0.5rem; }
    .share { cursor: pointer; }
    .change { display: grid; gap: 0.25rem; padding: 0 0.5rem 0.5rem; }
    .change p-button { justify-self: start; }
  `],
})
export class ListsPanel {
  protected readonly places = inject(Places);
  protected readonly trip = inject(Trip);
  protected readonly icons = ICONS;
  protected readonly colors = COLORS;
  protected readonly open = this.places.openList;
  protected readonly hidden = this.places.hiddenLists;
  protected readonly making = signal(false);
  protected readonly name = signal('');
  protected readonly changing = signal<string | null>(null);
  /** The words of a new address for home or work. */
  protected readonly address = signal('');
  protected readonly found = computed(() => this.places.matches(this.address()).filter((it) => !it.id.startsWith('kind:')));
  protected readonly list = computed(() => this.places.lists().find((it) => it.id === this.open()) ?? null);
  protected readonly spots = computed(() => (this.list()?.places ?? []).flatMap(({ id }) => this.places.spot(id) ?? []));
  protected readonly labels = computed(() => [{ id: 'home' as const, icon: 'pi pi-home', ...this.places.home() }, { id: 'work' as const, icon: 'pi pi-briefcase', ...this.places.work() }]);

  protected show(id: string): void {
    this.open.set(id);
    this.places.frame(this.spots().map((it) => it.position));
  }

  protected rename(id: string, name: unknown): void {
    if (String(name).trim()) this.places.changeList(id, { name: String(name).trim() });
  }

  protected toggle(id: string): void {
    this.hidden.update((all) => new Set(all.has(id) ? [...all].filter((own) => own !== id) : [...all, id]));
  }

  protected make(): void {
    if (!this.name().trim()) return;
    this.open.set(this.places.addList(this.name().trim()));
    this.name.set('');
    this.making.set(false);
  }

  protected focus(): void {
    setTimeout(() => document.querySelector<HTMLInputElement>('ox-explore-lists form input')?.focus());
  }

  protected change(id: string): void {
    this.changing.set(this.changing() === id ? null : id);
    this.address.set('');
  }

  protected stop(): void {
    this.changing.set(null);
    this.address.set('');
  }

  protected move(which: 'home' | 'work', label: Label): void {
    this.places[which].set(label);
    this.stop();
    this.places.fly(label.position, 15);
  }

  /** Directions past every place in the list. */
  protected all(): void {
    this.trip.stops.set([{ id: 'from', name: 'Home', position: this.places.home().position }, ...this.spots().slice(0, 6).map((it) => ({ id: it.id, name: it.title, position: it.position }))]);
    this.places.panel.set('directions');
  }
}
