import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Slider } from '@openng/optimus-ui/slider';
import { Canvas } from './canvas';
import { fitted, flipFrame, turnFrame } from './crop';
import { CropFrame } from './crop-frame';
import { Desk } from './desk';
import { HoldsKeyboard } from './keyboard';
import { Library } from './library';
import { LOOK } from './look';
import type { Edit, Frame, Tones } from './model';
import { LOOKS, SLIDERS, UNTOUCHED, WHOLE, isTouched, turned } from './tones';

const SHAPES: readonly { readonly id: string; readonly name: string; readonly ratio: number | null }[] = [
  { id: 'free', name: 'Free', ratio: null }, { id: 'same', name: 'Original', ratio: 0 }, { id: '1', name: '1 : 1', ratio: 1 }, { id: '4', name: '4 : 3', ratio: 4 / 3 },
  { id: '3', name: '3 : 2', ratio: 3 / 2 }, { id: '16', name: '16 : 9', ratio: 16 / 9 }, { id: '34', name: '3 : 4', ratio: 3 / 4 }, { id: '916', name: '9 : 16', ratio: 9 / 16 },
];
type Tab = 'crop' | 'light' | 'looks';

/** Cropping, turning, light, colour and looks. Nothing here touches the original: what is saved is only how to show it. */
@Component({
  selector: 'ox-photos-editor',
  imports: [Button, Canvas, CdkTrapFocus, CropFrame, FormsModule, HoldsKeyboard, SelectButton, Slider],
  template: `
    @if (photo(); as own) {
      <div class="app-dark editor" role="dialog" aria-modal="true" aria-label="Edit the photo" oxPhotosHold cdkTrapFocus cdkTrapFocusAutoCapture (keydown)="key($event)">
        <header>
          <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="close()" />
          <div class="grow steps">
            <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-undo" ariaLabel="Undo" title="Undo (Ctrl Z)" [disabled]="!past().length" (onClick)="undo()" />
            <p-button severity="secondary" [text]="true" [rounded]="true" class="redo" icon="pi pi-undo" ariaLabel="Redo" title="Redo (Ctrl Shift Z)" [disabled]="!next().length" (onClick)="redo()" />
            <p-button severity="secondary" [text]="true" [rounded]="true" [icon]="compare() ? 'pi pi-eye-slash' : 'pi pi-eye'" [ariaLabel]="compare() ? 'Show your edit' : 'Show the original'" title="Compare with the original (hold O)" [attr.aria-pressed]="compare()" (onClick)="compare.set(!compare())" />
            <p-button severity="secondary" [text]="true" label="Reset" [disabled]="!touched()" (onClick)="start()" />
          </div>
          <p-button label="Save" [disabled]="!changed()" (onClick)="save()" />
        </header>
        <div class="stage" [class.framed]="tab() === 'crop'">
          <div class="fit" [style.--ratio]="ratio()">
            <ox-photos-canvas [photo]="own" [edit]="compare() ? untouched : edit()" [all]="tab() === 'crop' && !compare()" />
            @if (tab() === 'crop' && !compare()) { <ox-photos-crop-frame [frame]="edit().frame" [shape]="shape()" (frameChange)="pull($event)" (settled)="settle()" /> }
          </div>
        </div>
        <section class="tools" aria-label="Tools">
          <p-selectbutton fluid optionLabel="name" optionValue="id" ariaLabel="What to change" [allowEmpty]="false" [options]="tabs" [ngModel]="tab()" (ngModelChange)="tab.set($event)" />
          @switch (tab()) {
            @case ('crop') {
              <div class="line wrap"><p-button severity="secondary" [outlined]="true" icon="pi pi-refresh" label="Turn" title="Turn a quarter (R)" (onClick)="turn()" /><p-button severity="secondary" [outlined]="true" icon="pi pi-arrows-h" label="Flip" (onClick)="flip()" /></div>
              <div class="field"><span class="line"><label class="grow" id="photos-lean">Level</label><span class="number small">{{ edit().lean }}°</span></span><p-slider ariaLabelledBy="photos-lean" [min]="-30" [max]="30" [step]="0.5" [ngModel]="edit().lean" (ngModelChange)="slide('lean', $event)" (onSlideEnd)="settle()" (keyup)="settle()" (dblclick)="slide('lean', 0); settle()" /></div>
              <div class="field"><span class="label" id="photos-shape">Shape</span><div class="shapes" role="group" aria-labelledby="photos-shape">@for (own of shapes; track own.id) { <button type="button" class="choice" [attr.aria-pressed]="chosen() === own.id" (click)="choose(own.id)">{{ own.name }}</button> }</div></div>
            }
            @case ('light') {
              @for (group of groups; track group.name) {
                <h3>{{ group.name }}</h3>
                @for (own of group.sliders; track own.id) { <div class="field"><span class="line"><label class="grow" [id]="'photos-' + own.id">{{ own.name }}</label><span class="number small">{{ edit()[own.id] }}</span></span><p-slider [ariaLabelledBy]="'photos-' + own.id" [min]="-100" [max]="100" [ngModel]="edit()[own.id]" (ngModelChange)="slide(own.id, $event)" (onSlideEnd)="settle()" (keyup)="settle()" (dblclick)="slide(own.id, 0); settle()" /></div> }
              }
              <p class="muted small">Double-click a slider to set it back.</p>
            }
            @case ('looks') {
              <div class="looks" role="group" aria-label="Looks">@for (own of looks(); track own.id) { <button type="button" [attr.aria-pressed]="edit().look === own.id" (click)="set({ look: own.id })"><ox-photos-canvas fill [photo]="photo()!" [edit]="own.edit" /><span>{{ own.name }}</span></button> }</div>
            }
          }
        </section>
      </div>
    }
  `,
  styles: [LOOK, `
    .editor { position: fixed; inset: 0; z-index: 1050; outline: none; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) 20rem; background: var(--p-surface-950); color: var(--p-surface-0); color-scheme: dark; }
    /* Above the shade of the crop frame, which runs over the edge of the stage. */
    header, .tools { position: relative; z-index: 1; }
    header { grid-column: span 2; display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; }
    .redo { scale: -1 1; }
    p-slider { --p-slider-range-background: var(--p-slider-track-background); }
    .steps { display: flex; justify-content: center; gap: 0.25rem; }
    .stage { container-type: size; display: grid; place-items: center; min-width: 0; min-height: 0; margin: 1rem 2rem 2rem; }
    .framed { overflow: clip; overflow-clip-margin: 1.5rem; }
    .fit { position: relative; width: min(100cqw, 100cqh * var(--ratio)); aspect-ratio: var(--ratio); }
    ox-photos-canvas { width: 100%; height: 100%; }
    .tools { display: grid; align-content: start; gap: 1.25rem; padding: 0.5rem 1.5rem 1.5rem 1rem; overflow: auto; }
    .field { gap: 0.875rem; }
    .shapes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; }
    .choice { padding: 0.5rem 0.25rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.8125rem; cursor: pointer; }
    .choice:hover { background: var(--p-content-hover-background); }
    .choice[aria-pressed='true'] { border-color: var(--p-primary-color); background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .looks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
    .looks button { display: grid; gap: 0.375rem; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: 0.8125rem; cursor: pointer; }
    .looks ox-photos-canvas { height: 5.5rem; border-radius: var(--p-content-border-radius); overflow: clip; background: rgb(255 255 255 / 0.06); }
    .looks [aria-pressed='true'] ox-photos-canvas { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    @media (max-width: 60rem) {
      .editor { grid-template: auto minmax(0, 1fr) minmax(0, 17rem) / minmax(0, 1fr); }
      header { grid-column: auto; padding-inline: 0.5rem; }
      .stage { margin: 0.75rem 1.25rem 1.25rem; }
      .tools { padding: 0.5rem 1rem 1.5rem; }
      .looks { grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr)); }
    }
  `],
  host: { '(document:keyup)': '$event.key === "o" && compare.set(false)' },
})
export class Editor {
  private readonly desk = inject(Desk);
  private readonly library = inject(Library);
  protected readonly untouched = UNTOUCHED;
  protected readonly shapes = SHAPES;
  protected readonly tabs = [{ id: 'crop', name: 'Crop' }, { id: 'light', name: 'Light' }, { id: 'looks', name: 'Looks' }];
  protected readonly groups = (['Light', 'Colour'] as const).map((name) => ({ name, sliders: SLIDERS.filter((own) => own.group === name) }));
  protected readonly photo = computed(() => this.library.photo(this.desk.editing()));
  protected readonly tab = linkedSignal<unknown, Tab>({ source: this.desk.editing, computation: () => 'crop' });
  readonly edit = linkedSignal<unknown, Edit>({ source: this.desk.editing, computation: () => this.photo()?.edit ?? UNTOUCHED });
  /** What it was before each step, and what was undone. */
  protected readonly past = linkedSignal<unknown, readonly Edit[]>({ source: this.desk.editing, computation: () => [] });
  protected readonly next = linkedSignal<unknown, readonly Edit[]>({ source: this.desk.editing, computation: () => [] });
  private readonly before = linkedSignal<unknown, Edit>({ source: this.desk.editing, computation: () => this.photo()?.edit ?? UNTOUCHED });
  protected readonly chosen = linkedSignal<unknown, string>({ source: this.desk.editing, computation: () => 'free' });
  protected readonly compare = signal(false);
  protected readonly touched = computed(() => isTouched(this.edit()));
  protected readonly changed = computed(() => JSON.stringify(this.edit()) !== JSON.stringify(this.photo()?.edit ?? UNTOUCHED));
  private readonly size = computed(() => { const own = this.photo()!; return turned(own.width, own.height, this.edit().turns); });
  protected readonly ratio = computed(() => {
    if (this.compare()) return this.photo()!.width / this.photo()!.height;
    const [{ w, h }, frame] = [this.size(), this.tab() === 'crop' ? WHOLE : this.edit().frame];
    return (w * frame.w) / (h * frame.h);
  });
  /** The chosen shape, in shares of the picture. */
  protected readonly shape = computed(() => {
    const ratio = SHAPES.find(({ id }) => id === this.chosen())!.ratio;
    const { w, h } = this.size();
    return ratio === null ? null : (ratio || w / h) / (w / h);
  });
  protected readonly looks = computed(() => { const { turns, flip, lean, frame } = this.edit(); return LOOKS.map(({ id, name }) => ({ id, name, edit: { ...UNTOUCHED, turns, flip, lean, frame, look: id } })); });

  /** Changes something and remembers how it was. */
  protected set(how: Partial<Edit>): void {
    this.edit.update((own) => ({ ...own, ...how }));
    this.settle();
  }
  /** While you drag, only the picture follows. When you let go, that is one step for undo. */
  protected settle(): void {
    if (this.before() === this.edit() || JSON.stringify(this.before()) === JSON.stringify(this.edit())) return;
    this.past.update((all) => [...all, this.before()]);
    this.next.set([]);
    this.before.set(this.edit());
  }
  protected slide(id: keyof Tones | 'lean', value: number): void {
    this.edit.update((own) => ({ ...own, [id]: value }));
  }
  protected pull(frame: Frame): void {
    this.edit.update((own) => ({ ...own, frame }));
  }
  protected turn(): void {
    const { turns, frame } = this.edit();
    this.set({ turns: ((turns + 1) % 4) as Edit['turns'], frame: turnFrame(frame) });
    if (this.shape()) this.set({ frame: fitted(this.edit().frame, this.shape()) });
  }
  protected flip(): void {
    this.set({ flip: !this.edit().flip, frame: flipFrame(this.edit().frame), lean: -this.edit().lean });
  }
  protected choose(id: string): void {
    this.chosen.set(id);
    if (this.shape()) this.set({ frame: fitted(this.edit().frame, this.shape()) });
  }
  protected start(): void {
    this.chosen.set('free');
    this.set(UNTOUCHED);
  }
  protected undo(): void {
    const last = this.past().at(-1);
    if (!last) return;
    this.next.update((all) => [...all, this.edit()]);
    this.past.update((all) => all.slice(0, -1));
    this.edit.set(last);
    this.before.set(last);
  }
  protected redo(): void {
    const last = this.next().at(-1);
    if (!last) return;
    this.past.update((all) => [...all, this.edit()]);
    this.next.update((all) => all.slice(0, -1));
    this.edit.set(last);
    this.before.set(last);
  }
  protected save(): void {
    if (this.changed()) this.library.edit(this.photo()!.id, this.touched() ? this.edit() : undefined);
    this.close();
  }
  protected close(): void {
    this.compare.set(false);
    this.desk.editing.set(null);
  }
  protected key(event: KeyboardEvent): void {
    const quick = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (quick && key === 'z') { if (event.shiftKey) this.redo(); else this.undo(); }
    else if (quick && key === 'y') this.redo();
    else if (quick && key === 's') this.save();
    else if (quick || event.altKey) return;
    else if (key === 'escape') { if (this.changed()) { const [id, edit] = [this.photo()!.id, this.edit()]; this.close(); this.desk.say('Edit not saved', { label: 'Go on editing', run: () => { this.desk.editing.set(id); this.edit.set(edit); } }); } else this.close(); }
    else if (key === 'o') this.compare.set(true);
    else if (key === 'r') this.turn();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
}
