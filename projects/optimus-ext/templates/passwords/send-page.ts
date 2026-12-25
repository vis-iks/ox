import { Component, computed, inject, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Clip } from './clip';
import { Clock } from './clock';
import { Frame } from './frame';
import { LOOK, PAGE } from './look';
import type { Sent } from './model';
import { Act, PlaceLink, StateTag } from './parts';
import { ReceiveView } from './receive-view';
import { SendDialog } from './send-dialog';
import { SendReady } from './send-ready';
import { SENT_STATES, Sending } from './sending';
import { count, left } from './words';

/** Texts and files you sent to somebody by a link that ends by itself. */
@Component({
  selector: 'ox-passwords-send',
  imports: [Act, Button, Menu, OxEmptyState, PlaceLink, ReceiveView, SendDialog, SendReady, StateTag],
  template: `
    @if (seen(); as own) { <ox-passwords-receive [sent]="own" /> }
    @else {
      <div class="line wrap"><div class="grow"><h2>Send something to somebody</h2><p class="muted small">A password, a code, a scan: by a link that ends by itself, also to people without this app.</p></div><p-button size="small" icon="pi pi-plus" label="New" ariaLabel="Send something new" (onClick)="sending.editing.set('new')" /></div>
      @if (sending.sent().length) {
        <div class="box"><ul class="rows">
          @for (own of sending.sent(); track own.id) {
            <li>
              <i class="pi muted" [class.pi-file]="own.kind === 'file'" [class.pi-align-left]="own.kind === 'text'" aria-hidden="true"></i>
              <span class="two-lines"><a class="link cut strong" [oxPlace]="{ page: 'send', send: own.id }" title="See it as they do">{{ own.name }}</a><span class="muted small">{{ detail(own) }}</span>@if (own.note) { <span class="muted small">{{ own.note }}</span> }</span>
              @if (own.password) { <i class="pi pi-key muted" role="img" aria-label="With a password" title="With a password"></i> }
              <ox-passwords-state [state]="states[sending.state(own)]" />
              <span class="line none"><ox-passwords-act icon="pi pi-link" [label]="'Copy the link to ' + own.name" [disabled]="sending.state(own) !== 'open'" (press)="clip.copy(sending.link(own), 'Link')" /><ox-passwords-act icon="pi pi-ellipsis-h" [label]="'More for ' + own.name" (press)="about.set(own.id); more().toggle($event)" /></span>
            </li>
          }
        </ul></div>
      } @else { <ox-empty-state kind="empty" title="Nothing sent" icon="pi pi-send" text="What you send shows up here, with how often it was opened." actionLabel="Send something" (onAction)="sending.editing.set('new')" /> }
      <p-menu #menu appendTo="body" [popup]="true" [model]="items()" />
    }
    <ox-passwords-send-form />
    <ox-passwords-send-ready />
  `,
  styles: [LOOK, PAGE, `:host { max-width: 54rem; margin-inline: auto; } .none { gap: 0; } @container ox-passwords (max-width: 32rem) { .rows > li { flex-wrap: wrap; } .rows .two-lines { flex-basis: 70%; } .none { margin-inline-start: auto; } }`],
})
export class SendPage {
  protected readonly clip = inject(Clip);
  private readonly clock = inject(Clock);
  private readonly frame = inject(Frame);
  protected readonly sending = inject(Sending);
  protected readonly states = SENT_STATES;
  protected readonly more = viewChild.required<Menu>('menu');
  protected readonly about = signal('');
  /** The one you look at as its receiver. */
  protected readonly seen = computed(() => this.sending.get(this.frame.place().send));
  protected readonly items = computed<MenuItem[]>(() => {
    const own = this.sending.get(this.about());
    if (!own) return [];
    return [
      { label: 'See it as they do', icon: 'pi pi-eye', command: () => this.frame.go({ page: 'send', send: own.id }) },
      { label: 'Show the QR code', icon: 'pi pi-qrcode', command: () => this.sending.ready.set(own.id) },
      { label: 'Change', icon: 'pi pi-pencil', command: () => this.sending.editing.set(own) },
      { label: own.off ? 'Turn the link on' : 'Turn the link off', icon: 'pi pi-power-off', command: () => this.sending.turn(own.id, !own.off) },
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.sending.remove(own.id) },
    ];
  });

  protected detail(own: Sent): string {
    const seen = !own.seen ? `Not opened yet${own.most === null ? '' : `, ${count(own.most, 'time')} at most`}` : own.most === null ? `Opened ${count(own.seen, 'time')}` : `Opened ${own.seen} of ${count(own.most, 'time')}`;
    const late = Date.parse(own.ends) <= this.clock.now();
    return `${seen}. ${late ? 'Its time is over' : `Ends in ${left(own.ends, this.clock.now())}`}`;
  }
}
