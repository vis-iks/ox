import { DestroyRef, Directive, ElementRef, InjectionToken, booleanAttribute, inject, input, output, signal } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { type RefusedFile, droppedFiles, sortFiles } from './file-drop-model';
import { FileDropStyle } from './file-drop-style';

const FILE_TARGET_INSTANCE = new InjectionToken<OxFileTarget>('FILE_TARGET_INSTANCE');
/** Drags that a target inside another one has taken: the innermost wins. */
const claimed = new WeakSet<Event>();

/**
 * Lets something that is there already take files: a card, a form, a whole page. Files are dropped on it, pasted
 * while the focus is in it, or chosen with `choose()` from a button of your own, all under the same rules. A line
 * shows where the file lands while it is held over it.
 *
 * ```html
 * <section oxFileTarget #files="oxFileTarget" accept="image/*" multiple (onFiles)="add($event)">
 *   <p-button label="Add photos" (onClick)="files.choose()" />
 * </section>
 * ```
 *
 * One target may be in another; the inner one takes what is dropped on it. What you drag inside the page itself
 * is left alone.
 */
@Directive({
  selector: '[oxFileTarget]',
  exportAs: 'oxFileTarget',
  providers: [FileDropStyle, { provide: FILE_TARGET_INSTANCE, useExisting: OxFileTarget }, { provide: PARENT_INSTANCE, useExisting: OxFileTarget }],
  host: { '[class]': "cx('target')", '[attr.data-ox-drop-label]': 'dropLabel() || null' },
})
export class OxFileTarget extends BaseComponent {
  componentName = 'OxFileTarget';
  _componentStyle = inject(FileDropStyle);

  /** Which kinds fit, as in `<input accept>`: `image/*`, `application/pdf`, `.csv`, with commas. Empty takes everything. */
  readonly accept = input('');
  /** Takes more than one at a time. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** The most bytes of one file. */
  readonly maxSize = input<number | null>(null);
  /** Takes nothing for now. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Also takes what is pasted while the focus is somewhere else on the page. */
  readonly pasteAnywhere = input(false, { transform: booleanAttribute });
  /** What it says while a file is held over it. */
  readonly dropLabel = input('');

  /** The files that fit; there is at least one. */
  readonly onFiles = output<readonly File[]>();
  /** The files that do not fit, each with the reason. */
  readonly onRefused = output<readonly RefusedFile[]>();

  /** Whether a file is held over it. */
  readonly over = signal(false);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Something of the page itself is on its way, such as a picture: a browser calls that a file too. */
  private readonly dragged = signal(false);
  private readonly chooser = signal<HTMLInputElement | null>(null);

  constructor() {
    super();
    // Set by hand: a drag says many times a second where it is, and only a change needs a new look at the page.
    const stop = new AbortController();
    const [on, page] = [{ signal: stop.signal }, this.document];
    this.element.addEventListener('dragenter', (event) => this.hold(event), on);
    this.element.addEventListener('dragover', (event) => this.hold(event), on);
    this.element.addEventListener('dragleave', (event) => { if (!this.element.contains(event.relatedTarget as Node | null)) this.over.set(false); }, on);
    this.element.addEventListener('drop', (event) => this.drop(event), on);
    this.element.addEventListener('paste', (event) => this.paste(event), on);
    page.addEventListener('paste', (event) => { if (this.pasteAnywhere()) this.paste(event); }, on);
    page.addEventListener('dragstart', () => this.dragged.set(true), on);
    page.addEventListener('dragend', () => this.dragged.set(false), on);
    inject(DestroyRef).onDestroy(() => {
      stop.abort();
      this.chooser()?.remove();
    });
  }

  /** Opens the file dialog of the browser. Call it from a click. */
  choose(): void {
    if (this.disabled()) return;
    this.chooser()?.remove();
    const field = this.document.createElement('input');
    this.chooser.set(field);
    Object.assign(field, { type: 'file', accept: this.accept(), multiple: this.multiple(), hidden: true });
    field.addEventListener('change', () => {
      field.remove();
      this.take([...(field.files ?? [])]);
    });
    field.addEventListener('cancel', () => field.remove());
    // Safari only says that something was chosen when the field is in the page.
    this.document.body.append(field);
    field.click();
  }

  /** Hands over files that came in another way, under the same rules. */
  take(all: readonly File[], folders?: ReadonlySet<File>): void {
    if (this.disabled()) return;
    const { files, refused } = sortFiles(all, { accept: this.accept(), maxSize: this.maxSize(), multiple: this.multiple() }, folders);
    if (files.length) this.onFiles.emit(files);
    if (refused.length) this.onRefused.emit(refused);
  }

  private hold(event: DragEvent): void {
    if (this.dragged() || !event.dataTransfer?.types.includes('Files')) return;
    if (claimed.has(event)) return this.over.set(false);
    // Also when it takes nothing: a file that lands beside a target makes the browser leave the page to show it.
    event.preventDefault();
    event.dataTransfer.dropEffect = this.disabled() ? 'none' : 'copy';
    if (this.disabled()) return this.over.set(false);
    claimed.add(event);
    this.over.set(true);
  }

  private drop(event: DragEvent): void {
    this.over.set(false);
    // A field inside it, such as a text editor, may have taken the file itself.
    if (this.dragged() || event.defaultPrevented || this.disabled()) return;
    const { files, folders } = droppedFiles(event.dataTransfer);
    if (!files.length) return;
    event.preventDefault();
    this.take(files, folders);
  }

  private paste(event: ClipboardEvent): void {
    const files = [...(event.clipboardData?.files ?? [])];
    const types = event.clipboardData?.types ?? [];
    // Cells of a spreadsheet bring a picture of themselves: their words win.
    if (!files.length || event.defaultPrevented || this.disabled() || (types.includes('text/plain') && types.includes('text/html'))) return;
    event.preventDefault();
    this.take(files);
  }
}
