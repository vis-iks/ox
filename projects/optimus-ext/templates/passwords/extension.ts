import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Acts } from './acts';
import { finds, wordsOf } from './filters';
import { Frame } from './frame';
import { Lock } from './lock';
import { LOOK } from './look';
import { MakerView } from './maker-view';
import { domainOf } from './matching';
import { Act, Picture } from './parts';
import { Safe } from './safe';
import { Visiting } from './visiting';
import { byName } from './words';

/** The small window of the browser extension: what fits this page, everything else, and the generator. */
@Component({
  selector: 'ox-passwords-extension',
  imports: [Act, Button, FormsModule, InputText, MakerView, Message, Picture, SelectButton],
  template: `
    <header class="line"><i class="pi pi-key" aria-hidden="true"></i><h2 class="sub grow">Latchkey</h2><ox-passwords-act icon="pi pi-window-maximize" label="Open the whole vault" (press)="frame.show('vault')" /><ox-passwords-act icon="pi pi-lock" label="Lock" (press)="lock.lock()" /></header>
    <p-selectbutton size="small" optionLabel="name" optionValue="id" aria-label="What to show" [allowEmpty]="false" [options]="tabs" [ngModel]="tab()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="tab.set($event)" />
    @switch (tab()) {
      @case ('page') {
        @if (visiting.fake(); as own) {
          <p-message severity="error" icon="pi pi-exclamation-triangle">This looks like {{ own.name }}, but it is not. Your login belongs to {{ domain(own.sites[0].address) }}, and this is {{ domain(visiting.page().address) }}. Nothing is filled in here.</p-message>
        }
        <ul>
          @for (item of visiting.fitting(); track item.id) {
            <li class="line"><ox-passwords-picture [item]="item" /><span class="two-lines"><span class="cut strong">{{ item.name }}</span><span class="cut muted small">{{ item.facts.user }}</span></span><p-button size="small" [label]="visiting.step() === 'code' ? 'Fill in the code' : 'Fill in'" [disabled]="visiting.step() === 'in' || (visiting.step() === 'code' && !item.facts.code)" (onClick)="visiting.fill(item)" /></li>
          }
          @for (item of visiting.passkeys(); track item.id) {
            <li class="line"><ox-passwords-picture [item]="item" /><span class="two-lines"><span class="cut strong">{{ item.name }}</span><span class="cut muted small">Passkey</span></span><p-button size="small" severity="secondary" [outlined]="true" label="Sign in" [ariaLabel]="'Sign in to ' + item.name + ' with the passkey'" [disabled]="visiting.step() !== 'form'" (onClick)="visiting.usePasskey(item)" /></li>
          }
        </ul>
        @if (!visiting.fitting().length && !visiting.fake()) { <p class="muted small">Nothing in your vault fits {{ domain(visiting.page().address) }}.@if (visiting.page().kind === 'new') { Make a password for it, and sign up. }</p>@if (visiting.page().kind === 'new') { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-sparkles" label="Make a password" (onClick)="tab.set('make')" /> } }
      }
      @case ('all') {
        <input pInputText fluid pSize="small" type="search" placeholder="Search" aria-label="Search in the vault" [ngModel]="search()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="search.set($event)" />
        <ul>
          @for (item of found(); track item.id) {
            <li class="line"><ox-passwords-picture class="small" [item]="item" /><span class="two-lines"><span class="cut strong">{{ item.name }}</span><span class="cut muted small">{{ item.facts.user }}</span></span><span class="line none"><ox-passwords-act icon="pi pi-user" [label]="'Copy the user name of ' + item.name" (press)="acts.copy(item, 'user')" />@if (acts.sees(item)) { <ox-passwords-act icon="pi pi-key" [label]="'Copy the password of ' + item.name" (press)="acts.copy(item, 'password')" /> }</span></li>
          } @empty { <li class="muted small">Nothing found.</li> }
        </ul>
      }
      @default { <ox-passwords-maker [use]="visiting.step() === 'form' && !visiting.fake() ? 'Fill it in' : null" [ways]="['password', 'phrase']" (used)="visiting.type({ password: $event }); tab.set('page')" /> }
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; padding: 0.75rem 1rem 1rem; }
    header .pi { color: var(--p-primary-color); }
    header { gap: 0.25rem; }
    header h2 { margin-inline-start: 0.375rem; }
    ul { display: grid; gap: 0.25rem; max-height: 22rem; margin-inline: -0.25rem; overflow-y: auto; }
    li { gap: 0.75rem; padding: 0.375rem 0.25rem; }
    .none { gap: 0; }
  `],
})
export class ExtensionWindow {
  protected readonly acts = inject(Acts);
  protected readonly frame = inject(Frame);
  protected readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  protected readonly visiting = inject(Visiting);
  protected readonly domain = domainOf;
  protected readonly tabs = [{ id: 'page', name: 'This page' }, { id: 'all', name: 'Logins' }, { id: 'make', name: 'Generator' }];
  /** Another page begins with what fits it. */
  protected readonly tab = linkedSignal<string, string>({ source: () => this.visiting.page().id, computation: () => 'page' });
  protected readonly search = signal('');
  protected readonly found = computed(() => this.safe.live().filter((item) => item.kind === 'login' && (!this.search().trim() || finds(wordsOf(item), this.search().trim()))).sort(byName));
}
