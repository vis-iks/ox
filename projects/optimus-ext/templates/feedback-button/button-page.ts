import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Button } from '@openng/optimus-ui/button';
import { injectScreen } from 'optimus-ext/app-shell';
import { copyText } from 'optimus-ext/copy-field';
import { codeFor } from './code';
import { Desk } from './desk';
import { LOOK } from './look';
import { Reports } from './reports';
import { FeedbackWidget } from './widget/feedback-widget';
import { type FeedbackSetup, type KindId, SETUP } from './widget/model';
import { KINDS } from './widget/questions';

const PLACES = [{ id: 'bottom-end', name: 'Right' }, { id: 'bottom-start', name: 'Left' }, { id: 'edge', name: 'Edge' }, { id: 'none', name: 'No button' }];
const COLOURS = [{ id: 'primary', name: 'Main colour' }, { id: 'secondary', name: 'Quiet' }, { id: 'contrast', name: 'Contrast' }];
const ICONS = [{ id: 'pi pi-comment', name: 'Balloon' }, { id: 'pi pi-megaphone', name: 'Megaphone' }, { id: 'pi pi-question-circle', name: 'Question mark' }, { id: 'pi pi-heart', name: 'Heart' }, { id: 'pi pi-exclamation-circle', name: 'Exclamation mark' }];

/** How the button looks and what it asks, with the real one beside it to try, and the code for your app. */
@Component({
  selector: 'ox-feedback-button-page',
  imports: [Button, Checkbox, FeedbackWidget, FormsModule, InputText, Select, SelectButton, ToggleSwitch],
  template: `
    @let own = desk.setup();
    <div class="stack">
      <div class="field"><span class="label" id="set-place">Where it is</span><p-selectbutton size="small" ariaLabelledBy="set-place" [allowEmpty]="false" [options]="places" optionLabel="name" optionValue="id" [ngModel]="own.place" (ngModelChange)="set({ place: $event })" />@if (own.place === 'none') { <p class="small muted">Open it from a menu of your own.</p> }</div>
      <div class="field"><span class="label" id="set-colour">Colour</span><p-selectbutton size="small" ariaLabelledBy="set-colour" [allowEmpty]="false" [options]="colours" optionLabel="name" optionValue="id" [ngModel]="own.colour" (ngModelChange)="set({ colour: $event })" /></div>
      <div class="two">
        <div class="field"><label for="set-label">Words on it</label><input pInputText id="set-label" type="text" placeholder="No words" [ngModel]="own.label" (ngModelChange)="set({ label: $event })" /></div>
        <div class="field"><label for="set-icon">Icon</label><p-select inputId="set-icon" ariaLabel="Icon" appendTo="body" [options]="icons" optionLabel="name" optionValue="id" [ngModel]="own.icon" (ngModelChange)="set({ icon: $event })"><ng-template #item let-one><i [class]="one.id" aria-hidden="true"></i>{{ one.name }}</ng-template><ng-template #selectedItem let-one><span class="line"><i [class]="one.id" aria-hidden="true"></i>{{ one.name }}</span></ng-template></p-select></div>
      </div>
      <div class="field"><label for="set-title">Heading</label><input pInputText id="set-title" type="text" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /></div>
      <div class="field"><label for="set-text">Text under it</label><input pInputText id="set-text" type="text" [ngModel]="own.text" (ngModelChange)="set({ text: $event })" /></div>
      <div class="field" role="group" aria-labelledby="set-kinds"><span class="label" id="set-kinds">What it can be about</span>
        @for (kind of kinds; track kind.id) { <label class="line check"><p-checkbox [binary]="true" [inputId]="'set-' + kind.id" [disabled]="own.kinds.length === 1 && own.kinds.includes(kind.id)" [ngModel]="own.kinds.includes(kind.id)" (ngModelChange)="kindOn(kind.id, $event)" />{{ kind.name }}</label> }
      </div>
      <div class="field">
        <label class="line switch"><p-toggleswitch inputId="set-pictures" [ngModel]="own.pictures" (ngModelChange)="set({ pictures: $event })" />Pictures of the page</label>
        <label class="line switch"><p-toggleswitch inputId="set-mail" [ngModel]="own.mail" (ngModelChange)="set({ mail: $event })" />Ask for a mail address</label>
        <label class="line switch"><p-toggleswitch inputId="set-keys" [ngModel]="own.keys" (ngModelChange)="set({ keys: $event })" />Open with Ctrl+Shift+F</label>
        <label class="line switch"><p-toggleswitch inputId="set-failing" [ngModel]="desk.failing()" (ngModelChange)="desk.failing.set($event)" />Let sending fail, to see what happens</label>
      </div>
    </div>
    <div class="stack">
      <section class="box try" aria-label="Try it">
        <div class="page" aria-hidden="true"><b></b><i></i><i></i><i class="short"></i><u></u><u></u><u></u></div>
        <ox-feedback-widget [api]="reports.api" [setup]="own" [keep]="null" page="The button" [more]="{ Version: '4.12.0' }" [(open)]="open" />
      </section>
      <section class="box">
        <header class="line"><h3 class="grow">For your app</h3><p-button size="small" severity="secondary" [text]="true" [icon]="copied() ? 'pi pi-check' : 'pi pi-copy'" [label]="copied() ? 'Copied' : 'Copy'" (onClick)="copy()" /></header>
        <pre tabindex="0" aria-label="The code"><code>{{ code() }}</code></pre>
      </section>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(17rem, 24rem) minmax(0, 1fr); align-items: start; gap: 2rem; max-width: 80rem; }
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; }
    .check, .switch { width: fit-content; cursor: pointer; }
    .switch { min-height: 2rem; gap: 0.75rem; }
    /* What is fixed inside stays inside. */
    .try { position: relative; height: 40rem; background: var(--p-content-hover-background); transform: translateZ(0); overflow: hidden; }
    .page { display: grid; align-content: start; gap: 0.75rem; padding: 1.5rem; opacity: 0.6; }
    .page > * { display: block; border-radius: var(--p-content-border-radius); background: var(--p-content-border-color); }
    .page b { width: 10rem; height: 1.5rem; }
    .page i { width: 80%; height: 0.625rem; }
    .page .short { width: 50%; }
    .page u { height: 3rem; }
    header { min-height: 3rem; padding: 0.25rem 0.5rem 0.25rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    pre { margin: 0; padding: 1rem; font-size: 0.8125rem; line-height: 1.6; overflow: auto; }
    @container (max-width: 56rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class ButtonPage {
  protected readonly desk = inject(Desk);
  protected readonly reports = inject(Reports);
  protected readonly places = PLACES;
  protected readonly colours = COLOURS;
  protected readonly icons = ICONS;
  protected readonly kinds = Object.values(KINDS);
  protected readonly open = signal(!injectScreen().phone());
  protected readonly copied = signal(false);
  protected readonly code = computed(() => codeFor(this.desk.setup(), SETUP));

  protected set(change: Partial<FeedbackSetup>): void {
    this.copied.set(false);
    this.desk.setup.update((own) => ({ ...own, ...change }));
  }
  /** They stay in the order they have on the start of the form. */
  protected kindOn(id: KindId, on: boolean): void {
    this.set({ kinds: this.kinds.map((own) => own.id).filter((own) => (own === id ? on : this.desk.setup().kinds.includes(own))) });
  }
  protected async copy(): Promise<void> {
    this.copied.set(await copyText(this.code()));
  }
}
