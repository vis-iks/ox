import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, numberAttribute } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { statusParts } from './live-status-model';
import { LiveStatusStyle } from './live-status-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LiveStatusPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  text?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  part?: Record<string, unknown>;
  value?: Record<string, unknown>;
  person?: Record<string, unknown>;
}

const LIVE_STATUS_INSTANCE = new InjectionToken<OxLiveStatus>('LIVE_STATUS_INSTANCE');

/**
 * What is happening now, for someone who waits: a delivery, a ride, a repair. One line that says it
 * ("Arrives in 4 minutes"), one with more, and a bar in as many parts as there are stages. Who is
 * coming goes in the content, with buttons to reach them. A change is read out.
 *
 * ```html
 * <ox-live-status heading="Arrives in 4 minutes" detail="Around 14:32" [progress]="0.6" parts="4">
 *   <p-avatar label="B" shape="circle" /> Bo <p-button icon="pi pi-phone" ariaLabel="Call Bo" />
 * </ox-live-status>
 * ```
 */
@Component({
  selector: 'ox-live-status',
  imports: [Bind],
  template: `
    <div [class]="cx('text')" [pBind]="ptm('text')" role="status">
      <div [class]="cx('heading')" [pBind]="ptm('heading')">{{ heading() }}</div>
      @if (detail()) {
        <div [class]="cx('detail')" [pBind]="ptm('detail')">{{ detail() }}</div>
      }
    </div>
    @if (shown(); as list) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')" role="progressbar" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="percent()" [attr.aria-label]="heading()">
        @for (value of list; track $index) {
          <span [class]="cx('part')" [pBind]="ptm('part')"><span [class]="cx('value')" [pBind]="ptm('value')" [style.width.%]="value * 100"></span></span>
        }
      </div>
    }
    <div [class]="cx('person')" [pBind]="ptm('person')"><ng-content /></div>
  `,
  providers: [LiveStatusStyle, { provide: LIVE_STATUS_INSTANCE, useExisting: OxLiveStatus }, { provide: PARENT_INSTANCE, useExisting: OxLiveStatus }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxLiveStatus extends BaseComponent<LiveStatusPassThrough> {
  componentName = 'OxLiveStatus';
  $pcOxLiveStatus: OxLiveStatus | undefined = inject(LIVE_STATUS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LiveStatusStyle);

  /** What is happening, in one line. Change it when it changes for the reader, not every second: it is read out. */
  readonly heading = input.required<string>();
  /** A line more: a time, an address. */
  readonly detail = input<string | null>(null);
  /** How far it is, 0 to 1; `null` shows no bar. */
  readonly progress = input<number | null>(null);
  /** In how many parts the bar is drawn, one per stage. */
  readonly parts = input(1, { transform: numberAttribute });

  protected readonly shown = computed(() => {
    const progress = this.progress();
    return progress === null ? null : statusParts(progress, this.parts());
  });
  protected readonly percent = computed(() => Math.round(Math.min(1, Math.max(0, this.progress() ?? 0)) * 100));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
