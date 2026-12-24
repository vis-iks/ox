import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { Spot } from './data';
import { DAY_NAMES, hoursText, openState } from './hours';
import { LOOK } from './look';
import { Notices } from './notice';
import { Places } from './places';
import { PopularTimes } from './popular-times';
import { SpotList } from './spot-list';

/** The facts of a place: where, when it is open, how to reach it, how busy it gets, and what is like it nearby. */
@Component({
  selector: 'ox-explore-overview',
  imports: [Button, PopularTimes, SpotList, Tooltip],
  template: `
    @let it = spot();
    @if (it.data.text) { <p>{{ it.data.text }}</p> }
    <ul class="rows">
      <li class="row"><i class="pi pi-map-marker" aria-hidden="true"></i><span class="grow">{{ it.address || 'No address yet' }}, Amsterdam</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-copy" ariaLabel="Copy the address" pTooltip="Copy" (onClick)="copy(it.address + ', Amsterdam', 'Address')" /></li>
      <li class="row hours">
        <i class="pi pi-clock" aria-hidden="true"></i>
        <details>
          <summary><span [class]="state().soon ? 'soon' : state().open ? 'open' : 'shut'">{{ state().text }}</span>@if (state().detail) {<span>· {{ state().detail }}</span>}<i class="pi pi-chevron-down" aria-hidden="true"></i></summary>
          <dl>
            @for (day of week(); track day.name) {
              <dt [class.today]="day.today">{{ day.name }}</dt><dd [class.today]="day.today">{{ day.text }}</dd>
            }
          </dl>
        </details>
      </li>
      @if (it.data.phone; as phone) {
        <li class="row"><i class="pi pi-phone" aria-hidden="true"></i><a class="grow" [href]="'tel:' + phone.replaceAll(' ', '')">{{ phone }}</a><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-copy" ariaLabel="Copy the phone number" pTooltip="Copy" (onClick)="copy(phone, 'Phone number')" /></li>
      }
      @if (it.data.website; as website) {
        <li class="row"><i class="pi pi-globe" aria-hidden="true"></i><a class="grow" target="_blank" rel="noopener" [href]="'https://' + website">{{ website }}</a></li>
      }
      <li class="row"><i class="pi pi-pencil" aria-hidden="true"></i>
        @if (places.suggested().has(it.id)) {
          <span class="grow">Your change is being checked</span><p-button size="small" severity="secondary" [text]="true" label="Take back" (onClick)="places.withdraw(it.id)" />
        } @else {
          <button type="button" class="main" (click)="places.edit(it)">Suggest a change</button>
        }
      </li>
    </ul>
    @if (it.data.photos.length) {
      <div class="strip">
        @for (photo of it.data.photos.slice(0, 4); track photo.id; let index = $index) {
          <button type="button" [attr.aria-label]="'Photo ' + (index + 1) + ' of ' + it.data.photos.length" (click)="places.viewing.set({ title: it.title, photos: it.data.photos, index })"><img [src]="photo.src" alt="" />@if (index === 3 && it.data.photos.length > 4) {<span>+{{ it.data.photos.length - 4 }}</span>}</button>
        }
      </div>
    }
    <ox-explore-popular-times [week]="it.data.hours" [peak]="it.data.peak" [now]="places.now()" />
    @if (alike().length) {
      <h3>Also nearby</h3>
      <ox-explore-spots [spots]="alike()" />
    }
  `,
  styles: [LOOK, `
    a { color: inherit; text-decoration: none; overflow-wrap: anywhere; }
    a:hover { text-decoration: underline; }
    .hours { align-items: flex-start; }
    .hours > i { margin-top: 0.375rem; }
    details { flex: 1; }
    summary { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; list-style: none; padding: 0.125rem 0; border-radius: var(--p-content-border-radius); cursor: pointer; }
    summary::-webkit-details-marker { display: none; }
    summary i { margin-inline-start: auto; color: var(--p-text-muted-color); font-size: 0.75rem; }
    details[open] summary i { rotate: 180deg; }
    summary:focus-visible { outline: 2px solid var(--p-primary-color); }
    dl { display: grid; grid-template-columns: 1fr auto; gap: 0.375rem 1rem; margin: 0.5rem 0 0; font-size: 0.875rem; }
    dd { margin: 0; text-align: end; font-variant-numeric: tabular-nums; }
    .today { font-weight: 600; }
    .strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.25rem; }
    .strip button { position: relative; overflow: hidden; aspect-ratio: 1; padding: 0; border: 0; border-radius: var(--p-content-border-radius); cursor: pointer; }
    .strip button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .strip img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .strip span { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(0 0 0 / 50%); color: #fff; font-weight: 600; }
  `],
})
export class PlaceOverview {
  protected readonly places = inject(Places);
  private readonly notices = inject(Notices);
  readonly spot = input.required<Spot>();
  protected readonly state = computed(() => openState(this.spot().data.hours, this.places.now()));
  protected readonly week = computed(() => [1, 2, 3, 4, 5, 6, 0].map((day) => ({ name: DAY_NAMES[day], text: hoursText(this.spot().data.hours[day]), today: day === this.places.now().getDay() })));
  protected readonly alike = computed(() => {
    const it = this.spot();
    const away = (own: Spot): number => Math.hypot((own.position[0] - it.position[0]) * 0.61, own.position[1] - it.position[1]);
    return this.places.spots().filter((own) => own.category === it.category && own.id !== it.id).sort((a, b) => away(a) - away(b)).slice(0, 3);
  });

  protected copy(text: string, what: string): void {
    void navigator.clipboard?.writeText(text);
    this.notices.say(`${what} copied`);
  }
}
