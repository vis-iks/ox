import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@openng/optimus-ui/tabs';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Frame } from './frame';
import { LOOK, PAGE } from './look';
import { type Circle, ME, type Vault } from './model';
import { MEMBER_STATES, RIGHTS } from './names';
import { Act, Face, PlaceLink, StateTag } from './parts';
import { Safe } from './safe';
import { Sharing, atLeast } from './sharing';
import { count, firstName, people, shortList } from './words';

/** One family or company: its vaults, its people and, in a company, its groups. */
@Component({
  selector: 'ox-passwords-circle',
  imports: [Act, Button, Face, OxEmptyState, OxTimeAgo, PlaceLink, StateTag, Tab, TabList, TabPanel, TabPanels, Tabs, Tag],
  template: `
    @let own = circle();
    <header class="line wrap">
      <ox-passwords-act icon="pi pi-arrow-left" label="Back to everybody you share with" (press)="frame.show('share')" />
      <div class="grow"><h2>{{ own.name }}</h2><p class="muted small">{{ own.kind === 'family' ? 'Family' : 'Company' }} with {{ many(own.members.length) }}</p></div>
      @if (runs()) { <p-button size="small" icon="pi pi-user-plus" label="Invite" (onClick)="sharing.form.set({ what: 'invite', circle: own.id })" /> }
    </header>
    <p-tabs [value]="part()" (valueChange)="frame.go({ page: 'share', circle: own.id, part: $any($event) })">
      <p-tablist><p-tab value="vaults">Vaults</p-tab><p-tab value="people">People{{ ready() ? ' (' + ready() + ' waiting)' : '' }}</p-tab>@if (own.kind === 'company') { <p-tab value="groups">Groups</p-tab> }</p-tablist>
      <p-tabpanels>
        <p-tabpanel value="vaults">
          <div class="box"><ul class="rows">
            @for (vault of vaults(); track vault.id) {
              <li>
                <i [class]="vault.icon + ' muted'" aria-hidden="true"></i>
                <span class="two-lines">@if (sharing.myRight(vault.id)) { <a class="link cut strong" [oxPlace]="{ page: 'vault', view: $any('vault:' + vault.id) }">{{ vault.name }}</a> } @else { <span class="cut strong">{{ vault.name }}</span> }<span class="muted small">{{ who(vault) }}</span></span>
                <span class="muted small right">{{ mine(vault) }}</span>
                @if (manage(vault)) { <p-button size="small" severity="secondary" [outlined]="true" label="Who can open it" [ariaLabel]="'Who can open ' + vault.name" (onClick)="sharing.form.set({ what: 'vault', circle: own.id, id: vault.id })" /> }
              </li>
            }
          </ul></div>
          @if (runs()) { <p-button class="add" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New vault" (onClick)="sharing.form.set({ what: 'vault', circle: own.id })" /> }
        </p-tabpanel>
        <p-tabpanel value="people">
          <div class="box"><ul class="rows">
            @for (member of own.members; track member.id) {
              <li>
                <ox-passwords-face [name]="member.name" />
                <span class="two-lines">@if (runs()) { <button type="button" class="link cut strong" (click)="sharing.form.set({ what: 'member', circle: own.id, id: member.id })">{{ member.name }}{{ member.id === me ? ' (you)' : '' }}</button> } @else { <span class="cut strong">{{ member.name }}{{ member.id === me ? ' (you)' : '' }}</span> }
                  <span class="muted small cut">{{ member.email }}</span></span>
                <span class="line wrap end tags">
                  @for (group of groupsOf(member.groups); track group) { <span class="muted small">{{ group }}</span> }
                  @if (member.runs) { <p-tag severity="secondary" value="Looks after it" /> }
                  @if (states[member.state]; as state) { <ox-passwords-state [state]="state" />@if (member.state === 'invited') { <span class="muted small"><ox-time-ago [at]="member.since" /></span> } }
                </span>
                @if (runs() && member.state === 'ready') { <p-button size="small" label="Let in" [ariaLabel]="'Let ' + member.name + ' in'" (onClick)="sharing.form.set({ what: 'letIn', circle: own.id, id: member.id })" /> }
                @if (runs() && member.state === 'invited') { <p-button size="small" severity="secondary" [text]="true" label="Mail again" [ariaLabel]="'Mail ' + member.name + ' again'" (onClick)="again(member.id, member.email)" /> }
              </li>
            }
          </ul></div>
        </p-tabpanel>
        @if (own.kind === 'company') {
          <p-tabpanel value="groups">
            @if (own.groups.length) {
              <div class="box"><ul class="rows">
                @for (group of own.groups; track group.id) { <li><i class="pi pi-users muted" aria-hidden="true"></i><span class="two-lines">@if (runs()) { <button type="button" class="link cut strong" (click)="sharing.form.set({ what: 'group', circle: own.id, id: group.id })">{{ group.name }}</button> } @else { <span class="strong">{{ group.name }}</span> }<span class="muted small">{{ names(group.id) }}</span></span><span class="muted small right">{{ opens(group.id) }}</span></li> }
              </ul></div>
            } @else { <ox-empty-state kind="empty" title="No groups yet" icon="pi pi-users" text="Give a vault to a group once, and everybody who joins it can open it." [showActionButton]="false" /> }
            @if (runs()) { <p-button class="add" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New group" (onClick)="sharing.form.set({ what: 'group', circle: own.id })" /> }
          </p-tabpanel>
        }
      </p-tabpanels>
    </p-tabs>
  `,
  styles: [LOOK, PAGE, `
    p-tabpanels { display: block; --p-tabs-tabpanel-padding: 1rem 0 0; }
    .right { max-width: 14rem; text-align: end; }
    .tags { flex: none; max-width: 45%; }
    .add { display: inline-block; margin-top: 0.5rem; }
    .rows .pi { width: 1.25rem; text-align: center; }
    @container ox-passwords (max-width: 40rem) { .rows > li { flex-wrap: wrap; } .rows .two-lines { flex-basis: 12rem; } .right { max-width: none; } .tags { max-width: none; } }
  `],
})
export class CircleView {
  protected readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly sharing = inject(Sharing);
  readonly circle = input.required<Circle>();
  protected readonly me = ME;
  protected readonly many = people;
  protected readonly states = MEMBER_STATES;
  protected readonly runs = computed(() => this.sharing.runs(this.circle()));
  protected readonly ready = computed(() => this.circle().members.filter(({ state }) => state === 'ready').length);
  private readonly id = computed(() => this.circle().id);
  /** Where it opens: on the people when somebody is waiting there. It stays there when nobody is any more. */
  private readonly first = linkedSignal<string, string>({ source: this.id, computation: () => untracked(() => (this.ready() && this.runs() ? 'people' : 'vaults')) });
  protected readonly part = computed(() => this.frame.place().part ?? this.first());
  protected readonly vaults = computed(() => this.sharing.vaultsOf(this.circle().id));

  protected manage(vault: Vault): boolean {
    return atLeast(this.sharing.myRight(vault.id), 'manage');
  }
  protected who(vault: Vault): string {
    return shortList(this.sharing.openers(vault).map(({ member }) => (member.id === ME ? 'you' : firstName(member.name))), 4).replace(/^./, (sign) => sign.toUpperCase());
  }
  protected mine(vault: Vault): string {
    const right = this.sharing.myRight(vault.id);
    if (!right) return 'Not for you';
    const many = count(this.safe.live().filter((item) => item.vault === vault.id).length, 'item');
    return right === 'manage' ? many : `${many}. You: ${RIGHTS[right].name.toLowerCase()}`;
  }
  protected groupsOf(ids: readonly string[]): readonly string[] {
    return this.circle().groups.filter(({ id }) => ids.includes(id)).map(({ name }) => name);
  }
  protected names(group: string): string {
    return shortList(this.circle().members.filter(({ groups }) => groups.includes(group)).map(({ name }) => firstName(name)), 5) || 'Nobody yet';
  }
  protected opens(group: string): string {
    return this.vaults().filter(({ groups }) => groups[group]).map(({ name, groups }) => `${name}: ${RIGHTS[groups[group]].name.toLowerCase()}`).join(', ') || 'No vaults yet';
  }
  protected again(id: string, email: string): void {
    this.sharing.member(this.circle().id, id, { since: new Date().toISOString() });
    this.frame.say(`Sent ${email} another mail`);
  }
}
