import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Desk } from './desk';
import { GivesBack } from './keyboard';
import { LOOK } from './look';
import { Face, Picture } from './parts';
import { People } from './people';
import { count } from './words';

/** Says who a face is. With a name that exists already, it asks whether they are the same person. */
@Component({
  selector: 'ox-photos-name-dialog',
  imports: [AutoComplete, Button, Dialog, Face, FormsModule, GivesBack, Picture],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="person()?.name ? 'Change the name' : 'Who is this?'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="!!person()" (visibleChange)="desk.naming.set(null)">
      @if (person(); as own) {
        <form class="stack" (ngSubmit)="save()">
          <div class="line"><ox-photos-face [person]="own.id" /><div class="some">@for (photo of some(); track photo.id) { <ox-photos-picture [photo]="photo" /> }</div></div>
          <p class="muted small">{{ many() }}</p>
          <div class="field"><label for="photos-person-name">Name</label>
            <p-autocomplete inputId="photos-person-name" name="name" fluid appendTo="body" [showEmptyMessage]="false" [autoOptionFocus]="false" [suggestions]="found()" (completeMethod)="look($event.query)" [ngModel]="name()" (ngModelChange)="name.set($event ?? '')" (onSelect)="name.set($event.value)" />
          </div>
          @if (same(); as other) { <p class="line same" role="status"><ox-photos-face class="small" [person]="other.id" /><span class="grow small">There is a {{ other.name }} already. Is it the same person?</span></p> }
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer>
        @if (person() && !person()!.name) { <p-button class="first" severity="secondary" [text]="true" label="Hide" title="Hide this face" (onClick)="hide()" /> }
        @if (same(); as other) { <p-button severity="secondary" [text]="true" label="Somebody else" (onClick)="rename()" /><p-button label="Same person" (onClick)="join(other.id)" /> } @else { <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.naming.set(null)" /><p-button label="Save" [disabled]="!name().trim()" (onClick)="save()" /> }
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    ox-photos-face { --size: 4.5rem; }
    .same ox-photos-face { --size: 2rem; }
    .line { gap: 1rem; }
    .some { display: grid; flex: 1; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.25rem; }
    .some ox-photos-picture { aspect-ratio: 1; border-radius: var(--p-border-radius-md); }
    .same { padding: 0.625rem 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); }
    .first { margin-inline-end: auto; }
  `],
})
export class NameDialog {
  protected readonly desk = inject(Desk);
  private readonly people = inject(People);
  protected readonly person = computed(() => this.people.person(this.desk.naming()));
  protected readonly name = linkedSignal(() => this.person()?.name ?? '');
  private readonly photos = computed(() => (this.person() ? this.people.photosOf(this.person()!.id) : []));
  protected readonly some = computed(() => this.photos().slice(0, 4));
  protected readonly many = computed(() => `In ${count(this.photos().length, 'photo')}`);
  protected readonly same = computed(() => (this.person() ? this.people.sameName(this.person()!.id, this.name()) : undefined));
  protected readonly found = signal<string[]>([]);

  protected look(words: string): void {
    const own = this.person()?.id;
    this.found.set(this.people.named().filter(({ person }) => person.id !== own && person.name.toLowerCase().includes(words.toLowerCase())).map(({ person }) => person.name));
  }
  protected save(): void {
    if (this.name().trim() && !this.same()) this.rename();
  }
  protected rename(): void {
    const id = this.person()!.id;
    this.desk.naming.set(null);
    this.people.rename(id, this.name());
  }
  /** The person with the name stays; this face goes with them. */
  protected join(other: string): void {
    const id = this.person()!.id;
    this.desk.naming.set(null);
    if (this.desk.place().person === id) this.desk.go({ page: 'people', person: other });
    this.people.merge(other, [id]);
  }
  protected hide(): void {
    const id = this.person()!.id;
    this.desk.naming.set(null);
    this.people.hide([id], true);
  }
}
