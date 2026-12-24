import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Tag } from '@openng/optimus-ui/tag';
import { OX_APP_BAR_IMPORTS } from 'optimus-ext/app-bar';
import { OX_APP_SHELL_IMPORTS } from 'optimus-ext/app-shell';
import { OxCommandPalette, type PaletteGroup, type PalettePick } from 'optimus-ext/command-palette';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { filter, map } from 'rxjs';
import { Docs } from './data/docs';
import { LevelIcon } from './level-icons';
import { RECIPES } from './recipes';
import { levelOf, nameOfOne } from './taxonomy';
import { Theme } from './theme';
import { ThemeMenu } from './theme-menu';
import { BASIC_DOCS, componentsOf, GROUPS, OPTIMUS, type Purpose, purposeOf, PURPOSES, titleOf } from './purposes';
import { Logo } from './logo';

const link = (purpose: Purpose) => ({ id: purpose.id, name: purpose.name, icon: purpose.icon });

/** What is not a component. */
const PAGES = [
  { id: 'recipes', name: 'Recipes', icon: 'pi pi-th-large' },
  { id: 'foundations', name: 'Foundations', icon: 'pi pi-wrench' },
];

@Component({
  selector: 'sc-shell',
  imports: [RouterLink, RouterOutlet, LevelIcon, Logo, OxCommandPalette, Tag, ThemeMenu, OX_APP_SHELL_IMPORTS, OX_APP_BAR_IMPORTS, OX_NAV_RAIL_IMPORTS],
  template: `
    <ox-app-shell content="wide" [(collapsed)]="collapsed" [(navOpen)]="navOpen">
      <ox-nav-rail oxAppShellNav label="Components by purpose">
        <a oxNavRailBrand routerLink="/">
          <sc-logo />
          <span class="ox-nav-rail-hide name"><b>OX</b><small>Optimus UI extensions</small></span>
        </a>
        @for (item of pages; track item.id) {
          <a oxNavItem [routerLink]="['/', item.id]" [icon]="item.icon" [label]="item.name" [active]="current() === item.id"></a>
        }
        <span class="part ox-nav-rail-hide">Components</span>
        @for (item of purposes; track item.id) {
          <a oxNavItem [routerLink]="['/', item.id]" [icon]="item.icon" [label]="item.name" [active]="current() === item.id"></a>
        }
        <button type="button" class="part fold" aria-label="Optimus UI" title="Optimus UI's own components" [attr.aria-expanded]="optimusOpen()" (click)="optimusOpen.set(!optimusOpen())">
          <span class="ox-nav-rail-hide">Optimus UI</span><i class="pi pi-chevron-down" aria-hidden="true"></i>
        </button>
        @if (optimusOpen()) {
          @for (item of optimus; track item.id) {
            <a oxNavItem [routerLink]="['/', item.id]" [icon]="item.icon" [label]="item.name" [active]="current() === item.id"></a>
          }
        }
      </ox-nav-rail>

      <ox-app-bar oxAppShellBar>
        <div oxAppBarTitle>
          @if (parent(); as parent) {
            <a class="up" [routerLink]="['/', parent.id]">{{ parent.name }}</a>
            <span class="slash" aria-hidden="true">/</span>
          }
          <h1>{{ title() }}</h1>
          @if (level(); as level) { <p-tag class="level" severity="secondary"><sc-level-icon [level]="level.id" /> {{ one(level) }}</p-tag> }
        </div>
        <sc-theme-menu oxAppBarEnd />
        <button type="button" oxAppBarEnd oxAppBarButton icon="pi pi-search" aria-label="Find a component (Ctrl K)" (click)="search.set(true)"></button>
        <button type="button" oxAppBarEnd oxAppBarButton [icon]="dark() ? 'pi pi-sun' : 'pi pi-moon'" aria-label="Switch between light and dark" (click)="dark.set(!dark())"></button>
      </ox-app-bar>

      <router-outlet />
    </ox-app-shell>
    <ox-command-palette [(visible)]="search" [groups]="groups()" placeholder="Search components" (onPick)="picked($event)" />
  `,
  styles: `
    .name { line-height: 1.2; }
    b { font: 700 1.125rem/1.2 'Unbounded Variable', system-ui, sans-serif; }
    .part { padding: 0.75rem 0.75rem 0.25rem; color: var(--p-text-muted-color); font-size: 0.75rem; font-weight: 600; }
    .fold { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; padding-block: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; font-family: inherit; text-align: start; cursor: pointer; }
    .fold:hover { background: var(--p-content-hover-background); color: var(--p-content-hover-color); }
    .fold:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .fold i { margin-inline: auto 0; font-size: 0.75rem; transition: transform 0.2s; }
    .fold[aria-expanded='false'] i { transform: rotate(-90deg); }
    @media (prefers-reduced-motion: reduce) { .fold i { transition: none; } }
    small { display: block; color: var(--p-text-muted-color); font-size: 0.75rem; font-weight: 400; white-space: nowrap; }
    .up { color: var(--p-text-muted-color); text-decoration: none; white-space: nowrap; }
    .up:hover { color: var(--p-primary-color); }
    .up:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .slash { color: var(--p-text-muted-color); }
    @media (max-width: 40rem) { .up, .slash, .level { display: none; } }
  `,
  host: { '(document:keydown)': 'key($event)' },
})
export class Shell {
  private readonly router = inject(Router);
  private readonly docs = inject(Docs);
  protected readonly dark = inject(Theme).dark;
  protected readonly search = signal(false);
  protected readonly collapsed = signal(false);
  protected readonly navOpen = signal(false);
  protected readonly pages = PAGES;
  protected readonly purposes = PURPOSES.map(link);
  protected readonly optimus = OPTIMUS.map(link);

  private readonly path = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), map((event) => event.urlAfterRedirects)),
    { initialValue: this.router.url },
  );
  private readonly segments = computed(() => this.path().split(/[?#]/)[0].split('/').slice(1));
  protected readonly current = computed(() => {
    const [first, name = ''] = this.segments();
    return first === 'component' ? purposeOf(name)?.id : first;
  });
  /** Optimus UI's own groups: folded, until you are in one of them. */
  protected readonly optimusOpen = linkedSignal<boolean, boolean>({
    source: () => OPTIMUS.some((group) => group.id === this.current()),
    computation: (inside, previous) => inside || (previous?.value ?? false),
  });
  /** The page an open component or recipe belongs to. */
  protected readonly parent = computed(() => (this.segments().length > 1 ? [...GROUPS, ...PAGES].find((item) => item.id === this.current()) : undefined));
  protected readonly title = computed(() => {
    const [first, name] = this.segments();
    if (first === 'recipes' && name) return RECIPES.find((recipe) => recipe.id === name)?.title ?? 'Not found';
    if (first === 'component') {
      const doc = [...BASIC_DOCS, ...this.docs.components()].find((component) => component.name === name);
      return doc ? titleOf(doc) : this.docs.loading() ? '' : 'Not found';
    }
    return [...GROUPS, ...PAGES].find((item) => item.id === first)?.name ?? 'Not found';
  });
  protected readonly level = computed(() => (this.segments()[0] === 'component' ? levelOf(this.segments()[1] ?? '') : undefined));
  protected readonly one = nameOfOne;

  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    const docs = new Map([...this.docs.components(), ...BASIC_DOCS].map((component) => [component.name, component]));
    const recipes = { id: 'recipes', label: 'Recipes', items: RECIPES.map(({ id, title, description }) => ({ id: `recipe-${id}`, label: title, detail: description, href: `/recipes/${id}` })) };
    const parts = GROUPS.map((purpose) => ({
      id: purpose.id,
      label: OPTIMUS.includes(purpose) ? `Optimus UI: ${purpose.name}` : purpose.name,
      items: componentsOf(purpose).flatMap((name) => {
        const doc = docs.get(name);
        return doc ? [{ id: name, label: titleOf(doc), detail: doc.description?.replace(/[`*]/g, ''), href: `/component/${name}` }] : [];
      }),
    }));
    return [...parts, recipes];
  });

  protected picked(pick: PalettePick): void {
    pick.originalEvent.preventDefault();
    this.search.set(false);
    if (pick.item.href) void this.router.navigateByUrl(pick.item.href);
  }

  protected key(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.search.set(true);
    }
  }
}
