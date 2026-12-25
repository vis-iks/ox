import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Card } from './card';
import { Files } from './files';
import { LOOK } from './look';
import type { Person } from './model';
import { Office } from './office';
import { PersonLink } from './parts';
import { firstName } from './words';

/** What colleagues thank somebody for. */
@Component({
  selector: 'ox-hrm-thanks',
  imports: [Button, Card, FormsModule, OxTimeAgo, PersonLink, Textarea],
  template: `
    <ox-hrm-card title="Thank you">
      @if (!self() && !writing()) { <p-button acts size="small" severity="secondary" [text]="true" icon="pi pi-heart" [label]="'Thank ' + first()" (onClick)="writing.set(true)" /> }
      @if (writing()) {
        <form class="stack tight" (ngSubmit)="send()"><textarea pTextarea name="thanks" rows="2" [attr.aria-label]="'What do you thank ' + first() + ' for?'" [placeholder]="'What do you thank ' + first() + ' for?'" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea><span class="line end"><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="writing.set(false)" /><p-button size="small" type="submit" label="Say thank you" [disabled]="!text().trim()" /></span></form>
      }
      <ul>@for (own of all(); track own.id) { <li><ox-hrm-person mute small [id]="own.from" /><div class="grow"><p>{{ own.text }}</p><p class="muted small"><ox-hrm-person bare [id]="own.from" />, <ox-time-ago [at]="own.at" /></p></div></li> } @empty { @if (!writing()) { <li class="muted small">Nothing yet.</li> } }</ul>
    </ox-hrm-card>
  `,
  styles: [LOOK, `:host { display: block; } ul { display: grid; gap: 0.875rem; } li { display: flex; align-items: flex-start; gap: 0.625rem; } form { margin-bottom: 1rem; } textarea { width: 100%; box-sizing: border-box; } .end { justify-content: flex-end; }`],
})
export class ThanksCard {
  private readonly files = inject(Files);
  private readonly office = inject(Office);
  readonly person = input.required<Person>();
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly all = computed(() => this.files.thanksTo(this.person().id));
  protected readonly writing = signal(false);
  protected readonly text = signal('');

  protected send(): void {
    if (!this.text().trim()) return;
    this.files.thank(this.person().id, this.text().trim());
    this.text.set('');
    this.writing.set(false);
  }
}
