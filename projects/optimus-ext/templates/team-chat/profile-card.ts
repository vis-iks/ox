import { Component, computed, effect, inject, linkedSignal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { ME, seenAs } from './model';
import { Menus } from './menus';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';

/** Who somebody is, beside the name you pressed: status, roles, your note, and what you can do. */
@Component({
  selector: 'ox-team-chat-profile',
  imports: [ButtonModule, Face, FormsModule, OxFocusBack, Popover, Tag, Textarea, Tool],
  template: `
    <p-popover #panel [ariaLabel]="'Profile of ' + who().name" (onHide)="hidden()">
      <div class="card">
        <div class="top"><ox-team-chat-face [id]="who().id" size="4rem" [presence]="true" /><span class="words"><strong>{{ who().name }}</strong><span class="muted">{{ who().status || presence() }}</span></span></div>
        <p>{{ who().about }}</p>
        <span class="muted">Here since {{ who().since }}</span>
        @if (places.space()) {
          <div class="roles">
            @for (role of places.roles(who().id); track role.id) {
              <p-tag severity="secondary" [rounded]="true"><span class="dot" [style.background]="'var(--p-' + role.color + '-500)'"></span>{{ role.name }}</p-tag>
            } @empty {
              <span class="muted">No roles</span>
            }
          </div>
        }
        @if (who().id !== me) {
          <label for="note">Note, only for you</label>
          <textarea pTextarea id="note" rows="2" placeholder="Write something to remember" [ngModel]="places.notes()[who().id] ?? ''" (ngModelChange)="places.note(who().id, $event)"></textarea>
          <div class="buttons">
            <p-button size="small" icon="pi pi-comment" label="Message" (onClick)="menus.write(who().id)" />
            <p-button size="small" severity="secondary" icon="pi pi-phone" label="Call" (onClick)="menus.call(who().id)" />
            <ox-team-chat-tool icon="pi pi-ellipsis-v" label="More" (click)="more($event)" />
          </div>
        } @else {
          <div class="buttons"><p-button size="small" severity="secondary" icon="pi pi-pencil" label="Edit your profile" (onClick)="view.profile.set(null); view.dialog.set({ kind: 'settings', section: 'profile' })" /></div>
        }
      </div>
    </p-popover>
  `,
  styles: `
    .card { display: grid; gap: 0.625rem; width: min(17rem, 80vw); }
    .top { display: flex; align-items: center; gap: 0.875rem; }
    .words { display: grid; min-width: 0; }
    strong { font-size: 1.125rem; overflow-wrap: anywhere; }
    p { margin: 0; }
    .muted, label { color: var(--p-text-muted-color); font-size: 0.875rem; }
    label { margin-bottom: -0.375rem; }
    .roles { display: flex; flex-wrap: wrap; gap: 0.375rem; }
    .dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
    textarea { width: 100%; box-sizing: border-box; resize: none; }
    .buttons { display: flex; align-items: center; gap: 0.5rem; }
    .buttons ox-team-chat-tool { margin-inline-start: auto; }
  `,
})
export class ProfileCard {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  private readonly panel = viewChild.required(Popover);
  protected readonly me = ME;
  private readonly last = linkedSignal<string | undefined, string>({ source: () => this.view.profile()?.id, computation: (id, last) => id ?? last?.value ?? ME });
  protected readonly who = computed(() => this.places.person(this.last()));
  protected readonly presence = computed(() => seenAs(this.who().presence));

  constructor() {
    effect(() => {
      const profile = this.view.profile();
      untracked(() => {
        const panel = this.panel();
        panel.hide();
        // After the click that asked for it, which would close it again.
        if (profile) setTimeout(() => panel.show(null, profile.at));
      });
    });
  }

  protected hidden(): void {
    if (!this.panel().overlayVisible) this.view.profile.set(null);
  }

  protected more(event: Event): void {
    this.view.menu.set({ items: this.menus.person(this.who().id), at: event.currentTarget as HTMLElement });
  }
}
