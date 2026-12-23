import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { TableModule } from '@openng/optimus-ui/table';

interface Role {
  readonly id: string;
  readonly name: string;
  readonly people: string;
}

interface Permission {
  readonly id: string;
  readonly name: string;
  readonly area: string;
  /** The role that always has this permission, and the text that says so. */
  readonly always?: { readonly role: string; readonly text: string };
}

const ROLES: readonly Role[] = [
  { id: 'admin', name: 'Admin', people: '2 people' },
  { id: 'editor', name: 'Editor', people: '8 people' },
  { id: 'guest', name: 'Guest', people: '31 people' },
];

/** The table puts the permissions of one area together, under its name. */
const PERMISSIONS: readonly Permission[] = [
  { id: 'files.read', name: 'Read files', area: 'Files' },
  { id: 'files.write', name: 'Add and change files', area: 'Files' },
  { id: 'files.delete', name: 'Delete files', area: 'Files' },
  { id: 'billing.view', name: 'See invoices', area: 'Billing' },
  { id: 'billing.pay', name: 'Pay invoices', area: 'Billing' },
  { id: 'people.invite', name: 'Invite people', area: 'People' },
  { id: 'people.roles', name: 'Change roles', area: 'People', always: { role: 'admin', text: 'Admins always have this' } },
];

const GRANTED: readonly string[] = [
  ...PERMISSIONS.map((permission) => keyOf(permission.id, 'admin')),
  keyOf('files.read', 'editor'),
  keyOf('files.write', 'editor'),
  keyOf('billing.view', 'editor'),
  keyOf('people.invite', 'editor'),
  keyOf('files.read', 'guest'),
];

export function keyOf(permission: string, role: string): string {
  return `${permission}:${role}`;
}

/**
 * Who may do what: permissions by area against roles, a checkbox where they meet. The checkbox of an
 * area gives or takes all of it, and has a dash when a role has only some. Nothing is stored until
 * `save()`. Replace `roles`, `permissions` and `saved` with your own.
 */
@Component({
  selector: 'ox-permissions-page',
  imports: [Button, Checkbox, FormsModule, TableModule],
  styles: `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; overflow: auto; padding: 1.5rem; box-sizing: border-box; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; }
    h2 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .actions { display: flex; gap: 0.5rem; }
    .role { width: 7rem; text-align: center; }
    tr.areas { background: var(--p-content-hover-background); color: var(--p-content-hover-color); }
    td.area { font-weight: 600; }
    td.permission { padding-inline-start: 2rem; }
    small { display: block; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    td p-checkbox { vertical-align: middle; }
  `,
  template: `
    <header>
      <h2>Roles and permissions</h2>
      <div class="actions">
        <p-button label="Discard" severity="secondary" [text]="true" [disabled]="!changed()" (onClick)="granted.set(saved())" />
        <p-button label="Save" [disabled]="!changed()" (onClick)="save()" />
      </div>
    </header>
    <p-table [value]="permissions" dataKey="id" rowGroupMode="subheader" groupRowsBy="area" [scrollable]="true" [tableStyle]="{ 'min-width': '32rem', 'table-layout': 'fixed' }">
      <ng-template #header>
        <tr>
          <th scope="col" pFrozenColumn>Permission</th>
          @for (role of roles; track role.id) {
            <th scope="col" class="role">{{ role.name }}<small>{{ role.people }}</small></th>
          }
        </tr>
      </ng-template>
      <ng-template #groupheader let-first>
        <tr class="areas" pRowGroupHeader>
          <td class="area" pFrozenColumn>{{ first.area }}</td>
          @for (role of roles; track role.id) {
            @let has = share(first.area, role.id);
            <td class="role">
              <p-checkbox [binary]="true" [ariaLabel]="role.name + ': everything under ' + first.area" [ngModel]="has === 'all'" [indeterminate]="has === 'some'" (ngModelChange)="giveArea(first.area, role.id, $event)" />
            </td>
          }
        </tr>
      </ng-template>
      <ng-template #body let-permission>
        <tr>
          <td class="permission" pFrozenColumn>
            {{ permission.name }}
            @if (permission.always; as always) { <small>{{ always.text }}</small> }
          </td>
          @for (role of roles; track role.id) {
            <td class="role">
              <p-checkbox [binary]="true" [ariaLabel]="role.name + ': ' + permission.name" [ngModel]="granted().has(key(permission.id, role.id))" [disabled]="permission.always?.role === role.id" (ngModelChange)="give([permission], role.id, $event)" />
            </td>
          }
        </tr>
      </ng-template>
    </p-table>
  `,
})
export class PermissionsPage {
  readonly roles = ROLES;
  readonly permissions = [...PERMISSIONS];
  readonly key = keyOf;
  readonly saved = signal<ReadonlySet<string>>(new Set(GRANTED));
  readonly granted = signal<ReadonlySet<string>>(this.saved());
  readonly changed = computed(() => this.granted().size !== this.saved().size || [...this.granted()].some((key) => !this.saved().has(key)));

  /** How much of an area a role has. */
  share(area: string, role: string): 'none' | 'some' | 'all' {
    const all = this.permissions.filter((permission) => permission.area === area);
    const count = all.filter((permission) => this.granted().has(keyOf(permission.id, role))).length;
    return count === 0 ? 'none' : count === all.length ? 'all' : 'some';
  }

  giveArea(area: string, role: string, given: boolean): void {
    this.give(this.permissions.filter((permission) => permission.area === area), role, given);
  }

  /** Gives or takes permissions; what a role always has stays. */
  give(permissions: readonly Permission[], role: string, given: boolean): void {
    const next = new Set(this.granted());
    for (const { id, always } of permissions) {
      if (always?.role === role) continue;
      if (given) next.add(keyOf(id, role));
      else next.delete(keyOf(id, role));
    }
    this.granted.set(next);
  }

  save(): void {
    this.saved.set(this.granted());
  }
}
