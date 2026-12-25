import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { FormsModule } from '@angular/forms';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { Desk } from './desk';
import { LOOK, PAGE } from './look';
import { Nothing } from './nothing';
import { Face, PlaceLink } from './parts';
import { People } from './people';
import { count } from './words';

/** Everybody who was recognised. Faces without a name come first, because naming them is what makes the rest work. */
@Component({
  selector: 'ox-photos-people',
  imports: [Button, Checkbox, Face, FormsModule, Nothing, OxSelectionBar, PlaceLink],
  template: `
    @if (people.nameless().length && !hiding()) {
      <section><div><h2>Who are these?</h2><p class="muted">With a name you can search for them, also together with somebody else.</p></div>
        <ul class="new">@for (own of people.nameless(); track own.person.id) { <li><button type="button" (click)="choosing() ? toggle(own.person.id) : desk.naming.set(own.person.id)" [attr.aria-pressed]="choosing() ? chosen().includes(own.person.id) : null"><ox-photos-face [person]="own.person.id" /><span>{{ choosing() ? 'Choose' : 'Add a name' }}</span><span class="muted small">{{ many(own.photos.length) }}</span></button></li> }</ul>
      </section>
    }
    <section>
      <div class="line wrap"><h2 class="grow">{{ hiding() ? 'Hidden faces' : names() }}</h2>
        @if (hidden().length || hiding()) { <p-button size="small" severity="secondary" [text]="true" [icon]="hiding() ? 'pi pi-arrow-left' : 'pi pi-eye-slash'" [label]="hiding() ? 'Back' : hidden().length + ' hidden'" (onClick)="hiding.set(!hiding()); stop()" /> }
        <p-button size="small" severity="secondary" [outlined]="true" [icon]="choosing() ? 'pi pi-times' : 'pi pi-check-square'" [label]="choosing() ? 'Done' : 'Merge or hide'" (onClick)="choosing() ? stop() : choosing.set(true)" />
      </div>
      <ul class="known">
        @for (own of listed(); track own.person.id) {
          <li [class.on]="chosen().includes(own.person.id)">
            <a [oxPlace]="{ page: 'people', person: own.person.id }" (click)="choosing() && take($event, own.person.id)"><ox-photos-face [person]="own.person.id" /><span class="name">{{ own.person.name || 'No name yet' }}</span><span class="muted small">{{ many(own.photos.length) }}</span></a>
            @if (choosing()) { <p-checkbox class="mark" binary [ariaLabel]="own.person.name || 'No name yet'" [ngModel]="chosen().includes(own.person.id)" (ngModelChange)="toggle(own.person.id)" /> }
            @else if (own.person.name && !hiding()) { <button type="button" class="mark star" [attr.aria-pressed]="own.person.favourite" [attr.aria-label]="'Keep ' + own.person.name + ' in front'" title="Keep in front" (click)="people.favourite(own.person.id, !own.person.favourite)"><i [class]="own.person.favourite ? 'pi pi-star-fill' : 'pi pi-star'" aria-hidden="true"></i></button> }
          </li>
        } @empty { <li class="all"><ox-photos-nothing icon="pi pi-users" [title]="hiding() ? 'Nobody is hidden' : 'Nobody has a name yet'" [text]="hiding() ? '' : 'Start with the faces above.'" /></li> }
      </ul>
    </section>
    <ox-selection-bar floating [count]="chosen().length" [countLabel]="phone() ? '' + chosen().length : chosenWords()" [clearLabel]="phone() ? 'None' : null" (onClear)="chosen.set([])">
      @if (hiding()) { <p-button size="small" [text]="true" icon="pi pi-eye" label="Show again" (onClick)="hide(false)" /> }
      @else {
        <p-button size="small" [text]="true" icon="pi pi-users" [label]="phone() ? 'Same person' : 'They are one person'" [disabled]="chosen().length < 2" (onClick)="merge()" />
        <p-button size="small" [text]="true" icon="pi pi-eye-slash" label="Hide" (onClick)="hide(true)" />
      }
    </ox-selection-bar>
  `,
  styles: [LOOK, PAGE, `
    :host { position: relative; }
    section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; margin-bottom: 2.5rem; }
    .new { display: flex; gap: 1rem; overflow-x: auto; padding: 0.25rem; margin: -0.25rem; }
    .known { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 1.75rem 1rem; }
    .all { grid-column: 1 / -1; }
    li { position: relative; }
    .new button, .known a { display: grid; justify-items: center; gap: 0.125rem; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: center; text-decoration: none; cursor: pointer; border-radius: var(--p-content-border-radius); }
    .new button { width: 7rem; }
    .new ox-photos-face { --size: 5.5rem; margin-bottom: 0.5rem; }
    .new button > span:first-of-type { color: var(--p-primary-color); font-weight: 600; }
    .known ox-photos-face { --size: 8rem; margin-bottom: 0.625rem; }
    .on ox-photos-face, .new [aria-pressed='true'] ox-photos-face { outline: 3px solid var(--p-primary-color); outline-offset: 2px; }
    .name { font-weight: 600; overflow-wrap: anywhere; }
    .known a:hover .name { color: var(--p-primary-color); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 2px; }
    .mark { position: absolute; inset: 0 calc(50% - 4rem) auto auto; }
    .star { display: grid; place-content: center; width: 2rem; height: 2rem; padding: 0; border: 0; border-radius: 50%; background: var(--p-content-background); color: var(--p-text-muted-color); cursor: pointer; opacity: 0; }
    .star[aria-pressed='true'] { color: light-dark(var(--p-yellow-600), var(--p-yellow-400)); }
    li:hover .star, .star:focus-visible, .star[aria-pressed='true'] { opacity: 1; }
    @media (max-width: 40rem) { .known { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem 0.5rem; } .known ox-photos-face { --size: 5.5rem; } .mark { inset-inline-end: calc(50% - 2.75rem); } }
  `],
})
export class PeoplePage {
  protected readonly phone = injectScreen().phone;
  protected readonly desk = inject(Desk);
  protected readonly people = inject(People);
  protected readonly choosing = signal(false);
  protected readonly hiding = signal(false);
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly hidden = computed(() => this.people.known().filter(({ person }) => person.hidden));
  protected readonly listed = computed(() => (this.hiding() ? this.hidden() : this.people.named()));
  protected readonly names = computed(() => count(this.people.named().length, 'person', 'people'));
  protected readonly chosenWords = computed(() => count(this.chosen().length, 'person', 'people'));
  protected readonly many = (many: number): string => count(many, 'photo');

  protected toggle(id: string): void {
    this.chosen.update((all) => (all.includes(id) ? all.filter((own) => own !== id) : [...all, id]));
  }
  /** While choosing, a press on a face does not open it. */
  protected take(event: MouseEvent, id: string): void {
    event.preventDefault();
    event.stopImmediatePropagation();
    this.toggle(id);
  }
  protected stop(): void {
    this.choosing.set(false);
    this.chosen.set([]);
  }
  /** Whoever has a name and the most photos stays; the others go with them. */
  protected merge(): void {
    const all = this.people.known().filter(({ person }) => this.chosen().includes(person.id)).sort((a, b) => Number(!!b.person.name) - Number(!!a.person.name) || b.photos.length - a.photos.length);
    this.people.merge(all[0].person.id, all.map(({ person }) => person.id));
    this.stop();
  }
  protected hide(on: boolean): void {
    this.people.hide(this.chosen(), on);
    this.stop();
  }
}
