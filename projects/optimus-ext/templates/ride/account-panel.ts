import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { MapPlace } from 'optimus-ext/geo';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxMapSearch } from 'optimus-ext/map-search';
import { OxNameColor } from 'optimus-ext/name-color';
import { Account } from './account';
import { Booking } from './booking';
import type { Place } from './data';
import { LOOK } from './look';

/** Who you are, your places, how you pay and how you like to ride. */
@Component({
  selector: 'ox-ride-account',
  imports: [Avatar, Button, FormsModule, InputText, OxInlineEdit, OxMapSearch, OxNameColor, SelectButton, ToggleSwitch],
  template: `
    <header><p-avatar shape="circle" size="large" [label]="account.name().charAt(0)" [oxNameColor]="account.name()" aria-hidden="true" /><span class="text"><h2><ox-inline-edit ariaLabel="Your name" [value]="account.name()" (onCommit)="keep(account.name, $event)" /></h2><span class="muted"><i class="pi pi-star-fill star" aria-hidden="true"></i> {{ account.rating }}, given by drivers</span></span></header>
    <dl>
      <dt>Phone</dt><dd><ox-inline-edit ariaLabel="Phone" [value]="account.phone()" (onCommit)="keep(account.phone, $event)" /></dd>
      <dt>Mail</dt><dd><ox-inline-edit ariaLabel="Mail" [value]="account.mail()" (onCommit)="keep(account.mail, $event)" /></dd>
    </dl>
    <h3>Your places</h3>
    <ul class="rows">
      @for (place of account.saved(); track place.id) {
        <li class="row"><i [class]="place.icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="edit(place)">{{ place.name }}</button><span class="muted short">{{ place.address }}</span></span>
          @if (place.id !== 'home' && place.id !== 'work') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Remove ' + place.name" (onClick)="account.removePlace(place.id)" /> }
        </li>
      }
    </ul>
    @if (editing(); as it) {
      <form class="fields place" (ngSubmit)="save()" (keydown.escape)="editing.set(null)">
        <label for="place-name">Name</label>
        <input pInputText id="place-name" name="name" pSize="small" autocomplete="off" placeholder="School, the gym…" [ngModel]="it.name" (ngModelChange)="editing.set({ ...it, name: $event })" />
        <span class="label">Address</span>
        <ox-map-search ariaLabel="Address" placeholder="Street or place" [value]="it.address" [results]="found()" [flyOnSelect]="false" (onSearch)="search($event)" (onSelect)="editing.set({ ...it, address: $event.subtitle === 'Street in Amsterdam' ? $event.title : ($event.subtitle ?? $event.title), position: $event.position })" (onClear)="editing.set({ ...it, address: '', position: null })" />
        <div class="line end"><p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="editing.set(null)" /><p-button type="submit" size="small" label="Save" [disabled]="!it.name.trim() || !it.position" /></div>
      </form>
    } @else {
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a place" (onClick)="edit(null)" />
    }
    <h3>Paying</h3>
    <ul class="rows"><li class="row"><i [class]="account.pay().icon" aria-hidden="true"></i><span class="text"><button type="button" class="main" (click)="booking.paying.set(true)">{{ account.pay().name }}</button><span class="muted">{{ account.pay().text }}</span></span><i class="pi pi-chevron-right muted" aria-hidden="true"></i></li></ul>
    <h3>How you like to ride</h3>
    <label class="line between"><span class="text"><span>Quiet, please</span><span class="muted">The driver sees that you do not want to talk</span></span><p-toggleswitch [ngModel]="account.quiet()" (ngModelChange)="account.quiet.set($event)" /></label>
    <label class="line between"><span class="text"><span>Ask for a code</span><span class="muted">The ride starts when you say it</span></span><p-toggleswitch [ngModel]="account.askCode()" (ngModelChange)="account.askCode.set($event)" /></label>
    <span class="label">In the car</span>
    <p-selectbutton size="small" ariaLabel="Temperature" [options]="warmth" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="account.temperature()" (ngModelChange)="account.temperature.set($event)" />
  `,
  styles: [LOOK, `
    header { display: flex; align-items: center; gap: 0.75rem; }
    dl { display: grid; grid-template-columns: 4rem minmax(0, 1fr); align-items: center; gap: 0.25rem 0.75rem; margin: 0; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0; min-width: 0; }
    .place { padding: 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .place .end { margin-top: 0.5rem; }
    label.line { flex-wrap: nowrap; cursor: pointer; }
    p-selectbutton { display: flex; }
    p-selectbutton ::ng-deep .p-togglebutton { flex: 1; }
  `],
})
export class AccountPanel {
  protected readonly account = inject(Account);
  protected readonly booking = inject(Booking);
  protected readonly warmth = [{ value: 'cool', label: 'Cool' }, { value: 'any', label: 'As it is' }, { value: 'warm', label: 'Warm' }];
  protected readonly editing = signal<{ readonly id?: string; readonly name: string; readonly address: string; readonly position: Place['position'] | null } | null>(null);
  protected readonly found = signal<readonly MapPlace[]>([]);

  protected keep(field: { set(value: string): void }, value: unknown): void {
    if (String(value).trim()) field.set(String(value).trim());
  }

  protected edit(place: Place | null): void {
    this.editing.set(place ?? { name: '', address: '', position: null });
    setTimeout(() => document.getElementById('place-name')?.focus());
  }

  protected search(text: string): void {
    this.found.set(this.account.matches(text).map(({ id, name, address, icon, position }) => ({ id, title: name, subtitle: address, icon, position })));
  }

  protected save(): void {
    const own = this.editing();
    if (!own?.position || !own.name.trim()) return;
    this.account.savePlace({ id: own.id, name: own.name.trim(), address: own.address, position: own.position });
    this.editing.set(null);
  }
}
