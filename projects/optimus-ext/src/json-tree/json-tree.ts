import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { map } from 'rxjs';
import { type JsonLine, type JsonType, expandablePaths, flattenJson, leafText, pathsToDepth } from './json-tree-model';
import { JsonTreeStyle } from './json-tree-style';

/** A copy: what was copied, the text, and whether the clipboard took it. */
export interface JsonCopied {
  readonly what: 'path' | 'value';
  readonly text: string;
  readonly ok: boolean;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface JsonTreePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  button?: Record<string, unknown>;
  status?: Record<string, unknown>;
  tree?: Record<string, unknown>;
  line?: Record<string, unknown>;
  caret?: Record<string, unknown>;
  key?: Record<string, unknown>;
  colon?: Record<string, unknown>;
  brace?: Record<string, unknown>;
  count?: Record<string, unknown>;
  value?: Record<string, unknown>;
  type?: Record<string, unknown>;
}

/**
 * The visible texts, as top-level keys of Optimus's translation (set them with
 * `Optimus.setTranslation`); `{count}` is filled in for `keys` and `items`.
 */
export const JSON_TREE_TRANSLATION_KEYS = {
  expandAll: 'oxJsonTreeExpandAll',
  collapseAll: 'oxJsonTreeCollapseAll',
  copyPath: 'oxJsonTreeCopyPath',
  copyValue: 'oxJsonTreeCopyValue',
  pathCopied: 'oxJsonTreePathCopied',
  valueCopied: 'oxJsonTreeValueCopied',
  keys: 'oxJsonTreeKeys',
  items: 'oxJsonTreeItems',
  typeObject: 'oxJsonTreeTypeObject',
  typeArray: 'oxJsonTreeTypeArray',
  typeString: 'oxJsonTreeTypeString',
  typeNumber: 'oxJsonTreeTypeNumber',
  typeBoolean: 'oxJsonTreeTypeBoolean',
  typeNull: 'oxJsonTreeTypeNull',
} as const;

type TextKey = keyof typeof JSON_TREE_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  copyPath: 'Copy path',
  copyValue: 'Copy value',
  pathCopied: 'Path copied',
  valueCopied: 'Value copied',
  keys: '{count} keys',
  items: '{count} items',
  typeObject: 'object',
  typeArray: 'array',
  typeString: 'string',
  typeNumber: 'number',
  typeBoolean: 'boolean',
  typeNull: 'null',
};

const TYPE_KEYS: Readonly<Record<JsonType, TextKey>> = {
  object: 'typeObject',
  array: 'typeArray',
  string: 'typeString',
  number: 'typeNumber',
  boolean: 'typeBoolean',
  null: 'typeNull',
};

const JSON_TREE_INSTANCE = new InjectionToken<OxJsonTree>('JSON_TREE_INSTANCE');

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A JSON value as a collapsible tree: keys, values coloured by type and also named by type for
 * screen readers (never colour alone), counts on collapsed objects and arrays, *Expand all* and
 * *Collapse all*, and *Copy path* and *Copy value* for the active line (the path as JSONPath,
 * `$.spec.containers[0].image`). A WAI-ARIA tree with one tab stop: Up and Down move, Right opens
 * or goes to the first child, Left closes or goes to the parent, Home and End, Enter or Space
 * toggle, `*` opens everything. Read-only.
 *
 * ```html
 * <ox-json-tree [value]="response" ariaLabel="Response body" [initialDepth]="2" (onCopy)="toast($event)" />
 * ```
 */
@Component({
  selector: 'ox-json-tree',
  imports: [Bind, ButtonModule, ChevronDownIcon, ChevronRightIcon],
  template: `
    <div [class]="cx('bar')" [pBind]="ptm('bar')">
      <p-button type="button" size="small" [text]="true" [label]="texts().expandAll" [pt]="buttonPt()" (onClick)="expandAll()" />
      <p-button type="button" size="small" [text]="true" [label]="texts().collapseAll" [pt]="buttonPt()" (onClick)="collapseAll()" />
      <span [class]="cx('spacer')"></span>
      @if (activeLine(); as line) {
        <p-button type="button" size="small" [text]="true" [label]="texts().copyPath" [pt]="buttonPt()" (onClick)="copy('path', line)" />
        <p-button type="button" size="small" [text]="true" [label]="texts().copyValue" [pt]="buttonPt()" (onClick)="copy('value', line)" />
      }
      @if (copied(); as what) {
        <span [class]="cx('status')" [pBind]="ptm('status')" role="status">{{ what === 'path' ? texts().pathCopied : texts().valueCopied }}</span>
      }
    </div>
    <!-- eslint-disable @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <ul
      #tree
      [class]="cx('tree')"
      [pBind]="ptm('tree')"
      role="tree"
      tabindex="0"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-activedescendant]="activeLine() ? uid + '-' + activeIndex() : null"
      (keydown)="onKeydown($event)"
    >
      @for (line of lines(); track line.path; let i = $index) {
        <li
          [class]="cx('line', { active: i === activeIndex() })"
          [pBind]="ptm('line')"
          role="treeitem"
          [id]="uid + '-' + i"
          [attr.aria-level]="line.depth + 1"
          [attr.aria-posinset]="line.position"
          [attr.aria-setsize]="line.siblings"
          [attr.aria-expanded]="line.size ? line.expanded : null"
          [attr.aria-selected]="i === activeIndex()"
          [style.padding-left.rem]="line.depth * 1.125 + 0.25"
          (click)="onClick(i, line)"
        >
          <span [class]="cx('caret')" [pBind]="ptm('caret')" aria-hidden="true">
            @if (line.size) {
              @if (line.expanded) {
                <svg data-p-icon="chevron-down"></svg>
              } @else {
                <svg data-p-icon="chevron-right"></svg>
              }
            }
          </span>
          @if (line.key !== null) {
            <span [class]="cx('key', { index: typeOf(line.key) === 'number' })" [pBind]="ptm('key')">{{ line.key }}</span
            ><span [class]="cx('colon')" [pBind]="ptm('colon')">:</span>
          }
          @switch (line.type) {
            @case ('object') {
              <span [class]="cx('brace')" [pBind]="ptm('brace')">{{ brace(line) }}</span>
              @if (!line.expanded) {
                <span [class]="cx('count')" [pBind]="ptm('count')">{{ countText(line) }}</span>
              }
            }
            @case ('array') {
              <span [class]="cx('brace')" [pBind]="ptm('brace')">{{ brace(line) }}</span>
              @if (!line.expanded) {
                <span [class]="cx('count')" [pBind]="ptm('count')">{{ countText(line) }}</span>
              }
            }
            @default {
              <span [class]="cx('value', { type: line.type })" [pBind]="ptm('value')">{{ leaf(line.value) }}</span>
            }
          }
          <span [class]="cx('type')" [pBind]="ptm('type')">{{ typeText(line.type) }}</span>
        </li>
      }
    </ul>
  `,
  providers: [JsonTreeStyle, { provide: JSON_TREE_INSTANCE, useExisting: OxJsonTree }, { provide: PARENT_INSTANCE, useExisting: OxJsonTree }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxJsonTree extends BaseComponent<JsonTreePassThrough> {
  componentName = 'OxJsonTree';
  $pcOxJsonTree: OxJsonTree | undefined = inject(JSON_TREE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(JsonTreeStyle);

  /** The value to show: anything `JSON.parse` can give. */
  readonly value = input<unknown>(null);
  /** The accessible name of the tree: what the JSON is. */
  readonly ariaLabel = input('');
  /** How many levels are open at first. */
  readonly initialDepth = input(2);
  /** A copy was tried: what, the text, and whether the clipboard took it. */
  readonly onCopy = output<JsonCopied>();

  private readonly tree = viewChild.required<ElementRef<HTMLElement>>('tree');
  protected readonly uid = `ox-jsontree-${nextId++}`;

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.textsFromConfig())), {
    initialValue: this.textsFromConfig(),
  });
  protected readonly texts = computed(() => this.translated());

  protected readonly expanded = linkedSignal<ReadonlySet<string>>(() => pathsToDepth(this.value(), this.initialDepth()));
  protected readonly lines = computed(() => flattenJson(this.value(), this.expanded()));
  protected readonly activeIndex = linkedSignal<number>(() => {
    this.value();
    return 0;
  });
  protected readonly activeLine = computed<JsonLine | null>(() => this.lines()[Math.min(this.activeIndex(), this.lines().length - 1)] ?? null);
  protected readonly copied = signal<'path' | 'value' | null>(null);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);
  private readonly stopTimer = inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected buttonPt(): { root: Record<string, unknown> } {
    return { root: this.ptm('button') };
  }

  protected typeOf(value: unknown): string {
    return typeof value;
  }

  protected brace(line: JsonLine): string {
    const [open, close] = line.type === 'array' ? ['[', ']'] : ['{', '}'];
    return line.expanded ? open : `${open}…${close}`;
  }

  protected leaf(value: unknown): string {
    return leafText(value);
  }

  protected countText(line: JsonLine): string {
    return fill(line.type === 'array' ? this.texts().items : this.texts().keys, { count: line.size });
  }

  protected typeText(type: JsonType): string {
    return this.texts()[TYPE_KEYS[type]];
  }

  protected onClick(index: number, line: JsonLine): void {
    this.activeIndex.set(index);
    if (line.size) this.toggle(line.path);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const lines = this.lines();
    const index = Math.min(this.activeIndex(), lines.length - 1);
    const line = lines[index];
    if (!line) return;
    switch (event.key) {
      case 'ArrowDown':
        this.move(Math.min(lines.length - 1, index + 1));
        break;
      case 'ArrowUp':
        this.move(Math.max(0, index - 1));
        break;
      case 'Home':
        this.move(0);
        break;
      case 'End':
        this.move(lines.length - 1);
        break;
      case 'ArrowRight':
        if (line.size && !line.expanded) this.toggle(line.path);
        else if (line.size) this.move(index + 1);
        break;
      case 'ArrowLeft':
        if (line.expanded) this.toggle(line.path);
        else if (line.parentPath !== null) this.move(lines.findIndex((candidate) => candidate.path === line.parentPath));
        break;
      case 'Enter':
      case ' ':
        if (line.size) this.toggle(line.path);
        break;
      case '*':
        this.expandAll();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /** Open every object and array. */
  expandAll(): void {
    this.expanded.set(expandablePaths(this.value()));
  }

  /** Close everything down to the root. */
  collapseAll(): void {
    this.expanded.set(new Set());
    this.activeIndex.set(0);
  }

  protected async copy(what: 'path' | 'value', line: JsonLine): Promise<void> {
    const text = what === 'path' ? line.path : line.size ? JSON.stringify(line.value, null, 2) : leafText(line.value).replace(/^"|"$/g, '');
    const ok = await navigator.clipboard.writeText(text).then(
      () => true,
      () => false,
    );
    this.onCopy.emit({ what, text, ok });
    if (!ok) return;
    this.copied.set(what);
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.copied.set(null), 1500));
  }

  private toggle(path: string): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  private move(index: number): void {
    if (index < 0) return;
    this.activeIndex.set(index);
    afterNextRender(() => this.tree().nativeElement.querySelector(`#${this.uid}-${index}`)?.scrollIntoView({ block: 'nearest' }), {
      injector: this.injector,
    });
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private textsFromConfig(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const texts = { ...DEFAULT_TEXTS };
    for (const key of Object.keys(JSON_TREE_TRANSLATION_KEYS) as TextKey[]) {
      const found = translation[JSON_TREE_TRANSLATION_KEYS[key]];
      if (typeof found === 'string') texts[key] = found;
    }
    return texts;
  }
}
