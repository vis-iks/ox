import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { Desk } from './desk';
import { download } from './download';
import { PhotoGrid } from './grid';
import { HoldsKeyboard } from './keyboard';
import { Links, isOver } from './links';
import { LOOK } from './look';
import { Nothing } from './nothing';
import { Uploads } from './uploads';
import { between, count, longDay } from './words';

/** The page behind a link, as somebody without an account sees it: a password when there is one, and only what the link allows. */
@Component({
  selector: 'ox-photos-visitor',
  imports: [Button, CdkTrapFocus, FormsModule, HoldsKeyboard, InputText, Nothing, OxFileTarget, PhotoGrid],
  template: `
    @if (link(); as own) {
      <div class="all" role="dialog" aria-modal="true" oxFileTarget #files="oxFileTarget" accept="image/*,video/*" multiple [dropLabel]="'Drop to add to ' + own.name" [disabled]="!own.upload || over() || !open()" (onFiles)="uploads.add($event, own.album)" (onRefused)="uploads.refuse($event)" oxPhotosHold cdkTrapFocus cdkTrapFocusAutoCapture [attr.aria-label]="'The page of the link ' + own.name" (keydown.escape)="leave($event)">
        <div class="note"><i class="pi pi-eye" aria-hidden="true"></i><span class="grow">This is what somebody with the link sees.</span><p-button size="small" label="Back to your photos" (onClick)="desk.place.set({ page: desk.place().page, album: desk.place().album })" /></div>
        @if (over()) { <ox-photos-nothing icon="pi pi-clock" title="This link has ended" [text]="'It worked until ' + day() + '. Ask Marit for a new one.'" /> }
        @else if (!open()) {
          <form class="gate" (ngSubmit)="try()">
            <i class="pi pi-images" aria-hidden="true"></i><h1>{{ own.name }}</h1><p class="muted">Marit shares photos with you. You need the password that came with the link.</p>
            <div class="field"><label for="photos-visit">Password</label><input pInputText fluid id="photos-visit" name="password" type="password" autocomplete="off" [attr.aria-invalid]="wrong()" aria-describedby="photos-visit-wrong" [ngModel]="password()" (ngModelChange)="password.set($event); wrong.set(false)" /><p class="bad small" id="photos-visit-wrong" role="alert">{{ wrong() ? 'That is not the password. Capitals count.' : '' }}</p></div>
            <p-button type="submit" fluid label="Look at the photos" [disabled]="!password()" />
          </form>
        } @else {
          <ox-photos-grid [name]="own.name" [selectable]="false" [groupBy]="photos().length > 40 ? 'day' : 'none'" [rowHeight]="220" [photos]="photos()">
            <ng-template #head>
              <header><div class="grow"><h1>{{ own.name }}</h1><p class="muted">From Marit Hoekstra. {{ facts() }}</p></div>
                @if (own.download && photos().length) { <p-button severity="secondary" [outlined]="true" icon="pi pi-download" label="Download all" (onClick)="save()" /> }
                @if (own.upload) { <p-button icon="pi pi-plus" label="Add your photos" (onClick)="files.choose()" /> }
              </header>
            </ng-template>
            <ox-photos-nothing empty icon="pi pi-images" title="Nothing here yet" text="Come back later." />
          </ox-photos-grid>
        }
      </div>
    }
  `,
  styles: [LOOK, `
    .all { position: fixed; inset: 0; z-index: 950; display: flex; flex-direction: column; background: var(--p-content-background); outline: none; }
    .note { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 1.5rem; background: var(--p-highlight-background); color: var(--p-highlight-color); font-size: 0.9375rem; }
    h1 { margin: 0; font-size: 1.75rem; line-height: 1.25; overflow-wrap: anywhere; }
    ox-photos-grid, ox-photos-nothing { flex: 1; min-height: 0; }
    header { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; padding: 1.75rem 0 1rem; }
    header > .grow { flex: 1 1 16rem; }
    .gate { display: grid; flex: 1; align-content: center; justify-items: center; gap: 1rem; box-sizing: border-box; width: min(24rem, 100%); margin: auto; padding: 1.5rem; text-align: center; }
    .gate > i { display: grid; place-content: center; width: 4rem; height: 4rem; border-radius: 50%; background: var(--p-content-hover-background); font-size: 1.5rem; }
    .gate .field, .gate p-button { width: 100%; text-align: start; }
    .bad { min-height: 1.25rem; color: light-dark(var(--p-red-600), var(--p-red-400)); }
    @media (max-width: 40rem) { .note { padding-inline: 1rem; } header { padding: 1rem 0.5rem; } }
  `],
})
export class Visitor {
  protected readonly desk = inject(Desk);
  private readonly links = inject(Links);
  protected readonly uploads = inject(Uploads);
  private readonly id = computed(() => this.desk.place().link);
  protected readonly link = computed(() => this.links.link(this.id()));
  protected readonly over = computed(() => isOver(this.link()!));
  protected readonly day = computed(() => longDay(this.link()!.until!));
  protected readonly password = linkedSignal<unknown, string>({ source: this.id, computation: () => '' });
  protected readonly wrong = linkedSignal<unknown, boolean>({ source: this.id, computation: () => false });
  /** Your server checks the password, and gives nothing before it is right. */
  protected readonly open = linkedSignal<unknown, boolean>({ source: this.id, computation: () => !this.link()?.password });
  protected readonly photos = computed(() => this.links.photosOf(this.link()!));
  protected readonly facts = computed(() => {
    const all = this.photos();
    if (!all.length) return '';
    const days = all.map(({ at }) => at.getTime());
    const [first, last] = [new Date(Math.min(...days)), new Date(Math.max(...days))];
    return `${first.toDateString() === last.toDateString() ? longDay(first) : between(first, last)}, ${count(all.length, 'photo')}`;
  });

  protected try(): void {
    if (this.password() === this.link()!.password) this.open.set(true);
    else this.wrong.set(true);
  }
  protected save(): void {
    void download(this.photos());
    this.desk.say(`${count(this.photos().length, 'photo')} on the way to your downloads`);
  }
  protected leave(event: Event): void {
    if (this.desk.viewing() || event.defaultPrevented) return;
    this.desk.place.set({ page: this.desk.place().page, album: this.desk.place().album });
  }
}
