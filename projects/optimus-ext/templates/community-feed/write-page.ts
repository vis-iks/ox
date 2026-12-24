import { Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Badge } from '@openng/optimus-ui/badge';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { Select } from '@openng/optimus-ui/select';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxLinkPreview } from 'optimus-ext/link-preview';
import { OxRichText, OxRichTextToolbar } from 'optimus-ext/rich-text';
import { type Draft, Drafts } from './drafts';
import { type Kind, excerpt, without } from './model';
import { Ago } from './parts';
import { Feed } from './store';
import { TRIGGERS } from './text-field';

const KINDS: readonly { readonly id: Kind; readonly label: string; readonly icon: string }[] = [
  { id: 'text', label: 'Text', icon: 'pi pi-align-left' },
  { id: 'pictures', label: 'Pictures', icon: 'pi pi-images' },
  { id: 'video', label: 'Video', icon: 'pi pi-video' },
  { id: 'link', label: 'Link', icon: 'pi pi-link' },
  { id: 'poll', label: 'Poll', icon: 'pi pi-chart-bar' },
];

/** Writes a post of any kind. It is kept as you type, and can post itself later. */
@Component({
  selector: 'ox-community-feed-write',
  imports: [Ago, Badge, Button, Dialog, FormsModule, InputText, OxDatetimePicker, OxItemPicker, OxLinkPreview, OxRichText, OxRichTextToolbar, Popover, Select, TabsModule],
  template: `
    @let own = draft();
    <header><h1>{{ own.from ? 'Post it in another community' : 'New post' }}</h1>
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-file" label="Drafts" [badge]="drafts.all().length ? drafts.all().length + '' : ''" badgeSeverity="secondary" (onClick)="listing.set(true)" /></header>
    <div class="row">
      <ox-item-picker [label]="feed.community(own.community ?? '')?.name ?? 'Pick a community'" icon="pi pi-users" [items]="communities()" [selected]="own.community ? [own.community] : []" (selectedChange)="set({ community: $event[0] ?? own.community, flair: null })" />
      @if (feed.community(own.community ?? '')?.closed && !(own.community! in feed.joined())) { <span class="muted">Only members can post here. You join when you post.</span> }
    </div>
    @if (!own.from) {
      <p-tabs [value]="own.kind"><p-tablist>@for (kind of kinds; track kind.id) { <p-tab [value]="kind.id" (click)="set({ kind: kind.id })"><i [class]="kind.icon" aria-hidden="true"></i> {{ kind.label }}</p-tab> }</p-tablist></p-tabs>
    }
    <div class="title"><input pInputText fluid aria-label="Title" placeholder="Title" autocomplete="off" maxlength="200" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /><span class="muted">{{ own.title.length }}/200</span></div>
    <div class="row">
      @if (flairs().length) { <ox-item-picker [label]="flair()?.label ?? 'Label'" icon="pi pi-tag" [searchable]="false" [items]="flairs()" [selected]="own.flair ? [own.flair] : []" (selectedChange)="set({ flair: $event[0] ?? null })" /> }
      <p-button size="small" severity="secondary" [outlined]="!own.spoiler" icon="pi pi-exclamation-triangle" label="Spoiler" [attr.aria-pressed]="own.spoiler" (onClick)="set({ spoiler: !own.spoiler })" />
      <p-button size="small" severity="secondary" [outlined]="!own.sensitive" icon="pi pi-eye-slash" label="Sensitive" [attr.aria-pressed]="own.sensitive" (onClick)="set({ sensitive: !own.sensitive })" />
    </div>

    @if (origin(); as from) { <div class="origin"><span class="muted">{{ feed.community(from.community)?.name }} · {{ from.author }}</span><strong>{{ from.title }}</strong></div> }
    @if (!own.from) {
      @switch (own.kind) {
        @case ('pictures') {
          <div class="drop" [class.over]="over()" (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="$event.preventDefault(); over.set(false); add($event.dataTransfer?.files ?? null)">
            @for (picture of own.pictures; track picture.src; let i = $index) {
              <figure><img [src]="picture.src" alt="" /><input pInputText pSize="small" [attr.aria-label]="'Caption of picture ' + (i + 1)" placeholder="Caption" [ngModel]="picture.caption" (ngModelChange)="caption(i, $event)" />
                <span class="tools">@if (i > 0) { <p-button size="small" severity="secondary" [rounded]="true" icon="pi pi-arrow-left" [ariaLabel]="'Move picture ' + (i + 1) + ' forward'" (onClick)="move(i)" /> }<p-button size="small" severity="secondary" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take picture ' + (i + 1) + ' away'" (onClick)="set({ pictures: without(own.pictures, i) })" /></span></figure>
            }
            <button type="button" class="add" (click)="file.click()"><i class="pi pi-images" aria-hidden="true"></i>{{ own.pictures.length ? 'Add more' : 'Drop pictures here, or pick them' }}</button>
            <input #file type="file" accept="image/*" multiple hidden (change)="add(file.files); file.value = ''" />
          </div>
        }
        @case ('video') {
          @if (own.video) { <div class="video"><video [src]="own.video" controls></video><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" label="Take it away" (onClick)="set({ video: '' })" /></div> }
          @else { <div class="drop" (dragover)="$event.preventDefault()" (drop)="$event.preventDefault(); film($event.dataTransfer?.files ?? null)"><button type="button" class="add" (click)="film_.click()"><i class="pi pi-video" aria-hidden="true"></i>Drop a video here, or pick one</button><input #film_ type="file" accept="video/*" hidden (change)="film(film_.files); film_.value = ''" /></div> }
        }
        @case ('link') {
          <input pInputText fluid type="url" aria-label="Address" placeholder="https://" autocomplete="off" [ngModel]="own.address" (ngModelChange)="set({ address: $event })" />
          @if (own.address && !drafts.missing({ ...own, title: 'x', community: 'x' })) { <ox-link-preview [href]="own.address" [title]="own.title || own.address" /> }
        }
        @case ('poll') {
          <div class="poll">
            @for (option of own.options; track $index; let i = $index) { <span class="option"><input pInputText fluid maxlength="80" [attr.aria-label]="'Choice ' + (i + 1)" [placeholder]="'Choice ' + (i + 1)" [ngModel]="option" (ngModelChange)="choice(i, $event)" />@if (own.options.length > 2) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take choice ' + (i + 1) + ' away'" (onClick)="set({ options: without(own.options, i) })" /> }</span> }
            <span class="row">@if (own.options.length < 6) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a choice" (onClick)="set({ options: own.options.concat('') })" /> }<p-select class="end" size="small" ariaLabel="Open for" [options]="periods" optionLabel="label" optionValue="days" [ngModel]="own.days" (ngModelChange)="set({ days: $event })" /></span>
          </div>
        }
      }
    }
    @for (id of [{ id: own.id }]; track id.id) {
      <ox-rich-text class="text" ariaLabel="Text" [placeholder]="own.kind === 'text' && !own.from ? 'What do you want to say?' : 'Something to add, if you want'" [triggers]="triggers" [ngModel]="own.html" (onChange)="set({ html: $event.value })" (onSubmit)="post()"><ox-rich-text-toolbar /></ox-rich-text>
    }
    <footer>
      <span class="muted" role="status">{{ tried() && missing() ? missing() : drafts.written(own) ? 'Saved as a draft' : '' }}</span>
      @if (drafts.written(own)) { <p-button severity="secondary" [text]="true" label="Throw away" (onClick)="drop()" /> }
      <p-button severity="secondary" [outlined]="true" icon="pi pi-calendar-clock" ariaLabel="Post it later" title="Post it later" (onClick)="tried.set(true); missing() || later.toggle($event)" />
      <p-button label="Post" (onClick)="post()" />
    </footer>
    <p-popover #later ariaLabel="Post it later"><div class="later"><strong>When does it go out?</strong><ox-datetime-picker ariaLabel="Moment" [min]="today" [ngModel]="due()" (ngModelChange)="due.set($event)" /><p-button size="small" label="Schedule" [disabled]="!due()" (onClick)="later.hide(); schedule()" /></div></p-popover>

    <p-dialog [(visible)]="listing" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" header="Drafts" [style]="{ width: '32rem' }" [breakpoints]="{ '48rem': 'calc(100vw - 2rem)' }">
      <ul>
        @for (other of drafts.scheduled().concat(drafts.kept()); track other.id) {
          <li><button type="button" (click)="open(other)"><strong>{{ other.title || part(other.html) || 'No title yet' }}</strong><span class="muted">{{ feed.community(other.community ?? '')?.name ?? 'No community yet' }}, {{ kindOf(other.kind) }}@if (other.due) {, goes out {{ when(other.due) }}}</span></button>
            @if (!other.due) { <ox-community-feed-ago class="muted" [at]="other.at" /> } @else { <p-badge severity="secondary" value="Scheduled" /> }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Throw away ' + (other.title || 'this draft')" (onClick)="other.id === own.id ? drop() : drafts.drop(other.id)" /></li>
        } @empty { <li class="muted">Nothing here. What you write is kept as you type.</li> }
      </ul>
      <ng-template #footer><p-button severity="secondary" [text]="true" icon="pi pi-plus" label="Start an empty one" (onClick)="listing.set(false); draft.set(drafts.fresh())" /></ng-template>
    </p-dialog>
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875rem; }
    header, footer, .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    header { justify-content: space-between; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    p-tab { display: inline-flex; align-items: center; gap: 0.5rem; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .title { position: relative; }
    .title input { padding-inline-end: 5rem; }
    .title span { position: absolute; inset-block: 0; inset-inline-end: 0.875rem; display: grid; place-items: center; font-variant-numeric: tabular-nums; pointer-events: none; }
    .origin { display: grid; gap: 0.25rem; padding: 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .drop { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 0.75rem; padding: 0.75rem; border: 1px dashed var(--p-form-field-border-color); border-radius: var(--p-content-border-radius); }
    .over { border-color: var(--p-primary-color); }
    .add { display: grid; place-content: center; justify-items: center; gap: 0.5rem; min-height: 8rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; cursor: pointer; }
    .add:only-of-type { grid-column: 1 / -1; }
    figure ~ .add { grid-column: auto; }
    .add:hover { background: var(--p-content-hover-background); }
    .add:focus-visible, li button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .add i { font-size: 1.5rem; }
    figure { position: relative; display: grid; gap: 0.5rem; margin: 0; }
    img { width: 100%; aspect-ratio: 16 / 10; border-radius: var(--p-content-border-radius); object-fit: cover; }
    .tools { position: absolute; top: 0.375rem; inset-inline-end: 0.375rem; display: flex; gap: 0.25rem; }
    video { width: 100%; max-height: 24rem; border-radius: var(--p-content-border-radius); }
    .poll { display: grid; gap: 0.5rem; }
    .option { display: flex; align-items: center; gap: 0.25rem; }
    .end { margin-inline-start: auto; }
    footer { justify-content: flex-end; }
    footer .muted { margin-inline-end: auto; }
    .later { display: grid; gap: 0.75rem; }
    ul { display: grid; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.625rem 0; border-top: 1px solid var(--p-content-border-color); }
    li:first-child { border-top: 0; }
    li > button { display: grid; flex: 1; gap: 0.125rem; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    li > button:hover strong { color: var(--p-primary-color); }
    li strong { font-weight: 600; }
  `,
})
export class WritePage {
  protected readonly feed = inject(Feed);
  protected readonly drafts = inject(Drafts);
  readonly community = input<string | undefined>();
  readonly from = input<string | undefined>();
  protected readonly kinds = KINDS;
  protected readonly without = without;
  protected readonly triggers = TRIGGERS;
  protected readonly periods = [{ label: 'Open for a day', days: 1 }, { label: 'Open for 3 days', days: 3 }, { label: 'Open for a week', days: 7 }];
  protected readonly today = local(new Date());
  protected readonly due = signal<string | null>(null);
  protected readonly over = signal(false);
  protected readonly tried = signal(false);
  protected readonly listing = signal(false);
  /** Goes on with what you were writing, unless you come for something else. */
  readonly draft = linkedSignal<Draft>(() => {
    const [community, from] = [this.community(), this.from()];
    return untracked(() => {
      const last = this.drafts.all().find((own) => own.id === this.drafts.last());
      return last && !from && (!community || last.community === community) ? last : this.drafts.fresh(community, from);
    });
  });
  protected readonly communities = computed(() => [...this.feed.communities()].sort((a, b) => Number(b.id in this.feed.joined()) - Number(a.id in this.feed.joined())).map((own) => ({ id: own.id, label: own.name, detail: own.id in this.feed.joined() ? 'Joined' : own.about })));
  protected readonly flairs = computed(() => this.feed.community(this.draft().community ?? '')?.flairs ?? []);
  protected readonly flair = computed(() => this.flairs().find((own) => own.id === this.draft().flair));
  protected readonly origin = computed(() => this.feed.post(this.draft().from ?? ''));
  protected readonly missing = computed(() => this.drafts.missing(this.draft()));

  constructor() {
    effect(() => {
      const draft = this.draft();
      untracked(() => this.drafts.keep(draft));
    });
  }

  protected set(patch: Partial<Draft>): void {
    this.draft.update((draft) => ({ ...draft, ...patch }));
  }

  protected add(files: FileList | null): void {
    for (const file of files ?? []) {
      if (!file.type.startsWith('image/')) continue;
      const reader = new FileReader();
      reader.onload = () => this.set({ pictures: [...this.draft().pictures, { src: String(reader.result), caption: '' }] });
      reader.readAsDataURL(file);
    }
  }

  protected film(files: FileList | null): void {
    const file = files?.[0];
    if (file?.type.startsWith('video/')) this.set({ video: URL.createObjectURL(file) });
  }

  protected caption(index: number, caption: string): void {
    this.set({ pictures: this.draft().pictures.map((own, i) => (i === index ? { ...own, caption } : own)) });
  }

  protected move(index: number): void {
    const list = [...this.draft().pictures];
    list.splice(index - 1, 0, ...list.splice(index, 1));
    this.set({ pictures: list });
  }

  protected choice(index: number, text: string): void {
    this.set({ options: this.draft().options.map((own, i) => (i === index ? text : own)) });
  }

  protected post(): void {
    this.tried.set(true);
    if (this.missing()) return;
    const draft = this.draft();
    if (!(draft.community! in this.feed.joined())) this.feed.join(draft.community!);
    const id = this.drafts.post(draft);
    // Nothing to keep any more when the page closes.
    this.draft.set(this.drafts.fresh());
    this.feed.place.set({ page: 'post', id });
  }

  protected schedule(): void {
    const due = new Date(this.due()!).getTime();
    if (this.missing() || due <= Date.now()) return this.feed.say('Pick a moment that is still to come.');
    this.drafts.schedule(this.draft(), due);
    this.draft.set(this.drafts.fresh());
    this.tried.set(false);
    this.due.set(null);
    this.feed.say(`Scheduled. It goes out ${this.when(due)}.`);
  }

  protected drop(): void {
    const id = this.draft().id;
    this.tried.set(false);
    this.draft.set(this.drafts.fresh(this.community() ?? null));
    this.drafts.drop(id);
  }

  protected open(draft: Draft): void {
    this.listing.set(false);
    this.draft.set({ ...draft, due: null });
  }

  protected kindOf(kind: Kind): string {
    return KINDS.find((own) => own.id === kind)!.label.toLowerCase();
  }

  protected part(html: string): string {
    return excerpt(html, 60);
  }

  protected when(at: number): string {
    return new Date(at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
}

/** Now, as the date picker writes it. */
function local(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
