import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, injectScreen } from 'optimus-ext/app-shell';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { type NotificationItem, OxNotificationList } from 'optimus-ext/notification-list';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { OxShortcuts } from 'optimus-ext/shortcuts';
import { OxSnackbar } from 'optimus-ext/snackbar';
import { BacklogPage } from './issue-tracker/backlog-page';
import { BoardPage } from './issue-tracker/board-page';
import { CreateDialog } from './issue-tracker/create-dialog';
import { Filters } from './issue-tracker/filters';
import { IssueView } from './issue-tracker/issue-view';
import { Issues } from './issue-tracker/issues';
import { JumpPalette, PAGES, SHORTCUTS, isForPage } from './issue-tracker/jump';
import { ListPage } from './issue-tracker/list-page';
import { ME } from './issue-tracker/model';
import { Options } from './issue-tracker/options';
import { Project } from './issue-tracker/project';
import { ReportsPage } from './issue-tracker/reports-page';
import { Selection } from './issue-tracker/selection';
import { SettingsPage } from './issue-tracker/settings-page';
import { Sprints } from './issue-tracker/sprints';
import { TimelinePage } from './issue-tracker/timeline-page';

/**
 * Work in sprints, as Jira and Linear do it, with everything working: a board with limits and lanes, a
 * backlog you drag into sprints, a timeline of epics, a table, reports, and issues with parts, links,
 * time and a conversation. This file only puts the pages together. What they show and change is in the
 * stores (`project`, `issues`, `sprints` and `filters`): put your API there, and `Project.place` in your router.
 */
@Component({
  selector: 'ox-issue-tracker-page',
  imports: [BacklogPage, BoardPage, Button, CreateDialog, IssueView, JumpPalette, ListPage, OX_APP_BAR_IMPORTS, OX_APP_SHELL_IMPORTS, OX_NAV_RAIL_IMPORTS, OxFocusBack, OxNotificationList, OxPagerStepper, OxShortcuts, OxSnackbar, Popover, ReportsPage, SettingsPage, TimelinePage],
  providers: [Filters, Issues, Options, Project, Selection, Sprints],
  template: `
    @let place = project.place();
    <ox-app-shell content="bleed">
      <ox-nav-rail oxAppShellNav [label]="project.name()">
        <a oxNavRailBrand href="#/board" (click)="$event.preventDefault(); project.show('board')"><i class="pi pi-compass" aria-hidden="true"></i><span class="ox-nav-rail-hide">{{ project.name() }}</span></a>
        @for (page of pages; track page.id) { <a oxNavItem [attr.href]="'#/' + page.id" [icon]="page.icon" [label]="page.name" [active]="place.page === page.id" (click)="$event.preventDefault(); project.show(page.id)"></a> }
      </ox-nav-rail>
      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle><i [class]="page().icon" aria-hidden="true"></i><h1>{{ page().name }}</h1></div>
        <div oxAppBarActions><p-button size="small" icon="pi pi-plus" label="New issue" (onClick)="create()" /></div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Search or go to" title="Search or go to" (click)="project.searching.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="project.unread()" [attr.aria-label]="project.unread() ? 'Notifications, ' + project.unread() + ' new' : 'Notifications'" title="Notifications" (click)="news.toggle($event)"></button>
        <ox-shortcuts oxAppBarEnd class="keys" [shortcuts]="shortcuts" />
      </ox-app-bar>
      <div class="frame">
        @if (!(place.issue && whole())) {
          <div #main class="page" tabindex="-1" [class.full]="place.page === 'board' || place.page === 'list' || place.page === 'timeline'">
            @switch (place.page) {
              @case ('board') { <ox-tracker-board /> }
              @case ('backlog') { <ox-tracker-backlog /> }
              @case ('timeline') { <ox-tracker-timeline /> }
              @case ('list') { <ox-tracker-list /> }
              @case ('reports') { <ox-tracker-reports /> }
              @case ('settings') { <ox-tracker-settings /> }
            }
          </div>
        }
        @if (place.issue; as key) {
          <section #panel class="issue" [class.whole]="whole()" tabindex="-1" [attr.aria-label]="'Issue ' + key" (keydown.escape)="escape($event)">
            @for (own of [key]; track own) {
              <ox-tracker-issue [key]="own">
                <ox-pager-stepper label="issue" [index]="at()" [total]="at() < 0 ? 0 : near().length" (onChange)="project.open(near()[$event])" />
                @if (!screen.phone()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="whole() ? 'pi pi-window-minimize' : 'pi pi-window-maximize'" [ariaLabel]="whole() ? 'Show it beside the page' : 'Show it on the whole page'" [title]="whole() ? 'Beside the page' : 'Whole page'" (onClick)="project.open(own, !whole())" /> }
                <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close the issue" title="Close" (onClick)="project.close()" />
              </ox-tracker-issue>
            }
          </section>
        }
      </div>
    </ox-app-shell>
    <p-popover #news ariaLabel="Notifications" appendTo="body"><div class="news"><ox-notification-list [items]="notices()" (onOpen)="$event.event.preventDefault(); news.hide(); openNotice($event.item.id)" (onMarkRead)="project.read([$event.id])" (onMarkUnread)="project.read([$event.id], false)" (onMarkAllRead)="project.read()" /></div></p-popover>
    <ox-tracker-create />
    <ox-tracker-jump />
    <ox-snackbar [(message)]="project.message" />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; overflow: clip; --ox-app-height: 100%; }
    ox-app-shell { height: 100%; }
    p-popover { display: contents; }
    .frame { position: relative; display: flex; height: 100%; min-height: 0; }
    .page { position: relative; container-type: inline-size; flex: 1; box-sizing: border-box; min-width: 0; padding: 1.25rem 1.5rem; overflow: auto; outline: none; }
    .page.full { overflow: hidden; }
    .issue { flex: none; box-sizing: border-box; width: min(34rem, 45%); padding: 0.75rem 1.25rem 1.5rem; border-inline-start: 1px solid var(--p-content-border-color); background: var(--p-content-background); overflow: auto; outline: none; }
    .issue.whole { flex: 1; width: auto; border: 0; }
    .issue.whole ox-tracker-issue { max-width: 78rem; margin: 0 auto; }
    .news { display: flex; flex-direction: column; width: min(24rem, 86vw); max-height: 28rem; }
    @media (max-width: 75rem) { .issue:not(.whole) { position: absolute; inset: 0 0 0 auto; z-index: 4; width: min(34rem, 92%); box-shadow: var(--p-overlay-modal-shadow); } }
    @media (max-width: 40rem) { .page { padding: 1rem; } .page.full { overflow: auto; } .issue { padding-inline: 1rem; } .keys { display: none; } }
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class IssueTrackerPage {
  protected readonly project = inject(Project);
  private readonly issues = inject(Issues);
  private readonly filters = inject(Filters);
  private readonly sprints = inject(Sprints);
  protected readonly screen = injectScreen();
  protected readonly pages = PAGES;
  protected readonly shortcuts = SHORTCUTS;
  protected readonly page = computed(() => PAGES.find(({ id }) => id === this.project.place().page) ?? PAGES[0]);
  /** On a phone there is no room for both. */
  protected readonly whole = computed(() => !!this.project.place().whole || this.screen.phone());
  protected readonly notices = computed<readonly NotificationItem[]>(() => this.project.notices().map(({ id, title, body, at, read, icon, author, issue }) => ({ id, title, body, href: `#/${issue}`, time: at, read, icon, source: this.project.person(author).name, severity: icon.includes('flag') ? 'warn' : 'info' })));
  /** The issues of this page, to go through them one by one. */
  protected readonly near = computed(() => {
    const { page } = this.project.place();
    const shown = this.filters.shown();
    return (page === 'board' ? shown.filter(({ sprint }) => sprint === this.sprints.running()?.id) : page === 'backlog' ? shown.filter((issue) => !this.issues.isDone(issue) || issue.sprint === this.sprints.running()?.id) : shown).map(({ key }) => key);
  });
  protected readonly at = computed(() => this.near().indexOf(this.project.place().issue ?? ''));
  private readonly view = viewChild(IssueView);
  private readonly main = viewChild<ElementRef<HTMLElement>>('main');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  constructor() {
    // Another issue starts at its top, and the keyboard goes on from there when what had the focus is gone.
    let before = '';
    afterRenderEffect(() => {
      const { page, issue } = this.project.place();
      const now = `${page}/${issue ?? ''}`;
      const [main, panel] = [this.main()?.nativeElement, this.panel()?.nativeElement];
      if (before && now !== before) {
        if (issue && panel) panel.scrollTop = 0;
        if (!before.startsWith(`${page}/`) && main) main.scrollTop = 0;
        setTimeout(() => (!document.activeElement || document.activeElement === document.body) && (panel ?? main)?.focus({ preventScroll: true }));
      }
      before = now;
    });
  }

  protected create(): void {
    const { page } = this.project.place();
    this.project.creating.set(page === 'board' ? { sprint: this.sprints.running()?.id } : {});
  }
  protected openNotice(id: string): void {
    this.project.read([id]);
    const notice = this.project.notices().find((own) => own.id === id);
    if (notice) this.project.open(notice.issue);
  }
  protected escape(event: Event): void {
    if (event.defaultPrevented || (event.target as Element).closest('input, ox-rich-text')) return;
    this.project.close();
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.project.searching.set(true);
    }
    if (!isForPage(event)) return;
    const { issue } = this.project.place();
    const page = PAGES.find((own) => own.key === event.key);
    if (Date.now() - this.going() < 1200 && page) this.project.show(page.id);
    else if (event.key === 'g') this.going.set(Date.now());
    else if (event.key === 'c') this.create();
    else if (event.key === '/') document.querySelector<HTMLElement>('ox-tracker-filter-bar input')?.focus();
    else if (issue && (event.key === 'j' || event.key === 'k')) this.step(event.key === 'j' ? 1 : -1);
    else if (issue && event.key === 'i') this.issues.set([issue], { assignee: ME }, `${issue} is yours`);
    else if (issue && event.key === 'm') this.view()?.answer();
    else if (issue && event.key === 'f') this.project.open(issue, !this.whole());
    else if (issue && event.key === 'Escape') this.project.close();
    else return;
    if (event.key !== 'g') this.going.set(0);
    event.preventDefault();
  }
  private step(by: number): void {
    const next = this.near()[this.at() + by];
    if (next) this.project.open(next);
  }
}
