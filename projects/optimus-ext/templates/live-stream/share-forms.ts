import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Slider } from '@openng/optimus-ui/slider';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxCopyField } from 'optimus-ext/copy-field';
import { Channels } from './channels';
import { FORM_STYLES } from './form-styles';
import { ME, clock } from './model';
import { scene } from './pictures';
import { Playback } from './playback';
import { Timers } from './timers';
import { View } from './view';

const SITE = 'https://live.example.test';
/** How far back a clip can go, in seconds. */
const REACH = 90;

/** Cuts the last moments of a stream into a clip with a title. */
@Component({
  selector: 'ox-live-stream-clip',
  imports: [ButtonModule, FormsModule, InputText, OxCopyField, Slider],
  template: `
    @if (link(); as address) {
      <div class="ready">
        <img [src]="still()" alt="" />
        <p><strong>{{ title() }}</strong> is in the clips of {{ channel().name }}.</p>
        <ox-copy-field [value]="address" ariaLabel="Address of the clip" />
        <div class="foot"><p-button severity="secondary" [text]="true" label="Close" (onClick)="done.emit()" /><p-button icon="pi pi-play" label="Watch the clip" (onClick)="watch()" /></div>
      </div>
    } @else {
      <form (ngSubmit)="save()">
        <div class="picture"><img [src]="still()" alt="" /><span>{{ time(range()[1] - range()[0]) }}</span></div>
        <div class="field">
          <span class="label">Which part</span>
          <p-slider ariaLabel="Which part" name="range" [range]="true" [min]="0" [max]="reach" [ngModel]="range()" (ngModelChange)="cut($event)" />
          <span class="ends"><span class="hint">{{ ago(range()[0]) }}</span><span class="hint">{{ ago(range()[1]) }}</span></span>
        </div>
        <div class="field"><label for="clip-title">Title</label><input pInputText id="clip-title" data-first name="title" autocomplete="off" maxlength="80" [ngModel]="title()" (ngModelChange)="title.set($event)" /><span class="hint">Between 5 and 60 seconds. Everybody can see the clip.</span></div>
        <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Publish" [loading]="busy()" [disabled]="!title().trim()" /></div>
      </form>
    }
  `,
  styles: `
    ${FORM_STYLES}
    .ready { display: grid; gap: 1rem; }
    img { display: block; width: 100%; border-radius: var(--p-content-border-radius); }
    .picture { position: relative; }
    .picture span { position: absolute; right: 0.5rem; bottom: 0.5rem; padding: 0.125rem 0.5rem; border-radius: 4px; background: rgb(0 0 0 / 0.7); color: #fff; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    p-slider { margin: 0.625rem 0.625rem 0.5rem; }
    .ends { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; }
  `,
})
export class ClipForm {
  private readonly channels = inject(Channels);
  private readonly timers = inject(Timers);
  private readonly view = inject(View);
  readonly channelId = input.required<string>();
  readonly done = output<void>();
  protected readonly time = clock;
  protected readonly reach = REACH;
  protected readonly range = signal<readonly [number, number]>([REACH - 30, REACH]);
  protected readonly title = signal('');
  protected readonly busy = signal(false);
  protected readonly link = signal<string | null>(null);
  protected readonly channel = computed(() => this.channels.of(this.channelId()));
  protected readonly still = computed(() => scene(this.channels.category(this.channel().categoryId).scene, this.channel().hue));
  private readonly made = signal('');

  protected ago(at: number): string {
    return at === REACH ? 'now' : `${REACH - at} s ago`;
  }

  /** The end that moved stops where the clip would be too short or too long. */
  protected cut([start, end]: [number, number]): void {
    const [before] = this.range();
    if (start !== before) this.range.set([Math.min(Math.max(start, end - 60), end - 5), end]);
    else this.range.set([start, Math.max(Math.min(end, start + 60), start + 5)]);
  }

  protected save(): void {
    if (this.busy() || !this.title().trim()) return;
    this.busy.set(true);
    this.timers.after(1100, () => {
      this.busy.set(false);
      const { id } = this.channels.record(this.channelId(), { kind: 'clip', title: this.title().trim(), seconds: this.range()[1] - this.range()[0], views: 1, daysAgo: 0, hue: this.channel().hue, by: ME });
      this.made.set(id);
      this.link.set(`${SITE}/${this.channelId()}/${id}`);
    });
  }

  protected watch(): void {
    this.done.emit();
    this.view.go({ page: 'channel', id: this.channelId(), recording: this.made() });
  }
}

/** The address of a channel, category or video, if you want from this moment. */
@Component({
  selector: 'ox-live-stream-share',
  imports: [ButtonModule, Checkbox, FormsModule, OxCopyField],
  template: `
    <form (ngSubmit)="done.emit()">
      <ox-copy-field [value]="address()" ariaLabel="Address" />
      @if (playback.channelId() === path()) { <label class="check"><p-checkbox name="now" [binary]="true" [ngModel]="now()" (ngModelChange)="now.set($event)" />Start at this moment, also later</label> }
      <div class="ways">
        <p-button severity="secondary" icon="pi pi-envelope" label="Mail" (onClick)="view.copy(mail(), 'Text for your mail copied')" />
        <p-button severity="secondary" icon="pi pi-code" label="Put in a page" (onClick)="view.copy(frame(), 'Code for your page copied')" />
      </div>
    </form>
  `,
  styles: `${FORM_STYLES} .check { display: flex; align-items: center; gap: 0.625rem; font-weight: 400; } .ways { display: flex; flex-wrap: wrap; gap: 0.5rem; }`,
})
export class ShareForm {
  protected readonly playback = inject(Playback);
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  readonly name = input.required<string>();
  readonly path = input.required<string>();
  readonly done = output<void>();
  protected readonly now = signal(false);
  protected readonly address = computed(() => `${SITE}/${this.path()}${this.now() ? `?from=${this.channels.of(this.path()).minutes}m` : ''}`);
  protected readonly mail = computed(() => `Look at this: ${this.name()}\n${this.address()}`);
  protected readonly frame = computed(() => `<iframe src="${this.address()}" width="640" height="360" allowfullscreen></iframe>`);
}

/** Tells the people of the site that something is wrong. */
@Component({
  selector: 'ox-live-stream-report',
  imports: [ButtonModule, FormsModule, RadioButton, Textarea],
  template: `
    <form (ngSubmit)="save()">
      <div class="reasons" role="radiogroup" aria-label="What is wrong?">
        @for (own of reasons; track own) { <label><p-radiobutton name="reason" [value]="own" [ngModel]="reason()" (ngModelChange)="reason.set($event)" />{{ own }}</label> }
      </div>
      <div class="field"><label for="report-words">What happened?</label><textarea pTextarea id="report-words" name="words" rows="3" maxlength="400" placeholder="Not needed" [ngModel]="words()" (ngModelChange)="words.set($event)"></textarea></div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Send" [disabled]="!reason()" /></div>
    </form>
  `,
  styles: `${FORM_STYLES} .reasons { display: grid; gap: 0.75rem; } .reasons label { display: flex; align-items: center; gap: 0.625rem; font-weight: 400; }`,
})
export class ReportForm {
  private readonly view = inject(View);
  readonly done = output<void>();
  protected readonly reasons = ['It is hateful or a threat', 'It is advertising or a scam', 'It is not for all ages', 'Something else'];
  protected readonly reason = signal('');
  protected readonly words = signal('');

  protected save(): void {
    this.view.say('Thank you. Somebody looks at it today');
    this.done.emit();
  }
}
