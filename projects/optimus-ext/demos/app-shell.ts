import { Component, computed, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { OX_ACCOUNT_MENU_IMPORTS } from 'optimus-ext/account-menu';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS, type AppShellChrome } from 'optimus-ext/app-shell';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';

const BOX = '--ox-app-height: 34rem; height: 34rem; overflow: hidden; border: 1px solid var(--p-content-border-color); transform: translateZ(0)';
const SMALL_BOX = '--ox-app-height: 16rem; height: 16rem; overflow: hidden; border: 1px solid var(--p-content-border-color); transform: translateZ(0)';

interface Doc {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly date: string;
  readonly text: string;
}

/**
 * A whole app
 * An app from the parts, the place to start one: the drawer with its links, the bar with tabs, buttons, a bell and the account menu, and a page with a list and its open item. Copy it, put your router's links on the `<a>` elements and your data in the signals.
 */
@Component({
  selector: 'ox-demo-app-shell-app',
  imports: [Button, Tag, ...OX_APP_SHELL_IMPORTS, ...OX_NAV_RAIL_IMPORTS, ...OX_APP_BAR_IMPORTS, ...OX_ACCOUNT_MENU_IMPORTS, ...OX_PAGE_LAYOUT_IMPORTS, ...OX_ROW_LIST_IMPORTS],
  template: `
    <ox-app-shell content="bleed" style="${BOX}" [(collapsed)]="collapsed">
      <ox-nav-rail oxAppShellNav label="Apps">
        <a oxNavRailBrand href="#" (click)="$event.preventDefault()"><i class="pi pi-compass" aria-hidden="true"></i><span class="ox-nav-rail-hide">Northstar</span></a>
        @for (app of apps; track app.id) {
          <a oxNavItem href="#" [icon]="app.icon" [label]="app.name" [badge]="app.unread" [badgeLabel]="app.unread ? app.unread + ' unread' : null" [active]="app.id === current()" (click)="$event.preventDefault(); current.set(app.id)"></a>
        }
      </ox-nav-rail>

      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle><i [class]="app().icon" aria-hidden="true"></i><h1>{{ app().name }}</h1></div>
        <nav oxAppBarTabs aria-label="Views">
          @for (name of views; track name) {
            <a href="#" [attr.aria-current]="name === tab() ? 'page' : null" (click)="$event.preventDefault(); tab.set(name)">{{ name }}</a>
          }
        </nav>
        <div oxAppBarActions><p-button icon="pi pi-plus" label="New" size="small" /></div>
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-bell" [badge]="3" aria-label="Notifications, 3 unread"></button>
        <ox-account-menu oxAppBarEnd name="Robin de Vries" detail="robin · Editor">
          <button type="button" oxAccountMenuItem icon="pi pi-moon" label="Appearance" [value]="dark() ? 'Dark' : 'Light'" (click)="dark.set(!dark())"></button>
          <button type="button" oxAccountMenuItem icon="pi pi-language" label="Language" value="English"></button>
          <div oxAccountMenuGroup><button type="button" oxAccountMenuItem icon="pi pi-sign-out" label="Sign out"></button></div>
        </ox-account-menu>
      </ox-app-bar>

      <ox-page-layout narrow="one" [(view)]="view">
        <aside oxPageSide>
          <ul oxRowList>
            @for (doc of docs; track doc.id) {
              <li><a oxRow href="#" icon="pi pi-file" [name]="doc.title" [meta]="doc.author" [selected]="doc.id === open().id" (click)="$event.preventDefault(); open.set(doc); view.set('main')">{{ doc.date }}</a></li>
            }
          </ul>
        </aside>
        <section oxPageMain>
          <div style="display: flex; align-items: center; gap: 0.5rem">
            <button type="button" oxPageBack aria-label="Back to the list"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
            <h2 style="margin: 0; font-size: 1.125rem">{{ open().title }}</h2>
            <p-tag [value]="open().date" severity="secondary" />
          </div>
          <p style="margin: 0; max-width: 40rem">{{ open().text }}</p>
        </section>
      </ox-page-layout>
    </ox-app-shell>
  `,
})
export class AppShellAppDemo {
  readonly apps = [
    { id: 'docs', name: 'Documents', icon: 'pi pi-file', unread: 0 },
    { id: 'mail', name: 'Mail', icon: 'pi pi-inbox', unread: 12 },
    { id: 'calendar', name: 'Calendar', icon: 'pi pi-calendar', unread: 0 },
  ];
  readonly views = ['Recent', 'Shared', 'Archive'];
  readonly docs: readonly Doc[] = [
    { id: '1', title: 'Opening the new office', author: 'Noor Bakker', date: '12 Dec', text: 'Desks arrive on Monday; the network is tested the day before.' },
    { id: '2', title: 'Budget for next year', author: 'Sam Jansen', date: '9 Dec', text: 'Three scenarios, with the second one as the proposal.' },
    { id: '3', title: 'Travel policy', author: 'Robin de Vries', date: '2 Dec', text: 'The train comes first for every trip under six hours.' },
  ];
  readonly collapsed = signal(false);
  readonly current = signal('docs');
  readonly app = computed(() => this.apps.find((app) => app.id === this.current()) ?? this.apps[0]);
  readonly tab = signal('Recent');
  readonly open = signal(this.docs[0]);
  readonly view = signal<'side' | 'main'>('side');
  readonly dark = signal(false);
}

/**
 * Less frame
 * `chrome="quiet"` fades the drawer and the bar out while someone writes; `none` leaves the page alone, for a presentation.
 */
@Component({
  selector: 'ox-demo-app-shell-chrome',
  imports: [Button, ...OX_APP_SHELL_IMPORTS, ...OX_NAV_RAIL_IMPORTS, ...OX_APP_BAR_IMPORTS],
  template: `
    <ox-app-shell style="${SMALL_BOX}" content="wide" [chrome]="chrome()">
      <ox-nav-rail oxAppShellNav><a oxNavItem href="#" icon="pi pi-file" label="Documents" active></a></ox-nav-rail>
      <ox-app-bar oxAppShellBar><div oxAppBarTitle><h1>Documents</h1></div></ox-app-bar>
      <div style="display: flex; gap: 0.5rem">
        @for (option of options; track option) {
          <p-button size="small" severity="secondary" [outlined]="chrome() !== option" [label]="option" (onClick)="chrome.set(option)" />
        }
      </div>
    </ox-app-shell>
  `,
})
export class AppShellChromeDemo {
  readonly options: readonly AppShellChrome[] = ['full', 'quiet', 'none'];
  readonly chrome = signal<AppShellChrome>('full');
}
