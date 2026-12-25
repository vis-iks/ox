import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OX_SETTINGS_LAYOUT_IMPORTS, type OxSettingsGroup } from 'optimus-ext/settings-layout';
import { PERMISSIONS, type Permission, type Role } from './model';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';

const GROUPS: readonly OxSettingsGroup[] = [{ items: [{ id: 'overview', label: 'Overview', icon: 'pi pi-info-circle' }, { id: 'roles', label: 'Roles', icon: 'pi pi-shield' }, { id: 'members', label: 'Members', icon: 'pi pi-users' }, { id: 'invites', label: 'Invites', icon: 'pi pi-link' }] }];
const COLORS = ['violet', 'sky', 'green', 'orange', 'pink', 'teal'];

/** What a space is called, its roles and what they may do, its people and its invite links. */
@Component({
  selector: 'ox-team-chat-space-settings',
  imports: [ButtonModule, Face, FormsModule, InputText, OX_SETTINGS_LAYOUT_IMPORTS, OxItemPicker, ToggleSwitch, Tool],
  template: `
    @if (places.space(); as space) {
      @let may = places.can('members');
      <ox-settings-layout label="Space settings" [groups]="groups" [active]="open()" (onSelect)="open.set($event.item.id)">
        <h3 oxSettingsHeader>{{ title() }}</h3>
        @switch (open()) {
          @case ('overview') {
            <ox-setting-row heading="Name"><input pInputText class="full" aria-label="Name" maxlength="40" [disabled]="!may" [ngModel]="space.name" (ngModelChange)="rename($event)" /></ox-setting-row>
            <ox-setting-row heading="About" description="People see this before they join."><input pInputText class="full" aria-label="About" maxlength="120" [disabled]="!may" [ngModel]="space.about" (ngModelChange)="about($event)" /></ox-setting-row>
            <ox-setting-row heading="Owner"><span class="who"><ox-team-chat-face [id]="space.ownerId" size="1.75rem" />{{ places.person(space.ownerId).name }}</span></ox-setting-row>
          }
          @case ('roles') {
            <div class="roles">
              <ul>
                @for (own of space.roles; track own.id) {
                  <li><button type="button" [attr.aria-current]="role()?.id === own.id || null" (click)="roleId.set(own.id)"><span class="dot" [style.background]="colorOf(own)"></span>{{ own.name }}<span class="count">{{ count(own.id) }}</span></button></li>
                }
                @if (may) {
                  <li><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New role" (onClick)="addRole()" /></li>
                }
              </ul>
              @if (role(); as own) {
                <div class="role">
                  <input pInputText class="full" aria-label="Name of the role" maxlength="30" [disabled]="!may" [ngModel]="own.name" (ngModelChange)="save({ name: $event })" />
                  <span class="colors" role="radiogroup" aria-label="Colour">
                    @for (color of colors; track color) {
                      <button type="button" role="radio" [attr.aria-label]="color" [attr.aria-checked]="own.color === color" [disabled]="!may" [style.background]="'var(--p-' + color + '-500)'" (click)="save({ color })"></button>
                    }
                  </span>
                  @for (permission of permissions; track permission.id) {
                    <label class="may"><span>{{ permission.text }}</span><p-toggleswitch [disabled]="!may" [ngModel]="own.can.includes(permission.id)" (ngModelChange)="allow(own, permission.id)" /></label>
                  }
                </div>
              }
            </div>
          }
          @case ('members') {
            <ul class="rows">
              @for (person of members(); track person.id) {
                <li>
                  <ox-team-chat-face [id]="person.id" [presence]="true" /><span class="name">{{ person.name }}</span>
                  <ox-item-picker label="Roles" [items]="roleItems()" [multiple]="true" [selected]="space.members[person.id]" (selectedChange)="give(person.id, $event)" />
                  <ox-team-chat-tool icon="pi pi-user-minus" [label]="'Remove ' + person.name" [disabled]="!may || person.id === space.ownerId" (click)="remove(person.id)" />
                </li>
              }
            </ul>
          }
          @case ('invites') {
            <ul class="rows">
              @for (invite of space.invites; track invite.code) {
                <li><span class="name">chat.example.test/{{ invite.code }}<span class="hint">{{ invite.uses === 1 ? 'Used once' : 'Used ' + invite.uses + ' times' }}, ends {{ invite.expires }}</span></span><ox-team-chat-tool icon="pi pi-copy" label="Copy the link" (click)="view.copy('https://chat.example.test/' + invite.code, 'Link copied')" /><ox-team-chat-tool icon="pi pi-trash" label="End this link" (click)="end(invite.code)" /></li>
              } @empty { <li class="hint">Nobody can come in with a link now.</li> }
            </ul>
            <p-button size="small" severity="secondary" icon="pi pi-plus" label="New invite" (onClick)="view.dialog.set({ kind: 'invite' })" />
          }
        }
      </ox-settings-layout>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    .full { width: 100%; box-sizing: border-box; }
    .who { display: flex; align-items: center; gap: 0.5rem; }
    ul { margin: 0; padding: 0; list-style: none; }
    .roles { display: grid; grid-template-columns: minmax(9rem, 1fr) minmax(0, 2fr); gap: 1.5rem; }
    .roles li button { display: flex; align-items: center; gap: 0.625rem; width: 100%; padding: 0.5rem 0.625rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .roles li button:hover { background: var(--p-content-hover-background); }
    .roles li button[aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .count { margin-inline-start: auto; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .dot { width: 0.625rem; height: 0.625rem; border-radius: 50%; }
    .role { display: grid; align-content: start; gap: 0.75rem; }
    .colors { display: flex; gap: 0.5rem; margin-bottom: 0.5rem; }
    .colors button { width: 1.5rem; height: 1.5rem; padding: 0; border: 0; border-radius: 50%; cursor: pointer; }
    .colors button[aria-checked='true'] { outline: 2px solid var(--p-text-color); outline-offset: 2px; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .may { display: flex; align-items: center; justify-content: space-between; gap: 1rem; cursor: pointer; }
    .rows { margin-bottom: 1rem; }
    .rows li { display: flex; align-items: center; gap: 0.75rem; min-height: 3.25rem; border-bottom: 1px solid var(--p-content-border-color); }
    .name { display: grid; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hint { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 48rem) { .roles { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class SpaceSettings {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  readonly section = input('overview');
  protected readonly open = linkedSignal(() => this.section());
  protected readonly groups = GROUPS;
  protected readonly title = computed(() => GROUPS[0].items.find((item) => item.id === this.open())?.label);
  protected readonly colors = COLORS;
  protected readonly permissions = (Object.keys(PERMISSIONS) as Permission[]).map((id) => ({ id, text: PERMISSIONS[id] }));
  protected readonly roleId = signal('');
  protected readonly role = computed(() => this.places.space()?.roles.find((role) => role.id === this.roleId()) ?? this.places.space()?.roles[0]);
  protected readonly members = computed(() => Object.keys(this.places.space()?.members ?? {}).map((id) => this.places.person(id)));
  protected readonly roleItems = computed(() => (this.places.space()?.roles ?? []).map((role) => ({ id: role.id, label: role.name, color: this.colorOf(role) })));
  private readonly made = signal(0);

  protected colorOf(role: Role): string {
    return `var(--p-${role.color}-500)`;
  }

  protected count(roleId: string): number {
    return Object.values(this.places.space()?.members ?? {}).filter((roles) => roles.includes(roleId)).length;
  }

  protected rename(name: string): void {
    if (name.trim()) this.places.edit((space) => ({ ...space, name }));
  }

  protected about(about: string): void {
    this.places.edit((space) => ({ ...space, about }));
  }

  protected addRole(): void {
    const id = `role-${this.next()}`;
    this.places.saveRole({ id, name: 'New role', color: COLORS[(this.places.space()?.roles.length ?? 0) % COLORS.length], can: ['invite'] });
    this.roleId.set(id);
  }

  protected save(change: Partial<Role>): void {
    const role = this.role();
    if (role) this.places.saveRole({ ...role, ...change });
  }

  protected allow(role: Role, permission: Permission): void {
    this.places.saveRole({ ...role, can: role.can.includes(permission) ? role.can.filter((own) => own !== permission) : [...role.can, permission] });
  }

  protected give(personId: string, roles: readonly string[]): void {
    this.places.edit((space) => ({ ...space, members: { ...space.members, [personId]: roles } }));
  }

  protected remove(personId: string): void {
    const space = this.places.space();
    if (!this.places.can('members') || personId === space?.ownerId) return;
    this.view.undo(`${this.places.person(personId).name} was removed`, this.places.removeMember(personId));
  }

  protected end(code: string): void {
    this.places.edit((space) => ({ ...space, invites: space.invites.filter((invite) => invite.code !== code) }));
  }

  private next(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
