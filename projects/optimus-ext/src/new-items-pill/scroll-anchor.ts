/**
 * Remembers where the reader is in a scrolling list (the first item still on screen and how far
 * it sits from the top) and returns a function that puts that item back in the same place. Call
 * it before inserting items above, and the restore after the list re-rendered
 * (`afterNextRender`), so new items appear above without moving what is being read.
 */
export function keepScrollAnchor(scroller: HTMLElement, itemSelector: string): () => void {
  const top = scroller.getBoundingClientRect().top;
  const items = [...scroller.querySelectorAll<HTMLElement>(itemSelector)];
  const anchor = items.find((item) => item.getBoundingClientRect().bottom > top);
  if (!anchor || scroller.scrollTop <= 0) return () => undefined;
  const offset = anchor.getBoundingClientRect().top - top;
  return () => {
    if (!anchor.isConnected) return;
    scroller.scrollTop += anchor.getBoundingClientRect().top - top - offset;
  };
}
