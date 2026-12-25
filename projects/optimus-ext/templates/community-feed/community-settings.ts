import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { type Community, type Flair, type Rule, without } from './model';
import { Feed } from './store';

export const HUES = [0, 30, 50, 95, 130, 175, 205, 255, 300, 340];
const COLORS = ['red', 'orange', 'amber', 'emerald', 'sky', 'violet', 'pink'].map((name) => `var(--p-${name}-500)`);

/** What a moderator can change: the words, the colour, who may post, the rules and the labels. Nothing changes before you save. */
@Component({
  selector: 'ox-community-feed-settings',
  imports: [Button, FormsModule, InputText, Textarea, ToggleSwitch],
  template: `
    @let own = draft();
    <form (ngSubmit)="save()">
      <label for="community-about">What it is about</label>
      <textarea pTextarea id="community-about" name="about" rows="2" maxlength="160" [ngModel]="own.about" (ngModelChange)="set({ about: $event })"></textarea>
      <span class="label" id="community-hue">Colour</span>
      <div class="hues" role="radiogroup" aria-labelledby="community-hue">@for (hue of hues; track hue; let i = $index) { <button type="button" role="radio" [attr.aria-checked]="own.hue === hue" [attr.aria-label]="'Colour ' + (i + 1)" [style.--hue]="hue" (click)="set({ hue })"></button> }</div>
      <label class="switch"><p-toggleswitch name="closed" [ngModel]="!!own.closed" (ngModelChange)="set({ closed: $event })" /> Only members can post</label>

      <h2>Rules</h2>
      @for (rule of own.rules; track $index; let i = $index) {
        <div class="row"><span class="number">{{ i + 1 }}</span><span class="two"><input pInputText [name]="'rule' + i" [attr.aria-label]="'Rule ' + (i + 1)" placeholder="The rule" [ngModel]="rule.title" (ngModelChange)="setRule(i, { title: $event })" /><input pInputText [name]="'why' + i" [attr.aria-label]="'Why rule ' + (i + 1)" placeholder="What it means" [ngModel]="rule.text" (ngModelChange)="setRule(i, { text: $event })" /></span>
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Take rule ' + (i + 1) + ' away'" (onClick)="set({ rules: without(own.rules, i) })" /></div>
      }
      <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a rule" (onClick)="set({ rules: own.rules.concat({ title: '', text: '' }) })" />

      <h2>Labels</h2>
      @for (flair of own.flairs; track flair.id; let i = $index) {
        <div class="row"><button type="button" class="dot" [style.background]="flair.color" [attr.aria-label]="'Another colour for ' + (flair.label || 'this label')" title="Another colour" (click)="setFlair(i, { color: next(flair.color) })"></button><input pInputText class="one" [name]="'flair' + i" [attr.aria-label]="'Label ' + (i + 1)" placeholder="The label" [ngModel]="flair.label" (ngModelChange)="setFlair(i, { label: $event })" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Take label ' + (i + 1) + ' away'" (onClick)="set({ flairs: without(own.flairs, i) })" /></div>
      }
      <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a label" (onClick)="add()" />
      @if (changed()) { <div class="save"><span>You have changes that are not saved.</span><p-button type="button" size="small" severity="secondary" [text]="true" label="Undo them" (onClick)="draft.set(community())" /><p-button type="submit" size="small" label="Save" /></div> }
    </form>
  `,
  styles: `
    form { display: grid; justify-items: start; gap: 0.625rem; padding-top: 0.5rem; }
    label, .label { font-weight: 500; }
    textarea, .row, .save { width: 100%; }
    h2 { margin: 1rem 0 0; font-size: 1.125rem; font-weight: 600; }
    .hues { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .hues button, .dot { width: 1.75rem; height: 1.75rem; padding: 0; border: 0; border-radius: 50%; cursor: pointer; }
    .hues button { background: hsl(var(--hue) 65% 55%); }
    .hues button[aria-checked='true'] { outline: 2px solid var(--p-text-color); outline-offset: 2px; }
    .hues button:focus-visible, .dot:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .switch { display: flex; align-items: center; gap: 0.75rem; margin-top: 0.5rem; font-weight: 400; }
    .row { display: flex; align-items: center; gap: 0.75rem; }
    .number { width: 1.25rem; color: var(--p-text-muted-color); text-align: end; }
    .two { display: grid; flex: 1; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 0.5rem; min-width: 0; }
    .two input { min-width: 0; }
    .one { width: 16rem; min-width: 0; }
    .dot { flex: none; width: 1.25rem; height: 1.25rem; }
    .save { position: sticky; inset-block-end: 1rem; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; box-sizing: border-box; padding: 0.625rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); }
    .save span { flex: 1; }
  `,
})
export class CommunitySettings {
  private readonly feed = inject(Feed);
  readonly community = input.required<Community>();
  protected readonly hues = HUES;
  protected readonly without = without;
  protected readonly draft = linkedSignal(() => this.community());
  protected readonly changed = computed(() => JSON.stringify(this.draft()) !== JSON.stringify(this.community()));
  private readonly made = signal(0);

  protected set(patch: Partial<Community>): void {
    this.draft.update((draft) => ({ ...draft, ...patch }));
  }

  protected setRule(index: number, patch: Partial<Rule>): void {
    this.set({ rules: this.draft().rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)) });
  }

  protected setFlair(index: number, patch: Partial<Flair>): void {
    this.set({ flairs: this.draft().flairs.map((flair, i) => (i === index ? { ...flair, ...patch } : flair)) });
  }

  protected add(): void {
    this.set({ flairs: [...this.draft().flairs, { id: `flair-${this.count()}`, label: '', color: COLORS[this.draft().flairs.length % COLORS.length] }] });
  }

  protected next(color: string): string {
    return COLORS[(COLORS.indexOf(color) + 1) % COLORS.length];
  }

  /** Leaves out the rules and labels that are empty. */
  protected save(): void {
    const before = this.community();
    const next = { ...this.draft(), rules: this.draft().rules.filter((rule) => rule.title.trim()), flairs: this.draft().flairs.filter((flair) => flair.label.trim()) };
    this.feed.change(before.id, next);
    this.feed.say('Settings saved.', () => this.feed.change(before.id, before));
  }

  private count(): number {
    this.made.update((own) => own + 1);
    return this.made();
  }
}
