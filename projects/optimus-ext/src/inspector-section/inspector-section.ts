import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { InspectorSectionStyle } from './inspector-section-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface InspectorSectionPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  label?: Record<string, unknown>;
  count?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

/** What the heading template draws from. */
export interface InspectorSectionView {
  /** The heading, already translated. */
  readonly heading: string;
  /** A count after the heading, `null` when there is none. */
  readonly count: number | string | null;
  /** Whether the body shows. */
  readonly open: boolean;
}
export interface InspectorSectionContext {
  readonly $implicit: InspectorSectionView;
}

/** Draws what is inside the heading button, in place of the chevron, the words and the count. The button keeps `aria-expanded` and the key handling. */
@Directive({ selector: 'ng-template[oxInspectorSectionHeading]' })
export class OxInspectorSectionHeading {
  readonly template = inject<TemplateRef<InspectorSectionContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorSectionHeading, context: unknown): context is InspectorSectionContext {
    void context;
    return true;
  }
}

const INSPECTOR_SECTION_INSTANCE = new InjectionToken<OxInspectorSection>('INSPECTOR_SECTION_INSTANCE');
let nextId = 0;

/**
 * One titled part of an `ox-inspector`, its heading a button that folds it (`aria-expanded`,
 * `aria-controls`).
 *
 * ```html
 * <ox-inspector-section heading="Details" [count]="3">…</ox-inspector-section>
 * ```
 */
@Component({
  selector: 'ox-inspector-section',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <h3 [class]="cx('heading')" [pBind]="ptm('heading')">
      <button type="button" [class]="cx('toggle')" [pBind]="ptm('toggle')" [attr.aria-expanded]="!collapsed()" [attr.aria-controls]="bodyId" (click)="collapsed.set(!collapsed())">
        @if (ownHeading(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" />
        } @else {
          <i [class]="cx('icon') + (collapsed() ? ' pi pi-chevron-right' : ' pi pi-chevron-down')" [pBind]="ptm('icon')" aria-hidden="true"></i>
          <span [class]="cx('label')" [pBind]="ptm('label')">{{ heading() }}</span>
          @if (count() !== null) {
            <span [class]="cx('count')" [pBind]="ptm('count')">{{ count() }}</span>
          }
        }
      </button>
    </h3>
    <div [class]="cx('body')" [pBind]="ptm('body')" [id]="bodyId" [hidden]="collapsed()"><ng-content /></div>
  `,
  providers: [InspectorSectionStyle, { provide: INSPECTOR_SECTION_INSTANCE, useExisting: OxInspectorSection }, { provide: PARENT_INSTANCE, useExisting: OxInspectorSection }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxInspectorSection extends BaseComponent<InspectorSectionPassThrough> {
  componentName = 'OxInspectorSection';
  $pcOxInspectorSection: OxInspectorSection | undefined = inject(INSPECTOR_SECTION_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(InspectorSectionStyle);

  /** The heading, already translated. */
  readonly heading = input('');
  /** Folded: the body is hidden. Starts as given and follows the heading button; two-way. */
  readonly collapsed = model(false);
  /** A count after the heading (linked items, comments). */
  readonly count = input<number | string | null>(null);
  /** `oxInspectorSectionHeading` as an input, for a wrapper that passes its own content on. */
  readonly headingTemplate = input<TemplateRef<InspectorSectionContext> | null>(null);

  private readonly headingSlot = contentChild(OxInspectorSectionHeading);
  protected readonly ownHeading = computed(() => this.headingTemplate() ?? this.headingSlot()?.template ?? null);
  protected readonly view = computed<InspectorSectionView>(() => ({ heading: this.heading(), count: this.count(), open: !this.collapsed() }));
  protected readonly bodyId = `ox-inspector-section-${nextId++}`;

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
