import { Component, computed, inject, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type PickerItem, OxItemPicker } from 'optimus-ext/item-picker';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { ME } from './model';
import { Face } from './parts';
import { RightSelect } from './right-select';
import { Safe } from './safe';
import { Sharing } from './sharing';

const ICONS = ['pi pi-home', 'pi pi-briefcase', 'pi pi-users', 'pi pi-video', 'pi pi-shopping-cart', 'pi pi-building-columns', 'pi pi-server', 'pi pi-heart'].map((icon) => ({ icon, name: icon.replace('pi pi-', '').replaceAll('-', ' ') }));

/** A shared vault: its name, and who may do what in it. Rights work at once, the name with Save. */
@Component({
  selector: 'ox-passwords-vault-form',
  imports: [Button, DIALOG, Face, FormsModule, InputText, OxItemPicker, RightSelect, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="vault()?.name ?? 'New vault'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [visible]="!!circle()" (visibleChange)="sharing.form.set(null)">
      @if (circle(); as circle) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="passwords-vault-name">Name</label><input pInputText fluid id="passwords-vault-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <div class="field"><span class="label">Picture</span><p-selectbutton size="small" optionLabel="name" optionValue="icon" aria-label="Picture" [allowEmpty]="false" [options]="icons" [ngModel]="icon()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="icon.set($event)"><ng-template #item let-own><i [class]="own.icon" [attr.aria-label]="own.name" role="img"></i></ng-template></p-selectbutton></div>
          @if (vault(); as own) {
            <section class="box" aria-label="Who can open it">
              <header><h3 class="grow">Who can open it</h3><ox-item-picker label="Add somebody" icon="pi pi-user-plus" [items]="rest()" [selected]="none()" (selectedChange)="give($event)" /></header>
              <ul class="rows">
                @for (group of groups(); track group.id) { <li><span class="group" aria-hidden="true"><i class="pi pi-users"></i></span><span class="two-lines"><span class="cut">{{ group.name }}</span><span class="muted small">{{ group.many }} in this group</span></span><ox-passwords-right [label]="'What ' + group.name + ' may do'" [value]="own.groups[group.id]" (change)="sharing.setRight(own.id, 'groups', group.id, $event)" /></li> }
                @for (member of named(); track member.id) { <li><ox-passwords-face [name]="member.name" /><span class="two-lines"><span class="cut">{{ member.name }}{{ member.id === me ? ' (you)' : '' }}</span>@if (member.state !== 'in') { <span class="muted small">Not in yet</span> }</span><ox-passwords-right [label]="'What ' + member.name + ' may do'" [value]="own.people[member.id]" (change)="sharing.setRight(own.id, 'people', member.id, $event)" /></li> }
              </ul>
            </section>
          } @else { <p class="muted small">Only you can open it at first. Then you say who else can, of {{ circle.name }}.</p> }
        </form>
      }
      <ng-template #footer>@if (vault()) { <p-button class="out" severity="danger" [text]="true" label="Delete the vault" (onClick)="remove()" /> }<p-button severity="secondary" [text]="true" label="Cancel" (onClick)="sharing.form.set(null)" /><p-button [label]="vault() ? 'Save' : 'Make it'" [disabled]="!name().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.group { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; background: var(--p-content-hover-background); } .out { margin-inline-end: auto; }`],
})
export class VaultDialog {
  private readonly safe = inject(Safe);
  protected readonly sharing = inject(Sharing);
  protected readonly icons = ICONS;
  protected readonly me = ME;
  private readonly form = computed(() => this.sharing.formOf('vault'));
  protected readonly circle = computed(() => this.sharing.circle(this.form()?.circle));
  protected readonly vault = computed(() => (this.form()?.id ? this.sharing.vault(this.form()!.id!) : undefined));
  protected readonly name = linkedSignal(() => this.start()?.name ?? '');
  protected readonly icon = linkedSignal(() => this.start()?.icon ?? 'pi pi-briefcase');
  /** The vault as it was when the form opened: giving a right to somebody does not take back what you typed. */
  private readonly start = linkedSignal<unknown, ReturnType<typeof this.vault>>({ source: this.form, computation: () => untracked(this.sharing.vaults).find(({ id }) => id === this.form()?.id) });
  protected readonly groups = computed(() => (this.circle()?.groups ?? []).filter(({ id }) => this.vault()?.groups[id]).map((group) => ({ ...group, many: this.circle()!.members.filter(({ groups }) => groups.includes(group.id)).length })));
  protected readonly named = computed(() => (this.circle()?.members ?? []).filter(({ id }) => this.vault()?.people[id]));
  protected readonly rest = computed<readonly PickerItem[]>(() => [
    ...(this.circle()?.groups ?? []).filter(({ id }) => !this.vault()?.groups[id]).map(({ id, name }) => ({ id: `groups:${id}`, label: name, detail: 'Group', icon: 'pi pi-users' })),
    ...(this.circle()?.members ?? []).filter(({ id }) => !this.vault()?.people[id]).map(({ id, name, email }) => ({ id: `people:${id}`, label: name, detail: email, icon: 'pi pi-user' })),
  ]);

  /** The list only gives: nothing in it stays picked. */
  protected readonly none = signal<readonly string[]>([]);

  /** Whoever is new begins with looking. */
  protected give([picked]: readonly string[]): void {
    this.none.set([]);
    const [who, id] = picked?.split(':') ?? [];
    if (id) this.sharing.setRight(this.vault()!.id, who as 'people' | 'groups', id, 'see');
  }
  protected save(): void {
    const name = this.name().trim();
    if (!name) return;
    const [circle, id] = [this.circle()!.id, this.vault()?.id];
    if (id) {
      this.sharing.changeVault(id, { name, icon: this.icon() });
      this.sharing.form.set(null);
    } else this.sharing.form.set({ what: 'vault', circle, id: this.sharing.addVault(circle, name, this.icon()) });
  }
  protected remove(): void {
    const { id } = this.vault()!;
    this.sharing.form.set(null);
    this.safe.removeVault(id);
  }
}
