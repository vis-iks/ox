import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { BeginDialog } from './begin-dialog';
import { CircleView } from './circle-view';
import { Frame } from './frame';
import { GroupDialog } from './group-dialog';
import { InviteDialog } from './invite-dialog';
import { LetInDialog } from './let-in-dialog';
import { LOOK, PAGE } from './look';
import { MemberDialog } from './member-dialog';
import type { Circle } from './model';
import { Face, PlaceLink } from './parts';
import { Sharing } from './sharing';
import { VaultDialog } from './vault-dialog';
import { count, firstName, people } from './words';

/** Everybody you share with, and who asks you to share with them. */
@Component({
  selector: 'ox-passwords-share',
  imports: [BeginDialog, Button, CircleView, Face, GroupDialog, InviteDialog, LetInDialog, MemberDialog, OxAvatarStack, PlaceLink, VaultDialog],
  template: `
    @if (circle(); as own) { <ox-passwords-circle [circle]="own" /> }
    @else {
      @for (own of sharing.invitations(); track own.id) {
        <section class="box asks" [attr.aria-label]="'Invitation of ' + own.name">
          <ox-passwords-face [name]="own.from" />
          <div class="grow"><h2 class="sub">{{ own.from }} invites you to {{ own.name }}</h2><p class="muted small">{{ own.text }} They see your name and address, nothing of your own vault.</p></div>
          <span class="line"><p-button size="small" severity="secondary" [text]="true" label="No, thanks" (onClick)="sharing.answer(own.id, false)" /><p-button size="small" label="Join" (onClick)="sharing.answer(own.id, true)" /></span>
        </section>
      }
      <div class="line wrap"><h2 class="grow">You share with</h2><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="A new family or company" (onClick)="sharing.form.set({ what: 'begin' })" /></div>
      <ul class="cards">
        @for (own of sharing.circles(); track own.id) {
          <li><a class="box" [oxPlace]="{ page: 'share', circle: own.id }">
            <span class="line"><i [class]="own.kind === 'family' ? 'pi pi-home' : 'pi pi-briefcase'" aria-hidden="true"></i><strong class="cut">{{ own.name }}</strong></span>
            <ox-avatar-stack decorative [people]="own.members" [max]="6" />
            <span class="muted small">{{ detail(own) }}</span>
            @if (waits(own); as text) { <span class="small wait">{{ text }}</span> }
          </a></li>
        }
      </ul>
      <p class="muted small">Your own vault is never shared. Put something in a shared vault to let the others use it, and take it out again whenever you like.</p>
    }
    <ox-passwords-begin />
    <ox-passwords-invite />
    <ox-passwords-let-in />
    <ox-passwords-member />
    <ox-passwords-vault-form />
    <ox-passwords-group />
  `,
  styles: [LOOK, PAGE, `
    :host { max-width: 60rem; margin-inline: auto; }
    .asks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; padding: 1rem; }
    .asks .grow { flex-basis: 16rem; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr)); gap: 1rem; }
    .cards a { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; box-sizing: border-box; height: 100%; padding: 1.125rem; color: inherit; text-decoration: none; }
    .cards a:hover { background: var(--p-content-hover-background); }
    .cards a:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: var(--p-focus-ring-offset); box-shadow: var(--p-focus-ring-shadow); }
    .wait { color: color-mix(in srgb, var(--p-orange-500) 75%, var(--p-text-color)); }
  `],
})
export class SharePage {
  private readonly frame = inject(Frame);
  protected readonly sharing = inject(Sharing);
  protected readonly circle = computed(() => this.sharing.circle(this.frame.place().circle));

  protected detail(own: Circle): string {
    return `${people(own.members.length)}, ${count(this.sharing.vaultsOf(own.id).length, 'shared vault')}`;
  }
  protected waits(own: Circle): string {
    const names = own.members.filter(({ state }) => state === 'ready').map(({ name }) => firstName(name));
    return names.length && this.sharing.runs(own) ? `${names.join(', ')} waits until you let them in` : '';
  }
}
