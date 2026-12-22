import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model, output } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type OxSettingsGroup, type OxSettingsItem, currentSettingsSection, isPlainClick } from './settings-layout-model';
import { SettingsLayoutStyle } from './settings-layout-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SettingsLayoutPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  box?: Record<string, unknown>;
  nav?: Record<string, unknown>;
  group?: Record<string, unknown>;
  groupLabel?: Record<string, unknown>;
  item?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  header?: Record<string, unknown>;
  body?: Record<string, unknown>;
  rowRoot?: Record<string, unknown>;
  rowBox?: Record<string, unknown>;
  rowText?: Record<string, unknown>;
  rowTitle?: Record<string, unknown>;
  rowDescription?: Record<string, unknown>;
  rowControl?: Record<string, unknown>;
}

/** What a navigation item template gets: the section and whether it is the shown one. */
export interface SettingsItemContext {
  readonly $implicit: OxSettingsItem;
  readonly active: boolean;
}

/** A section was chosen in the navigation. */
export interface OxSettingsSelectEvent {
  readonly item: OxSettingsItem;
  /** The section's address, `null` for a button. */
  readonly href: string | null;
  /** Call `preventDefault()` to follow the link yourself (a router). */
  readonly originalEvent: Event;
}

/** Draws what is inside a navigation item (icon and label), in place of the default. The link or button around it stays. */
@Directive({ selector: 'ng-template[oxSettingsItem]' })
export class OxSettingsItemTemplate {
  readonly template = inject<TemplateRef<SettingsItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSettingsItemTemplate, context: unknown): context is SettingsItemContext {
    void context;
    return true;
  }
}

const SETTINGS_LAYOUT_INSTANCE = new InjectionToken<OxSettingsLayout>('SETTINGS_LAYOUT_INSTANCE');
const SETTING_ROW_INSTANCE = new InjectionToken<OxSettingRow>('SETTING_ROW_INSTANCE');

/**
 * A settings page: a navigation of grouped sections and, beside it, the chosen section with a header
 * that stays put while its body scrolls. It stacks (the navigation above the body) when its own width
 * is under 48rem, whatever the window. Put the section's header in `[oxSettingsHeader]` and its rows
 * (`ox-setting-row`) in the content. Sections are links when they have an `href` (so a section can be
 * linked, opened in a new tab and the back button works; `onSelect` lets an app route them) and
 * buttons when not; `[(active)]` works either way. Give it a parent that is a flex column with a height.
 *
 * ```html
 * <ox-settings-layout [groups]="groups" [(active)]="section" label="Settings">
 *   <h2 oxSettingsHeader>General</h2>
 *   <ox-setting-row heading="Name" description="Shown to the team"><input pInputText /></ox-setting-row>
 * </ox-settings-layout>
 * ```
 */
@Component({
  selector: 'ox-settings-layout',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <div [class]="cx('box')" [pBind]="ptm('box')">
      <nav [class]="cx('nav')" [pBind]="ptm('nav')" [attr.aria-label]="label()">
        @for (group of groups(); track $index) {
          <div [class]="cx('group')" [pBind]="ptm('group')" [attr.role]="group.label ? 'group' : null" [attr.aria-label]="group.label ?? null">
            @if (group.label) {
              <p [class]="cx('groupLabel')" [pBind]="ptm('groupLabel')" aria-hidden="true">{{ group.label }}</p>
            }
            @for (item of group.items; track item.id) {
              <ng-template #content>
                @if (ownItem(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item, active: item.id === current() }" />
                } @else {
                  @if (item.icon) {
                    <i [class]="item.icon" aria-hidden="true"></i>
                  }
                  {{ item.label }}
                }
              </ng-template>
              @if (item.href; as href) {
                <a [class]="cx('item', { active: item.id === current() })" [pBind]="ptm('item')" [attr.href]="href" [attr.data-section]="item.id" [attr.aria-current]="item.id === current() ? 'page' : null" (click)="choose($event, item, href)">
                  <ng-container [ngTemplateOutlet]="content" />
                </a>
              } @else {
                <button type="button" [class]="cx('item', { active: item.id === current() })" [pBind]="ptm('item')" [attr.data-section]="item.id" [attr.aria-current]="item.id === current() ? 'true' : null" (click)="choose($event, item, null)">
                  <ng-container [ngTemplateOutlet]="content" />
                </button>
              }
            }
          </div>
        }
      </nav>
      <section [class]="cx('panel')" [pBind]="ptm('panel')" [attr.aria-label]="currentItem()?.label ?? null">
        <header [class]="cx('header')" [pBind]="ptm('header')"><ng-content select="[oxSettingsHeader]" /></header>
        <div [class]="cx('body')" [pBind]="ptm('body')"><ng-content /></div>
      </section>
    </div>
  `,
  providers: [SettingsLayoutStyle, { provide: SETTINGS_LAYOUT_INSTANCE, useExisting: OxSettingsLayout }, { provide: PARENT_INSTANCE, useExisting: OxSettingsLayout }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSettingsLayout extends BaseComponent<SettingsLayoutPassThrough> {
  componentName = 'OxSettingsLayout';
  $pcOxSettingsLayout: OxSettingsLayout | undefined = inject(SETTINGS_LAYOUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SettingsLayoutStyle);

  /** The navigation: groups of sections. */
  readonly groups = input<readonly OxSettingsGroup[]>([]);
  /** The id of the section shown, two-way; the first section when it is not one of them. */
  readonly active = model<string | null>(null);
  /** The navigation's accessible name (already translated). */
  readonly label = input('');
  /** `oxSettingsItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<SettingsItemContext> | null>(null);

  /** A section was chosen (not for a click that opens a new tab). `active` has changed by then; call `originalEvent.preventDefault()` on a link to route it yourself. */
  readonly onSelect = output<OxSettingsSelectEvent>();

  private readonly itemSlot = contentChild(OxSettingsItemTemplate);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemSlot()?.template ?? null);
  /** The section shown. */
  protected readonly current = computed(() => currentSettingsSection(this.groups(), this.active()));
  protected readonly currentItem = computed(() => this.groups().flatMap((group) => group.items).find((item) => item.id === this.current()) ?? null);

  protected choose(event: Event, item: OxSettingsItem, href: string | null): void {
    if (href && !isPlainClick(event)) return;
    this.active.set(item.id);
    this.onSelect.emit({ item, href, originalEvent: event });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

/**
 * One setting: its title with a description on the left, the control (put it inside) on the right.
 * The control drops below the text when the row's own width is under 30rem.
 *
 * ```html
 * <ox-setting-row heading="Dark mode" description="Follows your system by default"><p-toggleswitch [(ngModel)]="dark" /></ox-setting-row>
 * ```
 */
@Component({
  selector: 'ox-setting-row',
  imports: [Bind],
  template: `
    <div [class]="cx('rowBox')" [pBind]="ptm('rowBox')">
      <div [class]="cx('rowText')" [pBind]="ptm('rowText')">
        <p [class]="cx('rowTitle')" [pBind]="ptm('rowTitle')">{{ heading() }}</p>
        @if (description()) {
          <p [class]="cx('rowDescription')" [pBind]="ptm('rowDescription')">{{ description() }}</p>
        }
      </div>
      <div [class]="cx('rowControl')" [pBind]="ptm('rowControl')"><ng-content /></div>
    </div>
  `,
  providers: [SettingsLayoutStyle, { provide: SETTING_ROW_INSTANCE, useExisting: OxSettingRow }, { provide: PARENT_INSTANCE, useExisting: OxSettingRow }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('rowRoot')" },
  hostDirectives: [Bind],
})
export class OxSettingRow extends BaseComponent<SettingsLayoutPassThrough> {
  componentName = 'OxSettingRow';
  $pcOxSettingRow: OxSettingRow | undefined = inject(SETTING_ROW_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SettingsLayoutStyle);

  /** The setting's title (already translated). */
  readonly heading = input('');
  /** A line under the title (already translated). */
  readonly description = input<string | null>(null);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'rowRoot']));
  }
}

/** Everything of the settings layout, for a standalone component's `imports`. */
export const OX_SETTINGS_LAYOUT_IMPORTS = [OxSettingsLayout, OxSettingRow, OxSettingsItemTemplate] as const;
