import { Component, computed, inject, input } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxLinkPreview } from 'optimus-ext/link-preview';
import { PREVIEWS } from './data';
import { Messages } from './messages';
import { type ChatFile, type ChatMessage, ME, type Poll, shareOf, sizeText } from './model';
import { Places } from './places';
import { Gallery } from './gallery';

/** The pictures of a message, which open large, and its other files to download. */
@Component({
  selector: 'ox-team-chat-files',
  template: `
    @if (pictures().length) {
      <div class="pictures" [class.several]="pictures().length > 1">
        @for (file of pictures(); track file.url; let i = $index) {
          <button type="button" [attr.aria-label]="'Open ' + file.name" (click)="gallery.show(pictures(), i)"><img [src]="file.url" [alt]="file.name" [style.width.px]="widthOf(file)" [style.aspect-ratio]="(file.width ?? 4) + '/' + (file.height ?? 3)" /></button>
        }
      </div>
    }
    @for (file of others(); track file.url) {
      <a class="file" [href]="file.url" [attr.download]="file.name">
        <i [class]="file.name.endsWith('.pdf') ? 'pi pi-file-pdf' : 'pi pi-file'" aria-hidden="true"></i>
        <span class="words"><span class="name">{{ file.name }}</span><span class="muted">{{ size(file.size) }}</span></span>
        <i class="pi pi-download muted" aria-hidden="true"></i>
      </a>
    }
  `,
  styles: `
    :host { display: grid; justify-items: start; gap: 0.5rem; }
    .pictures { display: flex; flex-wrap: wrap; gap: 0.5rem; max-width: 100%; }
    .pictures button { padding: 0; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); cursor: zoom-in; }
    img { display: block; max-width: 100%; object-fit: cover; }
    .file { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; width: min(100%, 22rem); padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
    .file:hover { background: var(--p-content-hover-background); }
    .file > .pi:first-child { color: var(--p-primary-color); font-size: 1.25rem; }
    .words { display: grid; flex: 1; min-width: 0; }
    .name { overflow: hidden; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    :is(a, button):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
  `,
})
export class Files {
  protected readonly gallery = inject(Gallery);
  readonly files = input.required<readonly ChatFile[]>();
  protected readonly pictures = computed(() => this.files().filter((file) => file.picture));
  protected readonly others = computed(() => this.files().filter((file) => !file.picture));
  protected readonly size = sizeText;

  /** As large as fits in 26 by 18 rem, or smaller beside others; known before the picture is there, so nothing jumps. */
  protected widthOf({ width = 400, height = 300 }: ChatFile): number {
    const [most, tall] = this.pictures().length > 1 ? [240, 224] : [416, 288];
    return Math.round(Math.min(width, most, (tall * width) / height));
  }
}

/** A question with votes; press an option again to take your vote back. */
@Component({
  selector: 'ox-team-chat-poll',
  imports: [ButtonModule],
  template: `
    <strong>{{ poll().question }}</strong>
    <span class="muted">{{ poll().closed ? 'This poll is closed' : poll().multiple ? 'Choose as many as you like' : 'Choose one' }}</span>
    <ul>
      @for (option of poll().options; track $index; let i = $index) {
        @let mine = option.votes.includes(me);
        <li>
          <button type="button" [class.mine]="mine" [disabled]="poll().closed" [attr.aria-pressed]="mine" [attr.title]="names(option.votes)" (click)="messages.vote(message().id, i)">
            <span class="bar" [style.width.%]="share(poll(), i)"></span>
            <i [class]="mine ? 'pi pi-check-circle' : 'pi pi-circle'" aria-hidden="true"></i>
            <span class="label">{{ option.label }}</span>
            <span class="muted">{{ share(poll(), i) }}%</span>
          </button>
        </li>
      }
    </ul>
    <span class="foot muted">
      {{ voters() === 1 ? '1 vote' : voters() + ' votes' }}
      @if (message().authorId === me && !poll().closed) {
        <p-button size="small" [link]="true" label="Close the poll" (onClick)="close()" />
      }
    </span>
  `,
  styles: `
    :host { display: grid; gap: 0.25rem; box-sizing: border-box; width: min(100%, 26rem); padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    ul { display: grid; gap: 0.375rem; margin: 0.5rem 0 0.25rem; padding: 0; list-style: none; }
    button { position: relative; display: flex; align-items: center; gap: 0.625rem; box-sizing: border-box; width: 100%; padding: 0.5rem 0.75rem; overflow: hidden; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:disabled { cursor: default; }
    button:enabled:hover { border-color: var(--p-primary-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 1px; }
    .bar { position: absolute; inset: 0 auto 0 0; background: var(--p-content-hover-background); transition: width 0.3s; }
    .mine { border-color: var(--p-primary-color); }
    .mine .bar { background: var(--p-highlight-background); }
    .mine .pi { color: var(--p-primary-color); }
    .label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    button > :not(.bar) { position: relative; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .foot { display: flex; align-items: center; justify-content: space-between; min-height: 1.75rem; }
    .foot p-button { --p-button-sm-padding-y: 0; --p-button-sm-padding-x: 0; }
    @media (prefers-reduced-motion: reduce) { .bar { transition: none; } }
  `,
})
export class PollCard {
  protected readonly messages = inject(Messages);
  private readonly places = inject(Places);
  readonly message = input.required<ChatMessage>();
  protected readonly me = ME;
  protected readonly share = shareOf;
  protected readonly poll = computed<Poll>(() => this.message().poll ?? { question: '', multiple: false, options: [] });
  protected readonly voters = computed(() => new Set(this.poll().options.flatMap((option) => option.votes)).size);

  protected names(votes: readonly string[]): string | null {
    return votes.map((id) => this.places.person(id).name).join(', ') || null;
  }

  protected close(): void {
    this.messages.change(this.message().id, { poll: { ...this.poll(), closed: true } });
  }
}

/** The page behind the first link of a message, when your server knows it. */
@Component({
  selector: 'ox-team-chat-preview',
  imports: [OxLinkPreview],
  template: `
    @if (link(); as link) {
      <ox-link-preview [href]="link.href" [title]="link.page.title" [site]="link.page.site" [description]="link.page.description" [image]="link.page.image ?? null" />
    }
  `,
  styles: `:host { display: block; max-width: 30rem; } :host:empty { display: none; }`,
})
export class Preview {
  readonly html = input.required<string>();
  protected readonly link = computed(() => {
    const href = Object.keys(PREVIEWS).find((address) => this.html().includes(address));
    return href ? { href, page: PREVIEWS[href] } : null;
  });
}
