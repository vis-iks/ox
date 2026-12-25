import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import type { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Account } from './account';
import { CodeView } from './code-view';
import { daysToEnd } from './card-picture';
import { readKey } from './codes';
import { DIALOG } from './dialog';
import { EditOwn } from './edit-own';
import { EditSites } from './edit-sites';
import { Frame } from './frame';
import { lower } from './jump';
import { LOOK } from './look';
import { domainOf, urlOf } from './matching';
import { type Draft, type FactId, type Kind, ME, OWN, type OwnField, type Site } from './model';
import { type Fact, KINDS, KIND_IDS } from './names';
import { PasswordField } from './password-field';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { makeKeys, printOf } from './ssh';
import { firstName, listed } from './words';

/** The form for everything you keep. Its fields follow from the kind. */
@Component({
  selector: 'ox-passwords-edit',
  imports: [Button, CodeView, DIALOG, EditOwn, EditSites, FormsModule, InputText, PasswordField, Select, Textarea, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="frame.editing()?.id ? 'Change ' + before().name : 'New ' + word()" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(42rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!frame.editing()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="leave(dialog)" #dialog>
      @if (frame.editing(); as start) {
        @let own = draft();
        <form id="passwords-edit" class="stack" (ngSubmit)="save()">
          <div class="two">
            <div class="field" [class.wide]="!!start.id"><label for="passwords-name">Name</label><input #field pInputText fluid id="passwords-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
            @if (!start.id) { <div class="field"><label for="passwords-kind">Kind</label><p-select fluid appendTo="body" inputId="passwords-kind" name="kind" optionLabel="name" optionValue="id" [options]="kinds" [ngModel]="own.kind" (ngModelChange)="set({ kind: $event })" /></div> }
            <div class="field"><label for="passwords-vault">Vault</label><p-select fluid appendTo="body" inputId="passwords-vault" name="vault" optionLabel="name" optionValue="id" [options]="$any(vaults())" [ngModel]="own.vault" (ngModelChange)="set({ vault: $event })" /><span class="muted small">{{ whoElse() }}</span></div>
            <div class="field"><label for="passwords-folder-of">Folder</label><p-select fluid appendTo="body" inputId="passwords-folder-of" name="folder" optionLabel="name" optionValue="id" placeholder="None" [showClear]="true" [options]="$any(safe.folders())" [ngModel]="own.folder" (ngModelChange)="set({ folder: $event ?? null })" /></div>
          </div>

          @if (facts().length) {
            <div class="two">
              @for (fact of facts(); track fact.id) {
                @let key = 'passwords-fact-' + fact.id;
                <div class="field" [class.wide]="fact.wide">
                  <label [for]="key">{{ fact.name }}</label>
                  @if (fact.id === 'password' || (fact.id === 'user' && own.kind === 'login')) { <ox-passwords-field [key]="key" [secret]="fact.id === 'password'" [own]="start.id ?? null" [value]="own.facts[fact.id] ?? ''" (valueChange)="fill(fact.id, $event)" /> }
                  @else if (fact.choices) { <p-select fluid appendTo="body" [inputId]="key" [options]="$any(fact.choices)" placeholder="Not known" [showClear]="true" [ngModel]="own.facts[fact.id] || null" [ngModelOptions]="{ standalone: true }" (ngModelChange)="fill(fact.id, $event ?? '')" /> }
                  @else if (fact.area) { <textarea pTextarea fluid class="code small" rows="3" spellcheck="false" autocomplete="off" [id]="key" [ngModel]="own.facts[fact.id] ?? ''" [ngModelOptions]="{ standalone: true }" (ngModelChange)="fill(fact.id, $event)"></textarea> }
                  @else { <input pInputText fluid autocomplete="off" spellcheck="false" [class.code]="fact.mono" [id]="key" [placeholder]="fact.id === 'code' ? '' : (fact.hint ?? '')" [readonly]="fact.id === 'print'" [ngModel]="own.facts[fact.id] ?? ''" [ngModelOptions]="{ standalone: true }" (ngModelChange)="fill(fact.id, $event)" /> }
                  @if (fact.id === 'code') { @if (own.facts.code && codeWorks()) { <ox-passwords-code [secret]="own.facts.code!" /> } @else { <span class="muted small">{{ fact.hint }}, or its whole otpauth address.</span> } }
                  @if (wrong(fact); as text) { <span class="bad small">{{ text }}</span> }
                </div>
              }
            </div>
          }
          @if (own.kind === 'key') { <div class="line wrap"><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-sparkles" label="Make a new key" (onClick)="newKey()" /><span class="muted small">Made in this browser. Put the public key on the server.</span></div> }
          @if (own.kind === 'login' || own.kind === 'passkey') { <ox-passwords-edit-sites [match]="account.match()" [sites]="own.sites" (sitesChange)="setSites($event)" /> }
          <div class="field"><label for="passwords-notes">{{ own.kind === 'note' ? 'Note' : 'Notes' }}</label><textarea pTextarea fluid id="passwords-notes" name="notes" [rows]="own.kind === 'note' ? 8 : 3" [ngModel]="own.notes" (ngModelChange)="set({ notes: $event })"></textarea></div>
          <ox-passwords-edit-own [fields]="own.own" (fieldsChange)="setOwn($event)" />
          <div class="line again"><p-toggleswitch inputId="passwords-careful" name="again" [ngModel]="own.again" (ngModelChange)="set({ again: $event })" /><label for="passwords-careful">Ask for my main password before it shows anything hidden</label></div>
        </form>
      }
      <ng-template #footer>
        @if (leaving()) { <span class="ask" role="alert">Throw away what you changed?</span><p-button severity="secondary" [text]="true" label="Go on writing" (onClick)="leaving.set(false)" /><p-button severity="danger" label="Throw away" (onClick)="frame.editing.set(null)" /> }
        @else { <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="leave(dialog)" /><p-button [label]="frame.editing()?.id ? 'Save' : 'Add'" [disabled]="!!problem()" [title]="problem() ?? ''" (onClick)="save()" /> }
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.again { align-items: flex-start; } .ask { margin-inline-end: auto; align-self: center; }`],
})
export class ItemDialog {
  protected readonly account = inject(Account);
  protected readonly frame = inject(Frame);
  protected readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly kinds = KIND_IDS.filter((kind) => kind !== 'passkey').map((id) => ({ id, name: KINDS[id].name }));

  protected readonly before = computed<Draft>(() => {
    const start = this.frame.editing();
    const own = this.safe.item(start?.id);
    if (own) return { kind: own.kind, name: own.name, vault: own.vault, folder: own.folder, again: own.again, notes: own.notes, facts: own.facts, sites: own.sites, own: own.own, files: own.files };
    const kind: Kind = start?.kind ?? 'login';
    return { kind, name: '', vault: OWN, folder: null, again: false, notes: '', facts: {}, sites: kind === 'login' ? [{ address: '', match: this.account.match() }] : [], own: [], files: [], ...start?.start };
  });
  protected readonly draft = linkedSignal<Draft>(() => this.before());
  /** You want to go while something is not saved. */
  protected readonly leaving = linkedSignal<unknown, boolean>({ source: this.frame.editing, computation: () => false });
  protected readonly word = computed(() => lower(this.draft().kind));
  protected readonly facts = computed(() => KINDS[this.draft().kind].facts);
  protected readonly vaults = computed(() => this.sharing.open());
  /** Who else can open it there. */
  protected readonly whoElse = computed(() => {
    const names = this.sharing.openers(this.sharing.vault(this.draft().vault)).filter(({ member }) => member.id !== ME).map(({ member }) => firstName(member.name));
    return names.length ? `${names.length > 3 ? `${names.length} others` : listed(names)} can open it too.` : 'Nobody else can open it.';
  });
  protected readonly codeWorks = computed(() => !this.draft().facts.code || !!readKey(this.draft().facts.code!));
  /** What still has to be right before it can be saved. */
  protected readonly problem = computed(() => {
    const { name, sites } = this.draft();
    if (!name.trim() && !sites.some(({ address }) => urlOf(address))) return 'Give it a name first';
    return this.facts().map((fact) => this.wrong(fact)).find(Boolean) ?? (sites.some(({ address, match }) => address.trim() && match !== 'pattern' && !urlOf(address)) ? 'One of the websites is not an address' : null);
  });

  protected wrong({ id }: Fact): string | null {
    const text = this.draft().facts[id]?.trim();
    if (!text) return null;
    if (id === 'code' && !this.codeWorks()) return 'This is not a key for codes: it has only the letters A to Z and the digits 2 to 7';
    if (id === 'ends' && daysToEnd(text) === null) return 'Write it as on the card: 09/28';
    return null;
  }
  protected set(patch: Partial<Draft>): void {
    this.draft.update((own) => ({ ...own, ...patch }));
  }
  protected fill(id: FactId, value: string): void {
    this.set({ facts: { ...this.draft().facts, [id]: value } });
    if (id === 'public') void printOf(value).then((print) => this.set({ facts: { ...this.draft().facts, print: print ?? '' } }));
  }
  protected setSites(sites: readonly Site[]): void {
    this.set({ sites });
  }
  protected setOwn(own: readonly OwnField[]): void {
    this.set({ own });
  }
  protected async newKey(): Promise<void> {
    const keys = await makeKeys(this.draft().name.trim() || 'latchkey');
    if (keys) this.set({ facts: { ...this.draft().facts, ...keys } });
    else this.frame.say('This browser cannot make such a key');
  }

  protected leave(dialog: Dialog): void {
    if (JSON.stringify(this.draft()) === JSON.stringify(this.before())) return this.frame.editing.set(null);
    // It is on its way out already, so it has to be told to stay.
    dialog.visible = true;
    this.leaving.set(true);
  }
  protected save(): void {
    if (this.problem()) return;
    const own = this.draft();
    const allowed = new Set<string>(KINDS[own.kind].facts.map(({ id }) => id));
    const sites = ['login', 'passkey'].includes(own.kind) ? own.sites.filter(({ address }) => address.trim()).map(({ address, match }) => ({ match, address: match === 'pattern' || /^[a-z]+:\/\//i.test(address) ? address.trim() : `https://${address.trim()}` })) : [];
    const facts = Object.fromEntries(Object.entries(own.facts).filter(([id, value]) => allowed.has(id) && value));
    const name = own.name.trim() || domainOf(sites[0]?.address ?? '');
    const done: Draft = { ...own, name, facts, sites, own: own.own.filter((field) => field.name.trim() || field.value) };
    const id = this.frame.editing()!.id;
    this.frame.editing.set(null);
    if (id) this.safe.change(id, done);
    else this.frame.open(this.safe.add(done), 'all');
  }
}
