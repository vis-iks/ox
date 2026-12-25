import { Component, DestroyRef, ElementRef, Injector, ViewEncapsulation, computed, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Textarea } from '@openng/optimus-ui/textarea';
import type { Editor } from '@tiptap/core';
import { OxIconPicker, OxIconPickerIcon } from 'optimus-ext/icon-picker';
import { OxRichText, OxRichTextToolbar, type RichTextOption, type RichTextTool, type RichTextTrigger, richTextToPlain } from 'optimus-ext/rich-text';
import { BlockHandle } from './block-handle';
import { BLOCKS, blockRun } from './block-menu';
import { BlockTools } from './block-tools';
import { blocks, insert } from './blocks';
import { CoverPicker } from './cover-picker';
import { coverOf } from './covers';
import { Desk } from './desk';
import { EMOJIS } from './emojis';
import { LiveBlock, mounter } from './live-block';
import type { Doc, Written } from './model';
import { Pages } from './pages';
import { dataUrl } from './pictures';
import { PublishDialog } from './publish-dialog';
import { TEXT } from './text-style';
import { count, dayFromNow, dayWord, longDay, since } from './words';
import { WRITE } from './write-style';
import { Writing } from './writing';

const TOOLS: readonly RichTextTool[] = ['style', '|', 'bold', 'italic', 'strike', 'code', 'link', '|', 'bulletList', 'orderedList', 'taskList', '|', 'blockquote', 'codeBlock', '|', 'undo', 'redo'];

/** Writing on a page. `/` puts in a block, `@` names a person, a page or a day. What you type is kept as a draft, and others see it when you publish. */
@Component({
  selector: 'ox-wiki-write',
  imports: [BlockHandle, BlockTools, Button, CoverPicker, FormsModule, Menu, OxIconPicker, OxIconPickerIcon, OxRichText, OxRichTextToolbar, PublishDialog, Textarea],
  template: `
    <header>
      <div class="tools">@if (ready(); as field) { <ox-rich-text-toolbar [for]="field" [tools]="tools" /><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Block" (onClick)="menu.toggle($event)" /> }</div>
      <p-menu #menu popup appendTo="body" [model]="items" [style]="{ maxHeight: '60vh', overflow: 'auto' }" />
      <span class="kept" role="status">{{ kept() }}</span>
      <p-button size="small" severity="secondary" [text]="true" label="Close" (onClick)="close()" />
      <p-button size="small" label="Publish…" (onClick)="ask()" />
    </header>
    <div class="paper-scroll" (mousemove)="handle.follow($event)" (mouseleave)="handle.leave()">
      <div class="paper" [class.full]="doc().full">
        @if (cover(); as src) {
          <div class="cover"><img [src]="src" alt="" /><span><p-button size="small" severity="secondary" label="Another picture" (onClick)="covers.open($event)" /><p-button size="small" severity="secondary" icon="pi pi-times" ariaLabel="Take the picture away" title="Take the picture away" (onClick)="put({ cover: null })" /></span></div>
        } @else { <p-button class="add-cover" size="small" severity="secondary" [text]="true" icon="pi pi-image" label="Add a picture" (onClick)="covers.open($event)" /> }
        <ox-wiki-cover-picker #covers (picked)="put({ cover: $event })" />
        <div class="head">
          <ox-icon-picker compact [sets]="emojis" [ngModel]="now().icon" (ngModelChange)="put({ icon: $event ?? '📄' })" aria-label="Icon"><ng-template oxIconPickerIcon let-name><span class="emoji">{{ name }}</span></ng-template></ox-icon-picker>
          <textarea #title pTextarea rows="1" [autoResize]="true" aria-label="Title" placeholder="Title" [ngModel]="now().title" (ngModelChange)="put({ title: $event.replaceAll(newline, ' ') })" (keydown.enter)="$event.preventDefault(); field().focus()"></textarea>
        </div>
        <div #frame class="frame">
          <ox-rich-text bare ariaLabel="Text of the page" placeholder="Write, or type / for a block and @ for a person, a page or a day" [extensions]="extensions" [triggers]="triggers()" [ngModel]="now().html" (ngModelChange)="put({ html: $event ?? '' })" (onFiles)="files($event)" (onSubmit)="ask()" (onReady)="start($event)" />
          <ox-wiki-block-handle #handle [field]="field()" [within]="frame" />
          @if (ready(); as field) { <ox-wiki-block-tools [field]="field" [within]="frame" /> }
        </div>
        <p class="many">{{ many() }}</p>
      </div>
    </div>
    <ox-wiki-publish [(open)]="asking" [doc]="doc()" />
  `,
  styles: [TEXT, WRITE],
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ox-wiki-text ox-wiki-write' },
})
export class WritePage {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly writing = inject(Writing);
  readonly doc = input.required<Doc>();
  protected readonly tools = TOOLS;
  protected readonly emojis = [EMOJIS];
  protected readonly newline = '\n';
  protected readonly field = viewChild.required(OxRichText);
  protected readonly ready = signal<OxRichText | null>(null);
  protected readonly asking = signal(false);
  private readonly title = viewChild.required<ElementRef<HTMLTextAreaElement>>('title');

  /** What is typed, before it is kept. The draft is read once for each page; from then on what is typed counts. */
  protected readonly now = linkedSignal<string, Written>({
    source: () => this.page(),
    computation: () => {
      const { title, icon, cover, html } = untracked(() => this.doc().draft ?? this.doc());
      return { title, icon, cover, html };
    },
  });
  private readonly pending = signal(false);
  private readonly clock = signal(0);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  protected readonly cover = computed(() => coverOf(this.now().cover));
  protected readonly many = computed(() => {
    const words = richTextToPlain(this.now().html).split(/\s+/).filter(Boolean).length;
    return words ? `${count(words, 'word')}, ${Math.max(1, Math.round(words / 200))} min to read` : '';
  });
  protected readonly kept = computed(() => {
    this.clock();
    const { draft, state, changed } = this.doc();
    return this.pending() ? 'Saving…' : draft ? `Saved ${since(draft.at)}` : state === 'new' ? `Saved ${since(changed)}` : '';
  });
  protected readonly items: MenuItem[] = [...new Set(BLOCKS.map(({ group }) => group))].map((group) => ({ label: group, items: BLOCKS.filter((own) => own.group === group).map(({ label, icon, run }) => ({ label, icon, command: () => run(this.field().editor()!) })) }));

  private readonly mount = mounter(inject(Injector));
  private readonly html = computed(() => this.now().html);
  private readonly page = computed(() => this.doc().id);
  protected readonly extensions = blocks((place, kind, label) => this.mount(LiveBlock, place, { kind, label, page: this.page, html: this.html }));

  /** The pages, people and days that `@` finds. */
  protected readonly triggers = computed<readonly RichTextTrigger[]>(() => [
    { char: '/', options: BLOCKS, limit: 40, run: blockRun },
    {
      char: '@',
      limit: 9,
      options: [
        ...this.desk.people.filter(({ id }) => this.pages.may(this.doc(), 'read', id)).map(({ id, name, role }) => ({ value: id, label: name, description: role, icon: 'pi pi-user', group: 'People' })),
        ...this.days().map((own) => ({ ...own, icon: 'pi pi-calendar', group: 'Days' })),
        ...this.pages.live().filter(({ id }) => id !== this.doc().id).map(({ id, title, space }) => ({ value: `page:${id}`, label: title, description: this.pages.space(space).name, icon: 'pi pi-file', group: 'Pages' })),
      ],
      run: (option, editor) => this.name(option, editor),
    },
  ]);

  constructor() {
    const every = setInterval(() => this.clock.update((own) => own + 1), 30_000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(every);
      this.keep();
    });
  }

  protected start(field: OxRichText): void {
    this.ready.set(field);
    setTimeout(() => (this.now().title ? field.editor()?.commands.focus('start') : this.title().nativeElement.focus()));
  }
  protected put(more: Partial<Written>): void {
    const now = { ...this.now(), ...more };
    if ((Object.keys(more) as (keyof Written)[]).every((key) => this.now()[key] === now[key])) return;
    this.now.set(now);
    this.pending.set(true);
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.keep(), 700));
  }
  private keep(): void {
    clearTimeout(this.timer());
    if (!this.pending()) return;
    this.pending.set(false);
    const doc = this.pages.doc(this.doc().id);
    if (doc) this.writing.save(doc, this.now());
  }
  protected ask(): void {
    this.keep();
    const missing = this.writing.missing(this.now());
    if (missing) return this.desk.say(missing);
    if (this.doc().state === 'live' && !this.doc().draft) return this.desk.say('You did not change anything yet.');
    this.asking.set(true);
  }
  protected close(): void {
    this.keep();
    const doc = this.pages.doc(this.doc().id)!;
    if (doc.state === 'new' && !doc.title && !richTextToPlain(doc.html).trim()) return this.writing.discard(doc);
    if (doc.state === 'new') {
      this.desk.space(doc.space);
      this.desk.say('Your page is kept as a draft. Only you see it.');
    } else this.desk.page(doc.id);
  }

  private days(): readonly { readonly value: string; readonly label: string; readonly description: string }[] {
    return [0, 1, 2, 3, 4, 5, 6, 7].map(dayFromNow).map((day, at) => ({ value: `day:${day}`, label: at === 7 ? 'In a week' : dayWord(day), description: longDay(day) }));
  }
  private name({ value, label }: RichTextOption, editor: Editor): boolean {
    const [kind, id] = [value.slice(0, value.indexOf(':')), value.slice(value.indexOf(':') + 1)];
    if (kind !== 'page' && kind !== 'day') return false;
    insert(editor, [kind === 'page' ? { type: 'pageLink', attrs: { page: id, title: label } } : { type: 'day', attrs: { day: id } }, { type: 'text', text: ' ' }]);
    return true;
  }
  /** Pictures come on the page; a Markdown file becomes text. */
  protected async files(files: readonly File[]): Promise<void> {
    for (const file of files) {
      const src = await dataUrl(file);
      if (src) this.field().insertImage(src, file.name.replace(/\.\w+$/, ''));
      else if (/\.(md|markdown|txt)$/i.test(file.name)) {
        const { contentOf } = await import('./export');
        insert(this.field().editor()!, contentOf(await file.text()));
      } else this.desk.say(`${file.name} is not a picture or a text.`);
    }
  }
}
