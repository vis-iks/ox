import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { downloadText } from './csv';
import { toJson, toRows } from './formats';
import { Frame } from './frame';
import { Lock } from './lock';
import { LOOK } from './look';
import { PasswordField } from './password-field';
import { Safe } from './safe';
import { seal } from './seal';
import { Sharing } from './sharing';
import { count, isoDay } from './words';

type Way = 'sealed' | 'json' | 'csv';
const WAYS: readonly { readonly id: Way; readonly name: string; readonly detail: string }[] = [
  { id: 'sealed', name: 'Locked with a password', detail: 'Everything, and nobody can read it without the password. Comes back in here.' },
  { id: 'json', name: 'Everything, open', detail: 'JSON with all kinds, fields and files. Comes back in here.' },
  { id: 'csv', name: 'For another app, open', detail: 'CSV with logins and notes. Nearly every password manager reads it.' },
];

/** Your vault in a file, to keep or to take along. It takes your main password, and says what the file gives away. */
@Component({
  selector: 'ox-passwords-settings-export',
  imports: [Button, FormsModule, Message, PasswordField, RadioButton],
  template: `
    <form class="stack" (ngSubmit)="ask()">
      <div class="stack tight" role="radiogroup" aria-label="What kind of file">
        @for (own of ways; track own.id) { <div class="line choice"><p-radiobutton name="way" [inputId]="'passwords-export-' + own.id" [value]="own.id" [ngModel]="way()" (ngModelChange)="way.set($event)" /><label [for]="'passwords-export-' + own.id"><span>{{ own.name }}</span><span class="muted small">{{ own.detail }}</span></label></div> }
      </div>
      @if (way() === 'sealed') { <div class="field"><label for="passwords-export">Password for the file</label><ox-passwords-field key="passwords-export" [(value)]="password" /><span class="muted small">Without it the file is lost, also for you.</span></div> }
      @else { <p-message severity="warn" icon="pi pi-exclamation-triangle">Whoever gets this file has all your passwords. Do not mail it, and delete it when you are done.</p-message> }
      <p class="muted small">{{ detail() }}</p>
      <div><p-button size="small" type="submit" icon="pi pi-download" label="Export" [loading]="busy()" [disabled]="way() === 'sealed' && !password()" /></div>
    </form>
  `,
  styles: [LOOK, `:host { display: block; padding-top: 0.75rem; } .choice { align-items: flex-start; } .choice label { display: grid; }`],
})
export class SettingsExport {
  private readonly frame = inject(Frame);
  private readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  protected readonly ways = WAYS;
  protected readonly way = signal<Way>('sealed');
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  /** What you may only fill in stays here: an export would show it. */
  private readonly items = computed(() => this.safe.live().filter((item) => this.sharing.may(item, 'see') && (this.way() !== 'csv' || ['login', 'note'].includes(item.kind))));
  protected readonly detail = computed(() => {
    const rest = this.safe.live().length - this.items().length;
    return `${count(this.items().length, 'item')} go into the file. ${rest ? `${rest} stay out: ${this.way() === 'csv' ? 'cards and the like do not fit in it, and ' : ''}what you may only fill in is not yours to take along.` : ''}`;
  });

  protected ask(): void {
    if (this.way() !== 'sealed' || this.password()) this.lock.askFor('An export', () => void this.save());
  }
  private async save(): Promise<void> {
    const [way, name] = [this.way(), `latchkey-${isoDay()}`];
    const json = toJson(this.items(), this.safe.folders());
    if (way === 'csv') downloadText(`${name}.csv`, toRows(this.items(), this.safe.folders()), 'text/csv');
    else if (way === 'json') downloadText(`${name}.json`, json, 'application/json');
    else {
      this.busy.set(true);
      downloadText(`${name}-locked.json`, JSON.stringify(await seal(json, this.password())), 'application/json');
      this.busy.set(false);
      this.password.set('');
    }
    this.frame.say(way === 'sealed' ? 'The file is locked and saved' : 'The file is saved, and anybody can read it');
  }
}
