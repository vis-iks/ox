import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Albums } from './albums';
import { FIELDS, LOOK } from './look';
import { Face } from './parts';
import { People } from './people';

/** What people wrote about an album, or about one photo in it. */
@Component({
  selector: 'ox-photos-talk',
  imports: [Button, Face, FormsModule, InputText, OxTimeAgo],
  template: `
    @if (open()) {
      <h3>Comments</h3>
      <ul class="stack">
        @for (own of remarks(); track own.id) {
          <li><ox-photos-face [contact]="own.who" /><div class="grow"><p class="line small"><strong class="cut">{{ people.contact(own.who).name }}</strong><ox-time-ago class="muted" [at]="own.at" /></p><p class="text">{{ own.text }}</p></div>
            @if (own.who === 'me' || mine()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove the comment of ' + people.contact(own.who).name" title="Remove" (onClick)="albums.unsay(album(), own.id)" /> }
          </li>
        } @empty { <li class="muted small">Nobody wrote anything yet.</li> }
      </ul>
      <form (ngSubmit)="say()"><input pInputText class="grow" name="text" autocomplete="off" aria-label="Write a comment" placeholder="Write a comment" [ngModel]="text()" (ngModelChange)="text.set($event)" /><p-button type="submit" icon="pi pi-send" ariaLabel="Send" title="Send" [disabled]="!text().trim()" /></form>
    }
  `,
  styles: [LOOK, FIELDS, `
    :host { display: grid; gap: 0.75rem; }
    :host:empty { display: none; }
    h3 { font-size: 0.875rem; }
    li { display: flex; align-items: flex-start; gap: 0.625rem; }
    .text { overflow-wrap: anywhere; }
    form { display: flex; gap: 0.5rem; }
  `],
})
export class Talk {
  protected readonly albums = inject(Albums);
  protected readonly people = inject(People);
  readonly album = input.required<string>();
  readonly photo = input<string>();
  protected readonly text = signal('');
  private readonly own = computed(() => this.albums.album(this.album()));
  protected readonly mine = computed(() => this.own()?.owner === 'me');
  protected readonly open = computed(() => !!this.own()?.talk && (!!this.own()!.members.length || !this.mine()));
  protected readonly remarks = computed(() => (this.own()?.remarks ?? []).filter((own) => own.photo === this.photo()));

  protected say(): void {
    this.albums.say(this.album(), this.text(), this.photo());
    this.text.set('');
  }
}
