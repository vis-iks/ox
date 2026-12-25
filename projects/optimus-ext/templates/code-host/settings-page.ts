import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxSettingRow, type OxSettingsGroup, OxSettingsLayout } from 'optimus-ext/settings-layout';
import { Code } from './code';
import { LOOK } from './look';
import { ME } from './model';
import { Face } from './parts';
import { type MemberRole, Repo } from './repo';
import { slugOf } from './text-tools';

const GROUPS: readonly OxSettingsGroup[] = [
  { items: [{ id: 'general', label: 'General', icon: 'pi pi-cog' }, { id: 'people', label: 'People', icon: 'pi pi-users' }, { id: 'rules', label: 'Merging', icon: 'pi pi-arrow-right-arrow-left' }, { id: 'danger', label: 'Hide or delete', icon: 'pi pi-exclamation-triangle' }] },
];

/** The settings of the repository. */
@Component({
  selector: 'ox-code-host-settings',
  imports: [Button, Dialog, Face, FormsModule, InputText, OxItemPicker, OxSettingRow, OxSettingsLayout, Select, Textarea, ToggleSwitch],
  template: `
    <ox-settings-layout label="Settings" [groups]="groups" [active]="section()" (activeChange)="open($event)">
      <h2 oxSettingsHeader>{{ heading() }}</h2>
      @switch (section()) {
        @case ('general') {
          <ox-setting-row heading="Name" description="Old links keep working for a while."><form class="line" (ngSubmit)="rename()"><input pInputText class="grow" name="name" aria-label="Name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /><p-button type="submit" severity="secondary" [outlined]="true" label="Rename" [disabled]="!fresh() || fresh() === repo.name()" /></form></ox-setting-row>
          <ox-setting-row heading="About" description="One or two sentences, beside the files."><textarea pTextarea rows="3" aria-label="About" [ngModel]="repo.about()" (ngModelChange)="repo.about.set($event)"></textarea></ox-setting-row>
          <ox-setting-row heading="Subjects" description="Helps people find it. Put commas between them."><input pInputText aria-label="Subjects" [ngModel]="repo.topics().join(', ')" (change)="subjects($event)" /></ox-setting-row>
          <ox-setting-row heading="Main branch" description="New pull requests go here, and it opens first."><p-select ariaLabel="Main branch" appendTo="body" [fluid]="true" [options]="branches()" [ngModel]="code.main()" (ngModelChange)="code.main.set($event)" /></ox-setting-row>
        }
        @case ('people') {
          <ul class="rows people">
            @for (member of repo.members(); track member.id) {
              <li><ox-code-host-face [id]="member.id" /><span class="grow"><span class="strong">{{ repo.person(member.id).name }}</span>@if (member.id === me) { <span class="muted small"> you</span> }<br /><span class="muted small">{{ repo.person(member.id).role }}</span></span>
                <p-select size="small" appendTo="body" [ariaLabel]="'What ' + repo.person(member.id).name + ' may do'" [options]="roles" optionLabel="label" optionValue="value" [disabled]="member.id === me" [ngModel]="member.role" (ngModelChange)="allow(member.id, $event)" />
                <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [disabled]="member.id === me" [ariaLabel]="'Remove ' + repo.person(member.id).name" title="Remove" (onClick)="remove(member.id)" />
              </li>
            }
          </ul>
          @if (others().length) { <ox-item-picker label="Add someone" icon="pi pi-user-plus" [items]="others()" [selected]="[]" (selectedChange)="$event[0] && allow($event[0], 'Read')" /> }
        }
        @case ('rules') {
          <ox-setting-row heading="Approvals" description="How many people have to approve a pull request."><p-select ariaLabel="Approvals" appendTo="body" [fluid]="true" optionLabel="label" optionValue="value" [options]="approvals" [ngModel]="repo.rules().reviews" (ngModelChange)="rule({ reviews: $event })" /></ox-setting-row>
          <ox-setting-row heading="Checks have to pass" description="No merging while a check runs or failed."><p-toggleswitch ariaLabel="Checks have to pass" [ngModel]="repo.rules().checks" (ngModelChange)="rule({ checks: $event })" /></ox-setting-row>
          <ox-setting-row heading="Talks have to be resolved" description="Every talk on a line is resolved first."><p-toggleswitch ariaLabel="Talks have to be resolved" [ngModel]="repo.rules().tidy" (ngModelChange)="rule({ tidy: $event })" /></ox-setting-row>
        }
        @case ('danger') {
          <ox-setting-row heading="Who can see it" [description]="repo.secret() ? 'Only the people under People.' : 'Everyone can read the code and the issues.'"><p-button class="act" severity="secondary" [outlined]="true" [icon]="repo.secret() ? 'pi pi-globe' : 'pi pi-lock'" [label]="repo.secret() ? 'Make it public' : 'Make it private'" (onClick)="hide()" /></ox-setting-row>
          <ox-setting-row heading="Delete this repository" description="The code, issues and pull requests are gone for everyone."><p-button class="act" severity="danger" [outlined]="true" icon="pi pi-trash" label="Delete" (onClick)="asking.set(true)" /></ox-setting-row>
        }
      }
    </ox-settings-layout>
    <p-dialog closeAriaLabel="Close" header="Delete this repository?" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="asking()" (visibleChange)="asking.set($event)">
      <form class="stack" (ngSubmit)="destroy()">
        <p>All code, issues and pull requests go away, also for the others. This cannot be undone.</p>
        <div class="field"><label for="typed">Type <code>{{ full() }}</code> to go on</label><input pInputText id="typed" name="typed" autocomplete="off" autofocus [ngModel]="typed()" (ngModelChange)="typed.set($event)" /></div>
        <div class="line end"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="asking.set(false)" /><p-button type="submit" severity="danger" label="Delete this repository" [disabled]="typed().trim() !== full()" /></div>
      </form>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      :host { display: flex; flex-direction: column; min-height: 34rem; }
      input, textarea { box-sizing: border-box; width: 100%; }
      h2 { font-size: 1.125rem; }
      .act { display: flex; justify-content: flex-end; }
      .people { margin-bottom: 1rem; }
      .people > li { padding-inline: 0; }
      .people p-select { width: 11.5rem; }
      .people > li:hover { background: none; }
      @media (max-width: 40rem) { .people > li { flex-wrap: wrap; } .people .grow { flex-basis: calc(100% - 3rem); } .people p-select { flex: 1; margin-inline-start: 2.75rem; } }
    `,
  ],
})
export class SettingsPage {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  protected readonly me = ME;
  protected readonly groups = GROUPS;
  protected readonly roles: { label: string; value: MemberRole }[] = [{ label: 'Can do everything', value: 'Admin' }, { label: 'Can change code', value: 'Write' }, { label: 'Can read', value: 'Read' }];
  protected readonly approvals = [{ label: 'None', value: 0 }, { label: '1 person', value: 1 }, { label: '2 people', value: 2 }];
  protected readonly section = computed(() => this.repo.place().section ?? 'general');
  protected readonly heading = computed(() => GROUPS[0].items.find(({ id }) => id === this.section())?.label);
  protected readonly branches = computed(() => this.code.branches().map(({ name }) => name));
  protected readonly others = computed(() => this.repo.people.filter(({ id }) => !this.repo.members().some((member) => member.id === id)).map(({ id, name, role }) => ({ id, label: name, detail: role })));

  protected readonly name = linkedSignal(() => this.repo.name());
  protected readonly fresh = computed(() => slugOf(this.name()));
  protected readonly full = computed(() => `${this.repo.owner}/${this.repo.name()}`);
  protected readonly asking = signal(false);
  protected readonly typed = linkedSignal(() => (this.asking(), ''));

  protected open(section: string | null): void {
    this.repo.go({ tab: 'settings', section: section ?? undefined });
  }
  protected rename(): void {
    const before = this.repo.name();
    if (!this.fresh() || this.fresh() === before) return;
    this.repo.name.set(this.fresh());
    this.repo.say(`It is called ${this.repo.name()} now`, () => this.repo.name.set(before));
  }
  protected subjects(event: Event): void {
    this.repo.topics.set([...new Set((event.target as HTMLInputElement).value.split(',').map(slugOf).filter(Boolean))]);
  }
  protected rule(patch: Partial<ReturnType<Repo['rules']>>): void {
    this.repo.rules.update((rules) => ({ ...rules, ...patch }));
  }
  protected allow(id: string, role: MemberRole): void {
    this.repo.members.update((all) => (all.some((member) => member.id === id) ? all.map((member) => (member.id === id ? { id, role } : member)) : [...all, { id, role }]));
  }
  protected remove(id: string): void {
    const before = this.repo.members();
    this.repo.members.set(before.filter((member) => member.id !== id));
    this.repo.say(`${this.repo.person(id).name} is removed`, () => this.allow(id, before.find((member) => member.id === id)!.role));
  }
  protected hide(): void {
    this.repo.secret.update((secret) => !secret);
    this.repo.say(this.repo.secret() ? 'Only members can see it now' : 'Everyone can see it now', () => this.repo.secret.update((secret) => !secret));
  }
  protected destroy(): void {
    if (this.typed().trim() !== this.full()) return;
    this.asking.set(false);
    this.repo.deleted.set(true);
  }
}
