import { Component, booleanAttribute, computed, inject, input, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxQrCode } from 'optimus-ext/qr-code';
import { Desk } from './desk';
import { LinkForm } from './link-form';
import { Links, addressOf, isOver } from './links';
import { LOOK } from './look';
import type { Link } from './model';
import { Picture } from './parts';
import { count, daysBetween, longDay } from './words';

/** A link you gave away: what it opens, until when, how often it was opened, and the page as they see it. */
@Component({
  selector: 'ox-photos-link-card',
  imports: [Button, LinkForm, OxCopyField, OxQrCode, Picture, Tag],
  template: `
    @let own = link();
    <div class="head">
      @if (cover(); as photo) { <ox-photos-picture [photo]="photo" /> }
      <div class="grow"><h3 class="cut">{{ own.name }}</h3><p class="muted small">{{ about() }}</p></div>
      @if (over()) { <p-tag severity="secondary" value="Ended" /> }
    </div>
    @if (part() === 'form') { <ox-photos-link-form closable [link]="own" [album]="own.album" (made)="part.set(null)" (closed)="part.set(null)" /> }
    @else {
      @if (!over()) { <ox-copy-field [ariaLabel]="'Address of ' + own.name" [value]="address()" /> }
      @if (part() === 'code') { <div class="code"><ox-qr-code [value]="address()" [label]="'Code for ' + own.name" /><p class="muted small">Point a phone at it to open the page.</p></div> }
      <p class="facts muted small">@for (fact of facts(); track fact.text) { <span><i [class]="fact.icon" aria-hidden="true"></i>{{ fact.text }}</span> }</p>
      <div class="line wrap does">
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-eye" label="See what they see" (onClick)="see()" />
        @if (!over()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-qrcode" label="Code" [attr.aria-expanded]="part() === 'code'" (onClick)="part.set(part() === 'code' ? null : 'code')" /> }
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [label]="over() ? 'Open it again' : 'Change'" (onClick)="part.set('form')" />
        <p-button size="small" severity="danger" [text]="true" icon="pi pi-trash" label="Remove" (onClick)="links.remove(own.id)" />
      </div>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .head { display: flex; align-items: center; gap: 0.75rem; }
    ox-photos-picture { flex: none; width: 3.5rem; height: 3.5rem; border-radius: var(--p-border-radius-md); }
    .facts { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; }
    .facts span { display: inline-flex; align-items: center; gap: 0.375rem; }
    .code { display: grid; justify-items: center; gap: 0.5rem; }
    .does { margin-inline: 0 -0.5rem; gap: 0.25rem; }
  `],
})
export class LinkCard {
  protected readonly links = inject(Links);
  private readonly desk = inject(Desk);
  readonly link = input.required<Link>();
  /** Just made: the code is open. */
  readonly fresh = input(false, { transform: booleanAttribute });
  protected readonly part = linkedSignal<'form' | 'code' | null>(() => (this.fresh() ? 'code' : null));
  protected readonly address = computed(() => addressOf(this.link()));
  protected readonly over = computed(() => isOver(this.link()));
  private readonly photos = computed(() => this.links.photosOf(this.link()));
  protected readonly cover = computed(() => this.photos()[0]);
  protected readonly about = computed(() => `${this.link().album ? 'Album, ' : ''}${count(this.photos().length, 'photo')}, opened ${count(this.link().views, 'time')}`);
  protected readonly facts = computed(() => {
    const { until, password, download, upload, details } = this.link();
    const left = until ? daysBetween(new Date(), until) : 0;
    return [
      { icon: 'pi pi-clock', text: !until ? 'Until you remove it' : this.over() ? `Ended on ${longDay(until)}` : left ? `${count(left, 'day')} left` : 'Last day' },
      ...(password ? [{ icon: 'pi pi-key', text: `Password: ${password}` }] : []),
      { icon: 'pi pi-download', text: download ? 'May download' : 'Only looking' },
      ...(upload ? [{ icon: 'pi pi-upload', text: 'May add photos' }] : []),
      ...(details ? [{ icon: 'pi pi-map-marker', text: 'Shows place and camera' }] : []),
    ];
  });

  protected see(): void {
    this.desk.sharing.set(null);
    this.desk.viewing.set(null);
    this.desk.place.update((place) => ({ ...place, link: this.link().id }));
  }
}
