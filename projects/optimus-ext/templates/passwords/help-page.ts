import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Clip } from './clip';
import { Clock } from './clock';
import { HELPED } from './data-around';
import { FactRow } from './fact-row';
import { Frame } from './frame';
import { HelpDialog } from './help-dialog';
import { Helping, opensAt } from './helping';
import { LOOK, PAGE } from './look';
import type { Help } from './model';
import { HELP_RIGHTS, HELP_STATES } from './names';
import { Act, Face, StateTag } from './parts';
import { count, firstName, left, moment } from './words';

/** Who can open your vault when you cannot, and whose vault you can open. Asking starts a clock, and a no stops it. */
@Component({
  selector: 'ox-passwords-help',
  imports: [Act, Button, Face, FactRow, HelpDialog, Menu, StateTag],
  template: `
    @if (inside(); as own) {
      <div class="line"><ox-passwords-act icon="pi pi-arrow-left" label="Back to Emergency" (press)="frame.show('help')" /><div class="grow"><h2>The vault of {{ first(own) }}</h2><p class="muted small">You can read this, and not change it. {{ first(own) }} got a mail that you are here.</p></div></div>
      @for (item of vault(); track item.name) {
        <section class="box" [attr.aria-label]="item.name"><header><h3>{{ item.name }}</h3></header>
          <ox-passwords-fact label="User name" [value]="item.user" (copy)="clip.copy(item.user, 'User name')" />
          <ox-passwords-fact label="Password" [secret]="true" [mono]="true" [value]="item.password" [shown]="shown().includes(item.name)" (show)="toggle(item.name)" (enlarge)="frame.large.set({ title: 'Password of ' + item.name, text: item.password })" (copy)="clip.copy(item.password, 'Password', true)" />
        </section>
      }
    } @else {
      @for (own of helping.asking(); track own.id) {
        <section class="box asks" [attr.aria-label]="own.name + ' asks for access'">
          <ox-passwords-face [name]="own.name" />
          <div class="grow"><h2 class="sub">{{ own.name }} asks to {{ own.right === 'take' ? 'take over' : 'look into' }} your vault</h2><p class="muted small">It opens for them in {{ rest(own) }}, on {{ when(own) }}, unless you refuse.</p></div>
          <span class="line"><p-button size="small" severity="secondary" [text]="true" label="Let them in now" (onClick)="helping.allow(own)" /><p-button size="small" label="Refuse" [ariaLabel]="'Refuse ' + own.name" (onClick)="helping.refuse(own)" /></span>
        </section>
      }
      <section class="box" aria-label="Who can open your vault">
        <header><div class="grow"><h2 class="sub">Who can open your vault</h2><p class="muted small">When something happens to you, or you forgot your main password.</p></div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-user-plus" label="Add somebody" (onClick)="helping.editing.set('new')" /></header>
        <ul class="rows">
          @for (own of helping.mine(); track own.id) {
            <li><ox-passwords-face [name]="own.name" /><span class="two-lines"><span class="cut strong">{{ own.name }}</span><span class="muted small">{{ rights[own.right].name }}, {{ days(own) }} after asking</span></span><ox-passwords-state [state]="states[own.state]" /><ox-passwords-act icon="pi pi-ellipsis-h" [label]="'More for ' + own.name" (press)="about.set(own.id); more().toggle($event)" /></li>
          } @empty { <li class="muted small">Nobody yet. Without your main password nobody can open your vault, and that includes you.</li> }
        </ul>
      </section>
      <section class="box" aria-label="Whose vault you can open">
        <header><div class="grow"><h2 class="sub">Whose vault you can open</h2><p class="muted small">They asked you to be there when it is needed.</p></div></header>
        <ul class="rows">
          @for (own of helping.theirs(); track own.id) {
            <li><ox-passwords-face [name]="own.name" /><span class="two-lines"><span class="cut strong">{{ own.name }}</span><span class="muted small">{{ own.state === 'asked' ? 'Opens in ' + rest(own) : rights[own.right].name + ', ' + days(own) + ' after asking' }}</span></span>
              @switch (own.state) {
                @case ('ready') { <p-button size="small" severity="secondary" [outlined]="true" label="Ask for access" [ariaLabel]="'Ask ' + own.name + ' for access'" (onClick)="helping.ask(own)" /> }
                @case ('asked') { <p-button size="small" severity="secondary" [text]="true" label="Never mind" [ariaLabel]="'Take back the question to ' + own.name" (onClick)="helping.takeBack(own)" /> }
                @case ('given') { <p-button size="small" label="Open" [ariaLabel]="'Open the vault of ' + own.name" (onClick)="frame.go({ page: 'help', part: own.id })" /> }
              }
              <ox-passwords-act icon="pi pi-ellipsis-h" [label]="'More for ' + own.name" (press)="about.set(own.id); more().toggle($event)" /></li>
          } @empty { <li class="muted small">Nobody asked you.</li> }
        </ul>
      </section>
      <p-menu #menu appendTo="body" [popup]="true" [model]="items()" />
    }
    <ox-passwords-help-form />
  `,
  styles: [LOOK, PAGE, `
    :host { max-width: 50rem; margin-inline: auto; }
    .asks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; padding: 1rem; border-color: color-mix(in srgb, var(--p-orange-500) 50%, var(--p-content-border-color)); }
    .asks .grow { flex-basis: 16rem; }
    header > .grow { flex-basis: 14rem; }
    ox-passwords-fact + ox-passwords-fact { border-top: 1px solid var(--p-content-border-color); }
    @container ox-passwords (max-width: 32rem) { .rows > li { flex-wrap: wrap; } .rows .two-lines { flex-basis: 70%; } }
  `],
})
export class HelpPage {
  protected readonly clip = inject(Clip);
  private readonly clock = inject(Clock);
  protected readonly frame = inject(Frame);
  protected readonly helping = inject(Helping);
  protected readonly rights = HELP_RIGHTS;
  protected readonly states = HELP_STATES;
  protected readonly more = viewChild.required<Menu>('menu');
  protected readonly about = signal('');
  /** Whose vault is open now. It closes by itself when you may not be in it any more. */
  protected readonly inside = computed(() => this.helping.theirs().find(({ id, state }) => id === this.frame.place().part && state === 'given'));
  protected readonly vault = computed(() => HELPED[this.inside()?.id ?? ''] ?? []);
  protected readonly shown = linkedSignal<unknown, readonly string[]>({ source: this.inside, computation: () => [] });
  protected readonly items = computed<MenuItem[]>(() => {
    const own = this.helping.all().find(({ id }) => id === this.about());
    if (!own) return [];
    const mine = own.way === 'out';
    return [
      ...(mine ? [{ label: 'Change', icon: 'pi pi-pencil', command: () => this.helping.editing.set(own) }] : []),
      ...(own.state === 'given' ? [{ label: mine ? 'Take the access back' : 'Leave their vault', icon: 'pi pi-ban', command: () => this.helping.takeBack(own) }] : []),
      { label: mine ? 'They cannot help me any more' : 'I cannot help them any more', icon: 'pi pi-trash', command: () => this.helping.remove(own) },
    ];
  });

  protected first(own: Help): string {
    return firstName(own.name);
  }
  protected days(own: Help): string {
    return count(own.days, 'day');
  }
  protected rest(own: Help): string {
    return left(opensAt(own), this.clock.now());
  }
  protected when(own: Help): string {
    return moment(opensAt(own));
  }
  protected toggle(name: string): void {
    this.shown.update((all) => (all.includes(name) ? all.filter((own) => own !== name) : [...all, name]));
  }
}
