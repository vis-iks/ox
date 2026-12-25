import { ChangeDetectionStrategy, Component, InjectionToken, LOCALE_ID, ViewEncapsulation, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { UploadIcon } from '@openng/optimus-ui/icons/upload';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { type FileRefusal, type RefusedFile, sizeLimitText } from './file-drop-model';
import { FileDropStyle } from './file-drop-style';
import { OxFileTarget } from './file-target';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FileDropPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  box?: Record<string, unknown>;
  input?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  label?: Record<string, unknown>;
  or?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  refused?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `{name}`, `{count}` and `{size}` are filled in. The ones with `Many` are for more than one file. */
export const FILE_DROP_TRANSLATION_KEYS = {
  choose: 'oxFileDropChoose',
  chooseMany: 'oxFileDropChooseMany',
  or: 'oxFileDropOr',
  orMany: 'oxFileDropOrMany',
  limit: 'oxFileDropLimit',
  type: 'oxFileDropType',
  typeMany: 'oxFileDropTypeMany',
  size: 'oxFileDropSize',
  sizeMany: 'oxFileDropSizeMany',
  folder: 'oxFileDropFolder',
  folderMany: 'oxFileDropFolderMany',
  count: 'oxFileDropCount',
  countMany: 'oxFileDropCountMany',
} as const;
type TextKey = keyof typeof FILE_DROP_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  choose: 'Choose a file',
  chooseMany: 'Choose files',
  or: 'or drop it here',
  orMany: 'or drop them here',
  limit: 'Up to {size}',
  type: '{name} is the wrong kind of file',
  typeMany: '{count} files are the wrong kind',
  size: '{name} is larger than {size}',
  sizeMany: '{count} files are larger than {size}',
  folder: '{name} is a folder; choose the files in it',
  folderMany: '{count} of them are folders; choose the files in them',
  count: 'Only one file fits here, so {name} is left out',
  countMany: 'Only one file fits here, so {count} are left out',
};
const REASONS: readonly FileRefusal[] = ['type', 'size', 'folder', 'count'];

const FILE_DROP_INSTANCE = new InjectionToken<OxFileDrop>('FILE_DROP_INSTANCE');

/**
 * A box to choose a file, or to drop one in. It checks the kind and the size, also of what is dropped, and says
 * which files it left out and why. What happens with the files, and the list of them, is yours: it uploads
 * nothing. Use Optimus's `p-fileupload` for a list that uploads by itself, and `oxFileTarget` for a card or a
 * page that takes files without a box.
 *
 * ```html
 * <ox-file-drop accept="image/*" multiple [maxSize]="5_000_000" (onFiles)="add($event)" />
 * ```
 */
@Component({
  selector: 'ox-file-drop',
  imports: [Bind, OxFileTarget, UploadIcon],
  template: `
    <label oxFileTarget #target="oxFileTarget" [class]="cx('box')" [pBind]="ptm('box')" [accept]="accept()" [multiple]="multiple()" [maxSize]="maxSize()" [disabled]="disabled()" [pasteAnywhere]="pasteAnywhere()" (onFiles)="refused.set([]); onFiles.emit($event)" (onRefused)="refused.set($event); onRefused.emit($event)">
      <input #field type="file" [class]="cx('input')" [pBind]="ptm('input')" [attr.id]="inputId() || null" [attr.accept]="accept() || null" [multiple]="multiple()" [disabled]="disabled()" (change)="target.take(filesOf(field)); field.value = ''" />
      <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true">@if (icon(); as own) { <i [class]="own"></i> } @else { <svg data-p-icon="upload" /> }</span>
      <span [class]="cx('text')" [pBind]="ptm('text')">
        <span><span [class]="cx('label')" [pBind]="ptm('label')">{{ label() || (multiple() ? texts().chooseMany : texts().choose) }}</span><span [class]="cx('or')" [pBind]="ptm('or')">{{ ' ' + (multiple() ? texts().orMany : texts().or) }}</span></span>
        @if (hint() ?? limit(); as own) { <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ own }}</span> }
      </span>
    </label>
    @if (problems().length) {
      <div role="alert">@for (problem of problems(); track problem) { <p [class]="cx('refused')" [pBind]="ptm('refused')">{{ problem }}</p> }</div>
    }
  `,
  providers: [FileDropStyle, { provide: FILE_DROP_INSTANCE, useExisting: OxFileDrop }, { provide: PARENT_INSTANCE, useExisting: OxFileDrop }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxFileDrop extends BaseComponent<FileDropPassThrough> {
  componentName = 'OxFileDrop';
  $pcOxFileDrop: OxFileDrop | undefined = inject(FILE_DROP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FileDropStyle);

  /** Which kinds fit, as in `<input accept>`: `image/*`, `application/pdf`, `.csv`, with commas. Empty takes everything. */
  readonly accept = input('');
  /** Takes more than one at a time. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The most bytes of one file. The box names the limit when it has no `hint`. */
  readonly maxSize = input<number | null>(null);
  /** Takes nothing for now. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Also takes what is pasted anywhere on the page, such as a screenshot. */
  readonly pasteAnywhere = input(false, { transform: booleanAttribute });
  /** What to choose: `Choose a photo`. "or drop it here" comes after it. */
  readonly label = input('');
  /** What fits, in words: `PDF or a photo, up to 5 MB`. */
  readonly hint = input<string | undefined>(undefined);
  /** A class of the icon font in place of the arrow. */
  readonly icon = input('');
  /** `small` is one line, for between the fields of a form. */
  readonly size = input<'small' | undefined>(undefined);
  /** The `id` of the field, for a `<label for>` above it. */
  readonly inputId = input('');

  /** The files that fit; there is at least one. */
  readonly onFiles = output<readonly File[]>();
  /** The files that do not fit, each with the reason. The box says it already. */
  readonly onRefused = output<readonly RefusedFile[]>();

  private readonly locale = inject(LOCALE_ID);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly refused = signal<readonly RefusedFile[]>([]);
  private readonly sized = computed(() => (this.maxSize() ? sizeLimitText(this.maxSize()!, this.locale) : ''));
  protected readonly limit = computed(() => this.sized() && fillText(this.texts().limit, { size: this.sized() }));
  /** One line per reason, so that a whole folder of wrong files is still one line. */
  protected readonly problems = computed(() =>
    REASONS.flatMap((reason) => {
      const own = this.refused().filter((one) => one.reason === reason);
      return own.length ? [fillText(this.texts()[own.length > 1 ? (`${reason}Many` as const) : reason], { name: own[0].file.name, count: own.length, size: this.sized() })] : [];
    }),
  );

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected filesOf(field: HTMLInputElement): readonly File[] {
    return [...(field.files ?? [])];
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, FILE_DROP_TRANSLATION_KEYS, DEFAULT_TEXTS);
  }
}
