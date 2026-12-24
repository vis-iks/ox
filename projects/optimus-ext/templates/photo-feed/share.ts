import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxNameColor } from 'optimus-ext/name-color';
import { plainToRichText } from 'optimus-ext/rich-text';
import { PhotoStore } from './store';
import { copy } from './talk';

/** Sends a post to one or more people, or puts it in your story. */
@Component({
  selector: 'ox-photo-share',
  imports: [Avatar, Button, Dialog, FormsModule, InputText, OxNameColor],
  template: `
    <p-dialog header="Send to" [modal]="true" [draggable]="false" [dismissableMask]="true" [style]="{ width: 'min(27rem, calc(100vw - 2rem))' }" [visible]="!!store.sharing()" (visibleChange)="store.sharing.set(null)" appendTo="body">
      <input pInputText type="search" [fluid]="true" placeholder="Search" aria-label="Search" [(ngModel)]="text" />
      <div class="people" role="group" aria-label="People">
        @for (person of people(); track person.id) {
          @let on = chosen().includes(person.id);
          <button type="button" [attr.aria-pressed]="on" (click)="toggle(person.id)">
            <span class="face"><p-avatar shape="circle" size="large" [label]="person.name.charAt(0)" [oxNameColor]="person.name" />@if (on) {<i class="pi pi-check" aria-hidden="true"></i>}</span>{{ person.name }}
          </button>
        }
      </div>
      <div class="end">
        @if (chosen().length) {
          <input pInputText [fluid]="true" placeholder="Say something with it" aria-label="Message" [(ngModel)]="message" (keydown.enter)="send()" />
          <p-button label="Send" (onClick)="send()" />
        } @else {
          <p-button size="small" severity="secondary" icon="pi pi-link" label="Copy the link" (onClick)="link()" />
          <p-button size="small" severity="secondary" icon="pi pi-plus-circle" label="In your story" (onClick)="story()" />
        }
      </div>
    </p-dialog>
  `,
  styles: `
    .people { display: grid; grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr)); gap: 0.5rem; max-height: 20rem; min-height: 9rem; margin: 1rem 0; align-content: start; overflow-y: auto; }
    .people button { display: grid; justify-items: center; gap: 0.375rem; padding: 0.625rem 0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .people button:hover { background: var(--p-content-hover-background); }
    .people [aria-pressed='true'] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .people button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .face { position: relative; }
    .face i { position: absolute; right: -0.25rem; bottom: -0.25rem; display: grid; place-items: center; width: 1.25rem; height: 1.25rem; border-radius: 50%; background: var(--p-primary-color); color: var(--p-primary-contrast-color); font-size: 0.625rem; }
    .end { display: flex; gap: 0.5rem; }
  `,
})
export class PhotoShare {
  protected readonly store = inject(PhotoStore);
  protected readonly text = linkedSignal({ source: this.store.sharing, computation: () => '' });
  protected readonly message = linkedSignal({ source: this.store.sharing, computation: () => '' });
  protected readonly chosen = linkedSignal<unknown, readonly string[]>({ source: this.store.sharing, computation: () => [] });
  /** Whom you talked with last comes first. */
  protected readonly people = computed(() => {
    const talked = this.store.chats().flatMap((chat) => chat.people);
    const place = (id: string) => (talked.includes(id) ? talked.indexOf(id) : 99);
    return this.store.people().filter((person) => person.id !== this.store.me && !this.store.blocked().includes(person.id) && person.name.toLowerCase().includes(this.text().trim().toLowerCase())).sort((a, b) => place(a.id) - place(b.id));
  });

  protected toggle(id: string): void {
    this.chosen.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected send(): void {
    const post = this.store.sharing()!;
    for (const id of this.chosen()) this.store.send(this.store.chatWith([id]), { post: post.id, html: plainToRichText(this.message().trim()) });
    this.store.say(this.chosen().length === 1 ? `Sent to ${this.store.person(this.chosen()[0]).name}` : `Sent to ${this.chosen().length} people`);
    this.store.sharing.set(null);
  }

  protected link(): void {
    void copy(`https://photos.example/p/${this.store.sharing()!.id}`).then((done) => this.store.say(done ? 'Link copied' : 'Could not copy the link'));
    this.store.sharing.set(null);
  }

  protected story(): void {
    this.store.addSlide(this.store.sharing()!.pictures[0]);
    this.store.sharing.set(null);
  }
}
