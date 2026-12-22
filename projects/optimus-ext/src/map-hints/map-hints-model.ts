import { computed, signal } from '@angular/core';

/** `info` says why something is not shown (or what to do), `warn` that something failed. */
export type MapHintTone = 'info' | 'warn';

/** A button on a hint: a retry, a way to change a filter. */
export interface MapHintAction {
  /** What `onAction` reports. */
  readonly id: string;
  /** Already translated. */
  readonly label: string;
}

/** One message on the map. */
export interface MapHint {
  /** Which part of the page says it ("cafes", "transit"): one hint per source, and the order of the stack. */
  readonly id: string;
  /** Already translated. */
  readonly text: string;
  /** `info` when not given. */
  readonly tone?: MapHintTone;
  /** A button on the hint; `onAction` says it was pressed. */
  readonly action?: MapHintAction;
  /** The hint is shown only while the map is zoomed out below this ("Zoom in to see cafés": 14). */
  readonly minZoom?: number;
  /** With `minZoom`: a "Zoom in" button that goes to `minZoom`. */
  readonly zoomIn?: boolean;
}

/** The hints stacked in a fixed order, by source, so the stack does not shuffle while zooming; a later hint of the same source replaces the earlier one. */
export function stackHints(hints: readonly MapHint[]): readonly MapHint[] {
  const bySource = new Map<string, MapHint>();
  for (const hint of hints) bySource.set(hint.id, hint);
  return [...bySource.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/** The hints to show at `zoom`: those with a `minZoom` only below it. A map whose zoom is not known yet shows them all. */
export function visibleHints(hints: readonly MapHint[], zoom: number | null): readonly MapHint[] {
  return stackHints(hints).filter((hint) => hint.minZoom === undefined || zoom === null || zoom < hint.minZoom);
}

/** The icon classes of a tone. */
export function hintIcon(tone: MapHintTone): string {
  return tone === 'warn' ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle';
}

/**
 * Where the parts of a page leave their messages: each source sets its own hint (or `null` when it has
 * nothing to say), and `hints` is what to give `ox-map-hints`. A signal holder, no more.
 */
export class MapHintSources {
  private readonly sources = signal<ReadonlyMap<string, MapHint>>(new Map());
  /** Every source's hint, stacked. */
  readonly hints = computed(() => stackHints([...this.sources().values()]));

  /** Sets the hint of `source`, or takes it away with `null`. The hint's own `id` is the source. */
  set(source: string, hint: Omit<MapHint, 'id'> | null): void {
    this.sources.update((sources) => {
      const next = new Map(sources);
      if (hint) next.set(source, { ...hint, id: source });
      else next.delete(source);
      return next;
    });
  }
}
