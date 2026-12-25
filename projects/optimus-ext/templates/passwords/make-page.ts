import { Component, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Clip } from './clip';
import { Letters } from './letters';
import { LOOK, PAGE } from './look';
import { Maker } from './maker';
import { MakerView } from './maker-view';
import { Act } from './parts';

/** The generator, and what it made before. */
@Component({
  selector: 'ox-passwords-make',
  imports: [Act, Button, Letters, MakerView, OxTimeAgo],
  template: `
    <section class="box" aria-label="Make something new"><header><h2 class="sub grow">Make something new</h2></header><ox-passwords-maker class="inside" /></section>
    <section class="box" aria-label="Made before">
      <header><h2 class="sub grow">Made before</h2>@if (maker.history().length) { <p-button size="small" severity="secondary" [text]="true" label="Empty" ariaLabel="Empty the history" (onClick)="maker.forget()" /> }</header>
      <ul class="rows">
        @for (own of maker.history(); track own.text) {
          <li><span class="two-lines"><ox-passwords-letters class="small" [text]="own.text" /><span class="muted small"><ox-time-ago [at]="own.at" /></span></span><ox-passwords-act icon="pi pi-copy" label="Copy this one" (press)="clip.copy(own.text, 'It', true)" /></li>
        } @empty { <li class="muted small">What you copy or use is kept here, in case a page loses it.</li> }
      </ul>
    </section>
  `,
  styles: [LOOK, PAGE, `
    :host { grid-template-columns: minmax(0, 28rem) minmax(0, 26rem); align-items: start; justify-content: center; }
    .inside { padding: 1rem; }
    ul { max-height: 32rem; overflow-y: auto; }
    @container (max-width: 48rem) { :host { grid-template-columns: minmax(0, 32rem); } }
  `],
})
export class MakePage {
  protected readonly clip = inject(Clip);
  protected readonly maker = inject(Maker);
}
