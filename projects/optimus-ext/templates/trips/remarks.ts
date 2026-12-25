import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Stop } from './model';
import { Face } from './parts';
import { Talk } from './talk';

/** What people say about a place, and a line to answer. */
@Component({
  selector: 'ox-trips-remarks',
  imports: [Button, Face, FormsModule, OxTimeAgo, Textarea],
  template: `
    @if (own().length) {
      <ul>
        @for (remark of own(); track remark.id) {
          <li>
            <ox-trips-face size="small" [id]="remark.by" />
            <div class="grow"><p class="line small"><span class="strong">{{ desk.person(remark.by).name }}</span><ox-time-ago class="muted" [at]="remark.at" /></p><p class="text">{{ remark.text }}</p></div>
            @if (remark.by === desk.viewer()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Remove what you wrote" title="Remove" (onClick)="talk.remove(remark)" /> }
          </li>
        }
      </ul>
    }
    <form (ngSubmit)="send()">
      <textarea pTextarea name="text" rows="1" placeholder="Say something about it" aria-label="Say something about it" [autoResize]="true" [ngModel]="text()" (ngModelChange)="text.set($event)" (keydown.enter)="$event.preventDefault(); send()"></textarea>
      <p-button type="submit" icon="pi pi-send" ariaLabel="Send" title="Send" [disabled]="!text().trim()" />
    </form>
  `,
  styles: [LOOK, `
    :host { display: grid; gap: 0.75rem; }
    ul { display: grid; gap: 0.75rem; }
    li { display: flex; align-items: flex-start; gap: 0.625rem; }
    .text { overflow-wrap: anywhere; }
    form { display: flex; align-items: flex-end; gap: 0.5rem; }
    textarea { flex: 1; min-width: 0; resize: none; }
  `],
})
export class Remarks {
  protected readonly desk = inject(Desk);
  protected readonly talk = inject(Talk);
  readonly stop = input.required<Stop>();
  protected readonly own = computed(() => this.talk.of(this.stop().id));
  protected readonly text = signal('');

  protected send(): void {
    this.talk.say(this.stop(), this.text());
    this.text.set('');
  }
}
