import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { CrowdingStyle } from './crowding-style';

/** How full it is expected to be: 1 quiet, 2 busy, 3 very busy. */
export type CrowdingLevel = 1 | 2 | 3;

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CrowdingPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  figures?: Record<string, unknown>;
  figure?: Record<string, unknown>;
  label?: Record<string, unknown>;
}

/** The word of each level, as keys of Optimus's `translation`. */
export const CROWDING_TRANSLATION_KEYS = { quiet: 'oxCrowdingQuiet', busy: 'oxCrowdingBusy', full: 'oxCrowdingFull' } as const;
const DEFAULT_TEXTS = { quiet: 'Quiet', busy: 'Busy', full: 'Very busy' };

const CROWDING_INSTANCE = new InjectionToken<OxCrowding>('CROWDING_INSTANCE');

/**
 * How full a train, a bus or a room is expected to be: three figures, as many filled in as it is busy, and
 * the word for it.
 *
 * ```html
 * <ox-crowding [level]="2" />
 * ```
 */
@Component({
  selector: 'ox-crowding',
  imports: [Bind],
  template: `
    <span [class]="cx('figures')" [pBind]="ptm('figures')" aria-hidden="true">
      @for (figure of [1, 2, 3]; track figure) {
        <svg viewBox="0 0 24 24" fill="currentColor" [class]="cx('figure', { on: figure <= level() })" [pBind]="ptm('figure')">
          <path d="M12 2.5a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 0 1 0-9.5ZM12 13.5c4.7 0 8 2.7 8 6.3v.7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-.7c0-3.6 3.3-6.3 8-6.3Z" />
        </svg>
      }
    </span>
    <span [class]="hideLabel() ? 'p-hidden-accessible' : cx('label')" [pBind]="ptm('label')">{{ word() }}</span>
  `,
  providers: [CrowdingStyle, { provide: CROWDING_INSTANCE, useExisting: OxCrowding }, { provide: PARENT_INSTANCE, useExisting: OxCrowding }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxCrowding extends BaseComponent<CrowdingPassThrough> {
  componentName = 'OxCrowding';
  $pcOxCrowding: OxCrowding | undefined = inject(CROWDING_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CrowdingStyle);

  /** 1 quiet, 2 busy, 3 very busy. */
  readonly level = input.required<CrowdingLevel>();
  /** The figures alone; the word is still read aloud. */
  readonly hideLabel = input(false, { transform: booleanAttribute });

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly word = computed(() => this.texts()[({ 1: 'quiet', 2: 'busy', 3: 'full' } as const)[this.level()]]);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readTexts(): Readonly<Record<keyof typeof CROWDING_TRANSLATION_KEYS, string>> {
    return readMapTexts(this.config.translation, CROWDING_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}
