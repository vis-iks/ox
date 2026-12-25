import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { BookingsPage } from './feedback-button/bookings-page';
import { ButtonPage } from './feedback-button/button-page';
import { Desk } from './feedback-button/desk';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './feedback-button/jump';
import { Reports } from './feedback-button/reports';
import { ReportsPage } from './feedback-button/reports-page';
import { FeedbackWidget } from './feedback-button/widget/feedback-widget';
import type { KindId } from './feedback-button/widget/model';
import { KINDS } from './feedback-button/widget/questions';

/**
 * A button for any app, that opens a form to report a problem, ask for something new or ask how it works:
 * questions that follow the answers, a picture of the page to draw on, pointing at the part it is about, ideas of
 * others to vote for, and what came of what you sent. All of that is `feedback-button/widget`, one folder to copy.
 *
 * Around it is an app to use it on, a boat hire, with the page where the team reads and answers what comes in and
 * the page where you set the button up. This file only puts them together. `Reports` keeps everything: put your
 * server there, and `Desk.place` in your router.
 */
@Component({
  selector: 'ox-feedback-page',
  imports: [BookingsPage, Button, ButtonPage, FeedbackWidget, JumpPalette, Menu, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxPagerStepper, OxShortcuts, OxSnackbar, ReportsPage],
  providers: [Desk, Reports],
  template: `
    @let place = desk.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav label="Quayside">
        <a oxNavRailBrand href="#/bookings" (click)="$event.preventDefault(); desk.show('bookings')"><i class="pi pi-compass" aria-hidden="true"></i><span class="ox-nav-rail-hide">Quayside</span></a>
        @for (page of pages; track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [badge]="page.id === 'reports' && reports.unread() ? '' + reports.unread() : null" [active]="place.page === page.id" (click)="$event.preventDefault(); desk.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (alone()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-arrow-left" ariaLabel="Back to all of them" title="Back to all of them" (onClick)="desk.show('reports')" /> } @else { <i [class]="page().icon" aria-hidden="true"></i> }
          <h1>{{ page().name }}</h1>
        </div>
        <div oxAppBarActions>@if (place.report) { <ox-pager-stepper label="report" [index]="at()" [total]="at() < 0 ? 0 : near().length" (onChange)="step($event)" /> }</div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="desk.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-megaphone" aria-label="Tell us something" title="Tell us something" aria-haspopup="menu" (click)="help.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
      </ox-app-bar>
      <div #main class="page" tabindex="-1" [class.full]="place.page === 'reports'">
        @switch (place.page) {
          @case ('bookings') { <ox-feedback-bookings (told)="widget()?.start('problem', failed)" /> }
          @case ('reports') { <ox-feedback-reports /> }
          @case ('button') { <ox-feedback-button-page /> }
        }
      </div>
    </ox-app-shell>
    <p-menu #help appendTo="body" [popup]="true" [model]="$any(asks())" />
    <ox-feedback-jump (tell)="tell($event)" />
    @if (place.page !== 'button') { <ox-feedback-widget [api]="reports.api" [setup]="desk.setup()" [page]="page().name" [more]="{ Version: '4.12.0' }" [quiet]="desk.searching()" /> }
    <ox-snackbar [(message)]="desk.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-menu { display: contents; }
    .page { position: relative; container-type: inline-size; box-sizing: border-box; height: 100%; min-width: 0; padding: 1.25rem 1.5rem 5rem; overflow: auto; outline: none; }
    .page.full { padding-bottom: 1.25rem; overflow: hidden; }
    @media (max-width: 40rem) { .page { padding-inline: 1rem; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class FeedbackPage {
  protected readonly desk = inject(Desk);
  protected readonly reports = inject(Reports);
  private readonly screen = injectScreen();
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  /** What is known already when the export failed. */
  protected readonly failed = { happened: 'I pressed Export and it did not work', expected: 'A file with the bookings of today' };
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.desk.place().page)!);
  /** A report has the page to itself, so there is a way back. */
  protected readonly alone = computed(() => !!this.desk.place().report && (this.screen.narrow() || this.reports.view() === 'board'));
  protected readonly near = computed(() => (this.reports.view() === 'board' ? this.reports.shown() : this.reports.listed()).map(({ id }) => id));
  protected readonly at = computed(() => this.near().indexOf(this.desk.place().report ?? ''));
  protected readonly asks = computed(() => [...this.desk.setup().kinds.map((id) => ({ label: KINDS[id].name, icon: KINDS[id].icon, command: () => this.tell(id) })), { separator: true }, { label: 'What you sent', icon: 'pi pi-history', command: () => this.widget()?.follow() }]);
  protected readonly widget = viewChild(FeedbackWidget);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    let before = '';
    afterRenderEffect(() => {
      const { page } = this.desk.place();
      const main = this.main()?.nativeElement;
      if (before && page !== before && main) {
        main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && main.focus({ preventScroll: true }));
      }
      before = page;
    });
  }
  protected tell(kind: KindId): void {
    if (this.desk.place().page === 'button') this.desk.show('bookings');
    // The button is on the page after the next drawing.
    setTimeout(() => this.widget()?.start(kind));
  }
  protected step(at: number): void {
    const next = this.near()[at];
    if (next) this.desk.show('reports', next);
  }
  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      return this.desk.searching.set(true);
    }
    if (!isForPage(event)) return;
    const page = PAGES.find(({ key }) => key === event.key);
    const inside = this.desk.place().page === 'reports';
    if (Date.now() - this.going() < 1200 && page) this.desk.show(page.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === '/') this.main()?.nativeElement.querySelector<HTMLElement>('input[type=search]')?.focus();
    else if (inside && (event.key === 'j' || event.key === 'k')) this.step(this.at() + (event.key === 'j' ? 1 : -1));
    else if (inside && event.key === 'Escape' && this.desk.place().report) this.desk.show('reports');
    else return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
}
