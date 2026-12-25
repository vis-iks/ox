import { ApplicationRef, type Binding, EnvironmentInjector, type Injector, type Type, createComponent } from '@angular/core';

/** Puts a component of the page in an element that the editor made. The answer takes it away again. */
export function mount(type: Type<unknown>, host: Element, injector: Injector, bindings: Binding[]): () => void {
  const own = createComponent(type, { hostElement: host, elementInjector: injector, environmentInjector: injector.get(EnvironmentInjector), bindings });
  injector.get(ApplicationRef).attachView(own.hostView);
  // Not while the editor is still drawing.
  return () => queueMicrotask(() => own.destroy());
}
