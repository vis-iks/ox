import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxCopyField } from 'optimus-ext/copy-field';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { PersonName, hrefOf } from './parts';

/** Who may read a page and who may change it. A page can be closed further than its space, and what is under it closes too. */
@Component({
  selector: 'ox-wiki-share',
  imports: [Button, Dialog, FormsModule, MultiSelect, OxCopyField, PersonName, Select, ToggleSwitch],
  template: `
    <p-dialog modal header="Who can see it" closeAriaLabel="Close" [draggable]="false" [visible]="!!doc()" (visibleChange)="$event || desk.sharing.set(null)" [style]="{ width: 'min(32rem, 94vw)' }">
      @if (doc(); as own) {
        <div class="stack">
          <ox-copy-field ariaLabel="Link to the page" [value]="link()" />
          <div class="field">
            <label for="share-who">In the company</label>
            <p-select inputId="share-who" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="ways()" [disabled]="!manages()" [ngModel]="way()" (ngModelChange)="close($event)" />
          </div>
          @if (way() !== 'open') {
            <div class="field">
              <label for="share-some">{{ way() === 'read' ? 'Who can read it' : 'Who can change it' }}</label>
              <p-multiselect inputId="share-some" fluid filter appendTo="body" display="chip" optionLabel="name" optionValue="id" [showToggleAll]="false" [options]="people()" [disabled]="!manages()" [ngModel]="chosen()" (ngModelChange)="allow($event)" />
            </div>
          }
          <details><summary>{{ readers().length }} people can read it, {{ writers() }} can change it</summary><ul>@for (one of readers(); track one.id) { <li class="line"><ox-wiki-person class="grow" small [id]="one.id" /><span class="muted small">{{ one.right }}</span></li> }</ul></details>
          <label class="line out"><p-toggleswitch [disabled]="!manages() || !!own.only.read" [ngModel]="own.shared" (ngModelChange)="pages.change(own.id, { shared: $event })" /><span><span class="strong">Also outside the company</span><span class="muted small text">{{ own.only.read ? 'Not for a page that only some can read' : own.shared ? 'Everybody with the link can read it, without signing in' : 'For a supplier or a new colleague' }}</span></span></label>
        </div>
      }
      <ng-template #footer><p-button label="Done" (onClick)="desk.sharing.set(null)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `summary { cursor: pointer; } details li { min-height: 2.25rem; } details ul { margin-top: 0.5rem; } .text { display: block; } .out { gap: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); }`],
})
export class ShareDialog {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly doc = computed(() => this.pages.doc(this.desk.sharing()) ?? null);
  protected readonly manages = computed(() => !!this.doc() && (this.pages.may(this.doc()!, 'manage') || this.doc()!.owner === this.desk.viewer()));
  protected readonly link = computed(() => `${location.href.split('#')[0]}${hrefOf({ route: 'page', page: this.doc()!.id })}`);
  private readonly space = computed(() => this.pages.space(this.doc()!.space));
  protected readonly ways = computed(() => [{ id: 'open', name: `Everybody who can see ${this.space().name}` }, { id: 'write', name: 'Everybody can read it, only some can change it' }, { id: 'read', name: 'Only some can see it' }]);
  protected readonly way = computed(() => (this.doc()!.only.read ? 'read' : this.doc()!.only.write ? 'write' : 'open'));
  protected readonly chosen = computed(() => [...(this.doc()!.only.read ?? this.doc()!.only.write ?? [])]);
  /** Only those who can do it in the space: a page cannot open what its space closes. */
  protected readonly people = computed(() => this.desk.people.filter(({ id }) => {
    const right = this.pages.rightIn(this.space(), id);
    return right && (this.way() === 'read' || right !== 'read');
  }).map(({ id, name }) => ({ id, name })));
  protected readonly readers = computed(() => this.desk.people.filter(({ id }) => this.pages.may(this.doc()!, 'read', id)).map(({ id }) => ({ id, right: this.pages.may(this.doc()!, 'manage', id) ? 'Manages' : this.pages.may(this.doc()!, 'write', id) ? 'Writes' : 'Reads' })));
  protected readonly writers = computed(() => this.readers().filter(({ right }) => right !== 'Reads').length);

  protected close(way: string): void {
    // You always stay on the list yourself.
    const some = [...new Set([this.doc()!.owner, this.desk.viewer()])];
    this.set({ read: way === 'read' ? some : null, write: way === 'write' ? some : null });
  }
  protected allow(ids: readonly string[]): void {
    const some = [...new Set([this.doc()!.owner, ...ids])];
    this.set(this.way() === 'read' ? { read: some, write: null } : { read: null, write: some });
  }
  private set(only: Doc['only']): void {
    this.pages.change(this.doc()!.id, { only, ...(only.read ? { shared: false } : {}) });
  }
}
