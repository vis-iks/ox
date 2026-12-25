import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { ME, type Vault } from './model';
import { RIGHTS } from './names';
import { Face } from './parts';
import { RightSelect } from './right-select';
import { Sharing, atLeast } from './sharing';

/** One person: their groups, and what they may do in each vault, by name or through a group. Every change works at once. */
@Component({
  selector: 'ox-passwords-member',
  imports: [Button, Checkbox, DIALOG, Face, FormsModule, RightSelect, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="member()?.name ?? ''" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="!!member()" (visibleChange)="sharing.form.set(null)">
      @if (member(); as own) {
        <div class="stack">
          <p class="line"><ox-passwords-face [name]="own.name" /><span class="muted cut">{{ own.email }}</span></p>
          <div class="line"><p-toggleswitch inputId="passwords-member-runs" [disabled]="own.runs && alone()" [ngModel]="own.runs" (ngModelChange)="sharing.setRuns(circle()!.id, own, $event)" /><label for="passwords-member-runs">Looks after {{ circle()!.name }}{{ own.runs && alone() ? ', and is the only one' : '' }}</label></div>
          @if (circle()!.groups.length) {
            <div class="field" role="group" aria-label="Groups"><span class="label">Groups</span><div class="line wrap picks">@for (group of circle()!.groups; track group.id) { <span class="line"><p-checkbox [inputId]="'passwords-member-' + group.id" [value]="group.id" [ngModel]="own.groups" (ngModelChange)="sharing.member(circle()!.id, own.id, { groups: $event })" /><label [for]="'passwords-member-' + group.id">{{ group.name }}</label></span> }</div></div>
          }
          <div class="field" role="group" aria-label="Vaults"><span class="label">Vaults</span>
            <ul class="rows">
              @for (vault of vaults(); track vault.id) {
                <li><i [class]="vault.icon + ' muted'" aria-hidden="true"></i><span class="two-lines"><span class="cut">{{ vault.name }}</span>@if (through(vault); as text) { <span class="muted small">{{ text }}</span> }</span>
                  @if (manage(vault)) { <ox-passwords-right [label]="'What ' + own.name + ' may do in ' + vault.name" [grouped]="!!through(vault)" [value]="vault.people[own.id] ?? null" (change)="sharing.setRight(vault.id, 'people', own.id, $event)" /> }
                  @else { <span class="muted small">{{ vault.people[own.id] ? rights[vault.people[own.id]].name : through(vault) ? '' : 'No access' }}</span> }</li>
              }
            </ul>
          </div>
        </div>
      }
      <ng-template #footer>@if (!me()) { <p-button class="out" severity="danger" [text]="true" [label]="member()?.state === 'in' ? 'Take them out' : 'Take the invitation back'" (onClick)="remove()" /> }<p-button label="Done" (onClick)="sharing.form.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.picks { gap: 0.5rem 1.25rem; } .rows { border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); } .out { margin-inline-end: auto; }`],
})
export class MemberDialog {
  protected readonly sharing = inject(Sharing);
  protected readonly rights = RIGHTS;
  private readonly form = computed(() => this.sharing.formOf('member'));
  protected readonly circle = computed(() => this.sharing.circle(this.form()?.circle));
  protected readonly member = computed(() => this.circle()?.members.find(({ id }) => id === this.form()!.id));
  protected readonly alone = computed(() => !!this.member() && this.sharing.needed(this.circle()!, this.member()!));
  protected readonly me = computed(() => this.member()?.id === ME);
  protected readonly vaults = computed(() => this.sharing.vaultsOf(this.circle()?.id ?? ''));

  protected manage(vault: Vault): boolean {
    return atLeast(this.sharing.myRight(vault.id), 'manage');
  }
  /** What they have there by being in a group. */
  protected through(vault: Vault): string {
    const groups = this.circle()!.groups.filter(({ id }) => this.member()!.groups.includes(id) && vault.groups[id]);
    return groups.map(({ id, name }) => `${RIGHTS[vault.groups[id]].name}, as ${name}`).join('. ');
  }
  protected remove(): void {
    const [circle, member] = [this.circle()!, this.member()!];
    this.sharing.form.set(null);
    this.sharing.remove(circle.id, member);
  }
}
