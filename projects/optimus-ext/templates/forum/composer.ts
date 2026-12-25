import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxRichText, OxRichTextToolbar, type RichTextTool, type RichTextTrigger, isRichTextEmpty } from 'optimus-ext/rich-text';
import { type Draft, Drafts } from './drafts';
import { EMOJI, EMOJI_LIST } from './emoji';
import { similarTopics } from './model';
import { ME, PEOPLE } from './people';
import { Forum } from './store';

const TOOLS: readonly RichTextTool[] = ['bold', 'italic', 'link', '|', 'bulletList', 'orderedList', 'taskList', '|', 'blockquote', 'code', 'codeBlock'];
const SEND = { topic: 'Start topic', reply: 'Reply', message: 'Send', edit: 'Save' } as const;

/** Where you write, docked at the bottom: it stays while you look something up in another topic. */
@Component({
  selector: 'ox-forum-composer',
  imports: [Button, Dialog, FormsModule, InputText, OxFileTarget, OxFocusBack, OxItemPicker, OxRichText, OxRichTextToolbar, Popover],
  host: { '[class.full]': "drafts.size() === 'full'", '[class.small]': "drafts.size() === 'small'", role: 'region', 'aria-label': 'Write', '(keydown.escape)': 'leave($event)' },
  template: `
    @let own = draft();
    <header>
      <button type="button" class="what" [attr.aria-expanded]="drafts.size() !== 'small'" (click)="drafts.size() === 'small' ? drafts.show(own.id) : drafts.size.set('small')">
        <i [class]="icon()" aria-hidden="true"></i><span>{{ heading() }}</span>
      </button>
      @if (own.kind === 'reply' && own.post) {
        <p-button class="wide" size="small" severity="secondary" [text]="true" label="Answer the topic instead" (onClick)="drafts.update({ post: undefined })" />
      }
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="drafts.size() === 'full' ? 'pi pi-angle-double-down' : 'pi pi-angle-double-up'" [ariaLabel]="drafts.size() === 'full' ? 'Smaller' : 'Use the whole height'" (onClick)="drafts.size.set(drafts.size() === 'full' ? 'open' : 'full')" />
      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" (onClick)="leave()" />
    </header>
    @if (drafts.size() !== 'small') {
      @if (titled()) {
        <div class="fields">
          <input #title pInputText class="title" aria-label="Title" autocomplete="off" maxlength="120" [placeholder]="own.kind === 'message' ? 'What is it about?' : 'A title that says what you want to know'" [ngModel]="own.title" (ngModelChange)="drafts.update({ title: $event })" />
          @if (own.kind === 'message') {
            <ox-item-picker [label]="own.people.length ? own.people.join(', ') : 'To'" icon="pi pi-users" multiple [items]="people" [selected]="own.people" (selectedChange)="drafts.update({ people: $event })" />
          } @else {
            <ox-item-picker [label]="forum.category(own.category)?.name ?? 'Category'" icon="pi pi-th-large" [searchable]="false" [items]="categories" [selected]="own.category ? [own.category] : []" (selectedChange)="drafts.update({ category: $event[0] ?? own.category })" />
            <ox-item-picker [label]="own.tags.length ? '#' + own.tags.join(' #') : 'Tags'" icon="pi pi-tag" multiple creatable [items]="tags()" [selected]="own.tags" (selectedChange)="drafts.update({ tags: $event })" (onCreate)="drafts.update({ tags: own.tags.concat($event.toLowerCase()) })" />
          }
        </div>
      }
      @if (similar().length) {
        <div class="similar"><span>Is it one of these?</span>@for (topic of similar(); track topic.id) { <button type="button" (click)="forum.go({ page: 'topic', id: topic.id })">{{ topic.title }}</button> }</div>
      }
      <ox-rich-text #field class="field" [ngModel]="own.html" (onChange)="drafts.update({ html: $event.value })" ariaLabel="Text" [placeholder]="own.kind === 'topic' ? 'What do you want to know, and what did you try?' : 'Write your answer'" [triggers]="triggers" (onFiles)="add($event)" (onSubmit)="send()">
        <ox-rich-text-toolbar [tools]="tools" />
      </ox-rich-text>
      <footer oxFileTarget #pictures="oxFileTarget" accept="image/*" multiple (onFiles)="add($event)">
        <p-button [label]="labels[own.kind]" [disabled]="!!missing()" (onClick)="send()" />
        <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-image" ariaLabel="Add a picture" (onClick)="pictures.choose()" />
        <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-face-smile" ariaLabel="Add an emoji" (onClick)="faces.toggle($event)" />
        <p-popover #faces><div class="faces">@for (own of emoji; track own.label) { <button type="button" [attr.aria-label]="own.label" [title]="own.label" (click)="field.insert(own.value); faces.hide()">{{ own.value }}</button> }</div></p-popover>
        <span class="state" role="status">{{ tried() && missing() ? missing() : drafts.written(own) ? 'Saved as a draft' : '' }}</span>
      </footer>
    }
    <p-dialog closeAriaLabel="Close" [(visible)]="asking" [modal]="true" [draggable]="false" [resizable]="false" header="Keep what you wrote?" [style]="{ width: '26rem' }" [breakpoints]="{ '40rem': 'calc(100vw - 2rem)' }">
      <p class="ask">You find it back under Drafts, with the title and the text.</p>
      <ng-template #footer>
        <p-button severity="danger" [text]="true" label="Throw away" (onClick)="asking.set(false); drafts.drop(own.id)" />
        <p-button label="Keep the draft" (onClick)="asking.set(false); drafts.close()" />
      </ng-template>
    </p-dialog>
  `,
  styles: `
    :host { display: flex; flex: none; flex-direction: column; gap: 0.625rem; box-sizing: border-box; height: 23rem; max-height: 75%; padding: 0.5rem 1.5rem 0.875rem; border-top: 1px solid var(--p-content-border-color); background: var(--p-content-background); box-shadow: 0 -8px 24px -16px rgb(0 0 0 / 0.25); }
    :host(.full) { height: 100%; max-height: 100%; }
    :host(.small) { height: auto; padding-block: 0.375rem; }
    :host > * { box-sizing: border-box; width: 100%; max-width: 62rem; margin-inline: auto; }
    header { display: flex; align-items: center; gap: 0.25rem; }
    .what { display: flex; flex: 1; align-items: center; gap: 0.625rem; min-width: 0; padding: 0.375rem 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; cursor: pointer; }
    .what span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .what i { color: var(--p-text-muted-color); }
    .what:focus-visible, .similar button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .fields { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .title { flex: 1 1 18rem; min-width: 0; }
    .similar { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.875rem; }
    .similar span, .state { color: var(--p-text-muted-color); }
    .similar button { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; text-align: start; cursor: pointer; }
    .similar button:hover { text-decoration: underline; }
    .field { flex: 1; min-height: 0; }
    footer { display: flex; align-items: center; gap: 0.25rem; }
    .state { margin-inline-start: auto; font-size: 0.875rem; }
    .faces { display: grid; grid-template-columns: repeat(7, 2.25rem); }
    .faces button { height: 2.25rem; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; font-size: 1.25rem; cursor: pointer; }
    .faces button:hover, .faces button:focus-visible { background: var(--p-content-hover-background); outline: none; }
    .ask { margin: 0; color: var(--p-text-muted-color); }
    @media (max-width: 40rem) { :host { height: 88%; max-height: 88%; padding-inline: 0.875rem; } .wide { display: none; } .similar { flex-wrap: nowrap; overflow-x: auto; white-space: nowrap; } }
  `,
})
export class Composer {
  protected readonly forum = inject(Forum);
  protected readonly drafts = inject(Drafts);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly field = viewChild<OxRichText>('field');
  private readonly title = viewChild<ElementRef<HTMLInputElement>>('title');
  protected readonly draft = computed<Draft>((): Draft => this.drafts.open()!);
  protected readonly labels = SEND;
  protected readonly tools = TOOLS;
  protected readonly emoji = EMOJI_LIST;
  protected readonly asking = signal(false);
  /** Set when you tried to send it, so nothing is red before. */
  protected readonly tried = signal(false);
  protected readonly categories = this.forum.categories.map((own) => ({ id: own.id, label: own.name, detail: own.text, color: own.color }));
  protected readonly people = PEOPLE.filter((own) => own.name !== ME).map((own) => ({ id: own.name, label: own.name, detail: `@${own.handle}` }));
  protected readonly tags = computed(() => [...new Set([...this.forum.tags, ...this.draft().tags])].map((tag) => ({ id: tag, label: tag })));
  protected readonly triggers: readonly RichTextTrigger[] = [
    { char: '@', options: PEOPLE.map((own) => ({ value: own.handle, label: own.name, description: own.title })) },
    { char: '#', options: [...this.forum.categories.map((own) => ({ value: own.id, label: own.name, description: 'Category' })), ...this.forum.tags.map((tag) => ({ value: tag, label: tag, description: 'Tag' }))] },
    EMOJI,
  ];
  private readonly topic = computed(() => this.forum.topic(this.draft().topic ?? ''));
  private readonly answered = computed(() => this.topic()?.posts.find((post) => post.id === this.draft().post));
  protected readonly titled = computed(() => {
    const own = this.draft();
    return own.kind === 'topic' || own.kind === 'message' || (own.kind === 'edit' && this.topic()?.category !== null && this.topic()?.posts[0].id === own.post);
  });
  protected readonly similar = computed(() => (this.draft().kind === 'topic' ? similarTopics(this.draft().title, this.forum.open(), 3) : []));
  protected readonly icon = computed(() => ({ topic: 'pi pi-plus', reply: 'pi pi-reply', message: 'pi pi-envelope', edit: 'pi pi-pencil' })[this.draft().kind]);
  protected readonly heading = computed(() => {
    const own = this.draft();
    if (own.kind === 'topic') return own.title.trim() || 'New topic';
    if (own.kind === 'message') return own.title.trim() || 'New message';
    if (own.kind === 'edit') return `Edit the post in "${this.topic()?.title}"`;
    return this.answered() ? `Reply to ${this.answered()!.author} in "${this.topic()?.title}"` : `Reply to "${this.topic()?.title}"`;
  });
  /** What is still needed before it can go. */
  protected readonly missing = computed(() => {
    const own = this.draft();
    if (this.titled() && own.title.trim().length < 5) return 'Give it a title of at least five letters.';
    if ((own.kind === 'topic' || (own.kind === 'edit' && this.titled())) && !own.category) return 'Pick a category.';
    if (own.kind === 'message' && !own.people.length) return 'Pick somebody to send it to.';
    return isRichTextEmpty(own.html) ? 'Write something first.' : '';
  });

  constructor() {
    effect(() => {
      const asked = this.drafts.asked();
      const [field, title] = [this.field(), this.title()];
      if (!asked || !field) return;
      untracked(() => {
        this.drafts.asked.set(null);
        this.forum.later(() => {
          if (asked.html) field.insertHtml(asked.html);
          if (title && !this.draft().title) title.nativeElement.focus();
          else field.focus();
        });
      });
    });
  }

  protected send(): void {
    this.tried.set(true);
    if (!this.missing()) this.drafts.send();
  }

  /** Closes it when it is empty, and asks when it is not. */
  protected leave(event?: Event): void {
    if (event?.defaultPrevented || this.asking()) return;
    event?.preventDefault();
    if (this.drafts.written(this.draft())) this.asking.set(true);
    else this.drafts.close();
    if (!this.asking()) (this.host.parentElement?.querySelector('main') as HTMLElement | null)?.focus();
  }

  protected add(files: readonly File[]): void {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const reader = new FileReader();
      reader.onload = () => this.field()?.insertImage(String(reader.result), file.name.replace(/\.\w+$/, ''));
      reader.readAsDataURL(file);
    }
  }
}
