import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxProgressRing } from 'optimus-ext/progress-ring';
import { Acts } from './acts';
import { Checks } from './checks';
import { Frame } from './frame';
import { LOOK, PAGE } from './look';
import type { Item, Trouble } from './model';
import { TROUBLES, TROUBLE_IDS } from './names';
import { Act, Picture, PlaceLink } from './parts';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { count, firstName } from './words';

/** What is wrong with your logins: how many are fine, what to do first, and per kind of trouble the way to fix each one. */
@Component({
  selector: 'ox-passwords-check',
  imports: [Act, Button, OxEmptyState, OxProgressRing, Picture, PlaceLink],
  template: `
    <section class="box score" aria-label="How it is going">
      <ox-progress-ring size="xlarge" label="Logins with nothing wrong" [value]="checks.score()" [severity]="checks.score() < 50 ? 'danger' : checks.score() < 80 ? 'warn' : 'success'" />
      <div class="grow stack tight">
        <h2>{{ checks.fine().length }} of {{ checks.logins().length }} logins are fine</h2>
        <p class="muted">{{ advice() }}</p>
        @if (first(); as item) { <div class="line wrap">@if (sharing.may(item, 'change')) { <p-button size="small" [label]="'Begin with ' + item.name" (onClick)="fix(item, worst()!)" /> }</div> }
      </div>
    </section>
    <div class="parts">
      <nav aria-label="What the check looks for">
        <ul>
          @for (id of ids; track id) {
            @let many = checks.list(id).length;
            <li><a [oxPlace]="{ page: 'check', part: id }" [attr.aria-current]="id === part() ? 'page' : null" [class.on]="id === part()"><i [class]="many ? troubles[id].icon : 'pi pi-check'" [class.hot]="many && id === 'leaked'" aria-hidden="true"></i><span class="grow">{{ troubles[id].name }}</span><span class="number">{{ many }}</span></a></li>
          }
        </ul>
      </nav>
      <section class="box" [attr.aria-label]="look().name">
        <header><div class="grow"><h2 class="sub">{{ look().name }}</h2><p class="muted small">{{ list().length ? look().text : look().none }}</p></div></header>
        <ul class="rows">
          @for (item of list(); track item.id) {
            <li>
              <ox-passwords-picture [item]="item" />
              <span class="two-lines"><a class="link cut strong" [oxPlace]="{ page: 'vault', view: 'all', item: item.id }">{{ item.name }}</a><span class="muted small">{{ checks.why(item, part()) }}</span></span>
              <span class="line none">
                @if (sharing.may(item, 'change')) { <p-button size="small" severity="secondary" [outlined]="true" [label]="look().fix" [ariaLabel]="look().fix + ': ' + item.name" (onClick)="fix(item, part())" /> }
                @else { <span class="muted small keeper">Tell {{ keeper(item) }}</span> }
                <ox-passwords-act icon="pi pi-eye-slash" [label]="'Leave ' + item.name + ' out of this check'" (press)="safe.skip(item.id, part(), true)" />
              </span>
            </li>
          }
        </ul>
        @if (!list().length) { <ox-empty-state kind="empty" icon="pi pi-check" [showActionButton]="false" title="Nothing to do here" [text]="skipped().length ? 'You left ' + skipped().length + ' out.' : ''" /> }
        @if (skipped().length) {
          <h3 class="left muted small">Left out by you</h3>
          <ul class="rows">@for (item of skipped(); track item.id) { <li><ox-passwords-picture class="small" [item]="item" /><span class="grow cut">{{ item.name }}</span><p-button size="small" severity="secondary" [text]="true" label="Check again" [ariaLabel]="'Check ' + item.name + ' again'" (onClick)="safe.skip(item.id, part(), false)" /></li> }</ul>
        }
      </section>
    </div>
    <p class="muted small">The strength is an estimate. Which sites lost their passwords is made up here: a real check asks a service that keeps a list, with only the first five signs of a hash, so the service never learns the password.</p>
  `,
  styles: [LOOK, PAGE, `
    :host { max-width: 68rem; margin-inline: auto; }
    .score { display: flex; align-items: center; gap: 1.5rem; padding: 1.25rem 1.5rem; }
    .parts { display: grid; grid-template-columns: 14rem minmax(0, 1fr); align-items: start; gap: 1.25rem; }
    nav a { display: flex; align-items: center; gap: 0.625rem; min-height: 2.5rem; padding: 0 0.75rem; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    nav a:hover { background: var(--p-content-hover-background); }
    nav a.on { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    nav a:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -1px; box-shadow: var(--p-focus-ring-shadow); }
    nav .pi { color: var(--p-text-muted-color); }
    nav .on .pi { color: inherit; }
    nav .pi.hot { color: var(--p-red-500); }
    .none { flex: none; gap: 0.25rem; }
    .left { padding: 0.75rem 1rem 0.25rem; border-top: 1px solid var(--p-content-border-color); }
    @container ox-passwords (max-width: 48rem) {
      .parts { grid-template-columns: minmax(0, 1fr); }
      nav ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 0.25rem; }
    }
    @container ox-passwords (max-width: 32rem) { .score { align-items: flex-start; padding: 1rem; } .rows > li { flex-wrap: wrap; } .rows .none { flex-basis: 100%; padding-inline-start: 3rem; } }
  `],
})
export class CheckPage {
  private readonly acts = inject(Acts);
  protected readonly checks = inject(Checks);
  private readonly frame = inject(Frame);
  protected readonly safe = inject(Safe);
  protected readonly sharing = inject(Sharing);
  protected readonly ids = TROUBLE_IDS;
  protected readonly troubles = TROUBLES;
  /** The most urgent trouble that is there. */
  protected readonly worst = computed(() => TROUBLE_IDS.find((id) => id !== 'steps' && this.checks.list(id).length));
  protected readonly first = computed(() => (this.worst() ? this.checks.list(this.worst()!)[0] : undefined));
  protected readonly part = computed(() => TROUBLE_IDS.find((id) => id === this.frame.place().part) ?? this.worst() ?? 'leaked');
  protected readonly look = computed(() => TROUBLES[this.part()]);
  protected readonly list = computed(() => this.checks.list(this.part()));
  protected readonly skipped = computed(() => this.checks.skipped(this.part()));
  protected readonly advice = computed(() => {
    const worst = this.worst();
    if (!worst) return 'Nothing to repair. Come back when a site tells you it lost something.';
    const many = this.checks.list(worst).length;
    return worst === 'leaked' ? `${count(many, 'password')} ${many === 1 ? 'is' : 'are'} on a list that thieves share. Change ${many === 1 ? 'it' : 'those'} first.` : `No leaks. The next thing is ${TROUBLES[worst].name.toLowerCase()}: ${count(many, 'login')}.`;
  });

  protected keeper(item: Item): string {
    return firstName(this.sharing.keeper(item.vault));
  }
  protected fix(item: Item, trouble: Trouble): void {
    if (trouble === 'plain') this.checks.secure(item);
    else if (trouble === 'steps') this.acts.edit(item);
    else this.frame.fixing.set(item.id);
  }
}
