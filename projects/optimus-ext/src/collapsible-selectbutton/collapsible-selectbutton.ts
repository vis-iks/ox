import { isPlatformBrowser } from '@angular/common';
import { ComponentRef, DestroyRef, Directive, PLATFORM_ID, ViewContainerRef, afterNextRender, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { CollapsibleSelectButtonClasses, CollapsibleSelectButtonStyle } from './collapsible-selectbutton-style';

/** `auto` collapses when the buttons do not fit, `always` and `never` force it; a bare `oxCollapsible` is `auto`. */
export type SelectButtonCollapse = 'auto' | 'always' | 'never';

/** Elements that take their width from their content: the room is that of the first one above them that does not. */
const SHRINK_WRAPPED = /^(inline|contents)/;

/**
 * Makes a `p-selectbutton` fall back to a `p-select` with the same options and value when its buttons
 * do not fit. The select is created next to the buttons (they are hidden, not removed), so the value,
 * the form control, `onChange` and `onOptionClick` of the SelectButton stay the only API; a pick in
 * the select goes through the SelectButton's own change path. Single selection only: with `multiple`
 * it never collapses.
 *
 * The room is the width of the nearest block-level ancestor less its other children (an inline or
 * `display: contents` wrapper, such as a component's host, is looked through). The buttons' natural
 * width is measured while they show and kept while they are hidden.
 *
 * ```html
 * <p-selectbutton oxCollapsible [options]="days" optionLabel="label" optionValue="value" [(ngModel)]="day" />
 * ```
 */
@Directive({
  selector: 'p-selectbutton[oxCollapsible]',
  providers: [CollapsibleSelectButtonStyle],
  host: { '[class]': "cx('root')" },
})
export class OxCollapsibleSelectButton extends BaseComponent {
  componentName = 'OxCollapsibleSelectButton';
  _componentStyle = inject(CollapsibleSelectButtonStyle);

  private readonly selectButton = inject(SelectButton, { self: true });
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** When to show the select. A bare `oxCollapsible` is `auto`. */
  readonly oxCollapsible = input<SelectButtonCollapse, SelectButtonCollapse | '' | null | undefined>('auto', { transform: (mode) => mode || 'auto' });
  /** Emits when the buttons give way to the select (`true`) or come back (`false`). */
  readonly onCollapse = output<boolean>();

  private readonly tooWide = signal(false);
  /** Whether the select shows instead of the buttons. */
  readonly collapsed = computed(() => !this.selectButton.multiple && (this.oxCollapsible() === 'always' || (this.oxCollapsible() === 'auto' && this.tooWide())));

  private readonly select = signal<ComponentRef<Select> | undefined>(undefined);
  private readonly naturalWidth = signal(0);
  private readonly observer = signal<ResizeObserver | undefined>(undefined);
  private readonly watched = signal(new Set<Element>());
  private readonly emitted = signal<boolean | undefined>(undefined);
  private readonly pushedValue = signal<unknown>(undefined);

  constructor() {
    super();
    effect(() => {
      const collapsed = this.collapsed();
      untracked(() => {
        if (collapsed) this.showSelect();
        else this.hideSelect();
        if (this.emitted() !== collapsed && (this.emitted() !== undefined || collapsed)) this.onCollapse.emit(collapsed);
        this.emitted.set(collapsed);
      });
    });
    // The select follows the buttons' disabled state.
    effect(() => {
      const disabled = this.selectButton.$disabled();
      untracked(() => this.select()?.instance.setDisabledState(disabled));
    });
    afterNextRender(() => {
      if (!this.isBrowser || typeof ResizeObserver === 'undefined') return;
      this.observer.set(new ResizeObserver(() => this.measure()));
      this.destroyRef.onDestroy(() => this.observer()?.disconnect());
      this.measure();
    });
    this.destroyRef.onDestroy(() => this.hideSelect());
  }

  override onDoCheck(): void {
    const select = this.select();
    if (!select) return;
    // The buttons' value and options are plain fields, set by ngModel or by a pick: copy them over when they change.
    if (this.selectButton.value !== this.pushedValue()) {
      this.pushedValue.set(this.selectButton.value);
      select.instance.writeValue(this.pushedValue());
    }
    if (select.instance.options !== this.selectButton.options) this.syncOptions(select);
  }

  /** Measures the room and decides; called whenever the buttons, their container or its other children change size. */
  private measure(): void {
    const el = this.el.nativeElement as HTMLElement;
    if (!this.collapsed() && el.offsetWidth > 0) this.naturalWidth.set(el.offsetWidth);
    this.watch(el);
    if (this.oxCollapsible() !== 'auto' || this.naturalWidth() === 0) return;
    const room = this.room(el);
    if (room !== undefined) this.tooWide.set(this.naturalWidth() > room + 0.5);
  }

  /** Observes the buttons, their container and the container's children, so a sibling that grows is noticed. */
  private watch(el: HTMLElement): void {
    const observer = this.observer();
    if (!observer) return;
    const { container } = this.container(el);
    const wanted = new Set<Element>([el]);
    if (container) {
      wanted.add(container);
      for (const child of Array.from(container.children)) wanted.add(child);
    }
    // Only what changed: observing an element again would deliver a notification and loop.
    for (const watched of this.watched()) if (!wanted.has(watched)) observer.unobserve(watched);
    for (const element of wanted) if (!this.watched().has(element)) observer.observe(element);
    this.watched.set(wanted);
  }

  private container(el: HTMLElement): { container: HTMLElement | null; branch: HTMLElement } {
    let branch = el;
    let container = el.parentElement;
    while (container && SHRINK_WRAPPED.test(getComputedStyle(container).display)) {
      branch = container;
      container = container.parentElement;
    }
    return { container, branch };
  }

  /** The width the buttons could have: the container's content width less the other children in its row. */
  private room(el: HTMLElement): number | undefined {
    const { container, branch } = this.container(el);
    if (!container) return undefined;
    const style = getComputedStyle(container);
    let room = container.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    if (/flex/.test(style.display) && !style.flexDirection.startsWith('column')) {
      const gap = parseFloat(style.columnGap) || 0;
      for (const child of Array.from(container.children) as HTMLElement[]) {
        if (child === branch) continue;
        const childStyle = getComputedStyle(child);
        if (childStyle.display === 'none' || childStyle.position === 'absolute' || childStyle.position === 'fixed') continue;
        room -= child.getBoundingClientRect().width + (parseFloat(childStyle.marginLeft) || 0) + (parseFloat(childStyle.marginRight) || 0) + gap;
      }
    }
    return room;
  }

  private showSelect(): void {
    if (this.select()) return;
    const select = this.viewContainer.createComponent(Select);
    this.select.set(select);
    const host = this.selectButton;
    const el = this.el.nativeElement as HTMLElement;
    select.setInput('appendTo', 'body');
    select.setInput('size', host.size());
    select.setInput('optionLabel', host.optionLabel);
    select.setInput('optionValue', host.optionValue);
    select.setInput('optionDisabled', host.optionDisabled);
    select.setInput('dataKey', host.dataKey);
    select.setInput('ariaLabel', el.getAttribute('aria-label') ?? undefined);
    select.setInput('ariaLabelledBy', host.ariaLabelledBy);
    select.setInput('styleClass', CollapsibleSelectButtonClasses.select);
    this.syncOptions(select);
    this.pushedValue.set(host.value);
    select.instance.writeValue(host.value);
    select.instance.setDisabledState(host.$disabled());
    select.instance.onChange.subscribe((event) => {
      host.value = event.value;
      this.pushedValue.set(event.value);
      host.writeModelValue(event.value);
      host.onModelChange(event.value);
      host.onChange.emit({ originalEvent: event.originalEvent, value: event.value });
    });
    select.instance.onBlur.subscribe(() => host.onModelTouched());
    select.changeDetectorRef.detectChanges();
  }

  private hideSelect(): void {
    this.select()?.destroy();
    this.select.set(undefined);
  }

  private syncOptions(select: ComponentRef<Select>): void {
    const host = this.selectButton;
    select.setInput('options', host.options);
    const labels = (host.options ?? []).map((option) => String(host.getOptionLabel(option) ?? '').length);
    (select.location.nativeElement as HTMLElement).style.setProperty('--ox-collapsible-chars', String(Math.max(1, ...labels)));
  }
}
