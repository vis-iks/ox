import { Component, booleanAttribute, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Albums } from './albums';
import { Links } from './links';
import { LOOK } from './look';
import type { Link } from './model';
import { addDays, count, daysBetween, longDay } from './words';

type Until = 'never' | 'day' | 'week' | 'month' | 'date';
const DAYS: Readonly<Partial<Record<Until, number>>> = { day: 1, week: 7, month: 30 };

/** What a link opens, for how long, and what somebody who has it may do. */
@Component({
  selector: 'ox-photos-link-form',
  imports: [Button, DatePicker, FormsModule, InputText, Select, ToggleSwitch],
  template: `
    <form class="stack" (ngSubmit)="save()">
      <div class="field"><label for="photos-link-name">Title on the page</label><input pInputText fluid id="photos-link-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
      <div class="two">
        <div class="field"><label for="photos-link-until">Works until</label><p-select inputId="photos-link-until" name="until" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="choices" [ngModel]="until()" (ngModelChange)="until.set($event)" /></div>
        @if (until() === 'date') { <div class="field"><label for="photos-link-day">Last day</label><p-datepicker inputId="photos-link-day" name="day" fluid appendTo="body" dateFormat="D d M yy" [firstDayOfWeek]="1" [minDate]="today" [ngModel]="day()" (ngModelChange)="day.set($event)" /></div> }
        <div class="field"><label for="photos-link-password">Password</label><input pInputText fluid id="photos-link-password" name="password" autocomplete="off" placeholder="None" [ngModel]="password()" (ngModelChange)="password.set($event)" /></div>
      </div>
      <div class="stack may">
        <label class="line" for="photos-link-download"><span class="grow">They may download</span><p-toggleswitch inputId="photos-link-download" name="download" [ngModel]="download()" (ngModelChange)="download.set($event)" /></label>
        @if (album()) { <label class="line" for="photos-link-upload"><span class="grow">They may add photos</span><p-toggleswitch inputId="photos-link-upload" name="upload" [ngModel]="upload()" (ngModelChange)="upload.set($event)" /></label> }
        <label class="line" for="photos-link-details"><span class="grow">They see place and camera</span><p-toggleswitch inputId="photos-link-details" name="details" [ngModel]="details()" (ngModelChange)="details.set($event)" /></label>
      </div>
      <div class="line"><span class="grow small muted">{{ sum() }}</span>@if (closable()) { <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="closed.emit()" /> }<p-button type="submit" [label]="link() ? 'Save' : 'Make a link'" [disabled]="until() === 'date' && !day()" /></div>
    </form>
  `,
  styles: [LOOK, `
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 1rem; }
    .may { gap: 0.625rem; }
    label.line { min-height: 1.75rem; cursor: pointer; }
  `],
})
export class LinkForm {
  private readonly links = inject(Links);
  private readonly albums = inject(Albums);
  /** The link to change; without one it makes a new one. */
  readonly link = input<Link>();
  readonly album = input<string>();
  readonly photos = input<readonly string[]>([]);
  readonly closable = input(false, { transform: booleanAttribute });
  readonly made = output<Link>();
  readonly closed = output<void>();
  protected readonly today = new Date();
  protected readonly choices: { id: Until; name: string }[] = [{ id: 'never', name: 'You remove it' }, { id: 'day', name: 'Tomorrow' }, { id: 'week', name: 'A week from now' }, { id: 'month', name: 'A month from now' }, { id: 'date', name: 'A day you choose' }];

  protected readonly name = linkedSignal(() => this.link()?.name ?? this.albums.album(this.album())?.name ?? (this.photos().length === 1 ? 'A photo' : 'A few photos'));
  protected readonly until = linkedSignal<Until>(() => (this.link() ? (this.link()!.until ? 'date' : 'never') : 'month'));
  protected readonly day = linkedSignal<Date | null>(() => this.link()?.until ?? null);
  protected readonly password = linkedSignal(() => this.link()?.password ?? '');
  protected readonly download = linkedSignal(() => this.link()?.download ?? true);
  protected readonly upload = linkedSignal(() => this.link()?.upload ?? false);
  protected readonly details = linkedSignal(() => this.link()?.details ?? false);
  private readonly end = computed(() => { const until = this.until(); return until === 'never' ? undefined : until === 'date' ? (this.day() ?? undefined) : addDays(this.today, DAYS[until]!); });
  protected readonly sum = computed(() => { const end = this.end(); return end ? `Until ${longDay(end)}, ${count(Math.max(0, daysBetween(this.today, end)), 'day')}` : this.until() === 'date' ? 'Choose the last day.' : 'Until you remove it'; });

  protected save(): void {
    if (this.until() === 'date' && !this.day()) return;
    const how = { name: this.name().trim() || 'Photos', until: this.end(), password: this.password().trim(), download: this.download(), upload: this.upload(), details: this.details() };
    const old = this.link();
    if (old) { this.links.change(old.id, how); this.made.emit({ ...old, ...how }); } else this.made.emit(this.links.make({ ...how, album: this.album(), photos: this.album() ? [] : this.photos() }));
  }
}
