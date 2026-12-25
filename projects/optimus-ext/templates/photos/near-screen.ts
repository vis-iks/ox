const waiting = new WeakMap<Element, () => void>();
/** Also inside a list that scrolls by itself, where `rootMargin` alone does nothing. */
const around = { rootMargin: '300px', scrollMargin: '300px' };
let watcher: IntersectionObserver | undefined;

/** Runs `then` once, as soon as the element is on the screen or almost. Gives the way to stop waiting. */
export function whenNear(element: Element, then: () => void): () => void {
  watcher ??= new IntersectionObserver((seen) => {
    for (const { isIntersecting, target } of seen) {
      if (!isIntersecting) continue;
      watcher!.unobserve(target);
      waiting.get(target)?.();
    }
  }, around);
  waiting.set(element, then);
  watcher.observe(element);
  return () => watcher!.unobserve(element);
}
