import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';

/** The parts of `npm run ext:docs`'s `manifest.json` the showcase reads. */
export interface Input {
  readonly name: string;
  readonly type?: string;
  readonly default?: string;
  readonly required?: boolean;
  readonly description?: string;
}
export interface Declaration {
  readonly className: string;
  readonly selector: string;
  readonly inputs?: readonly Input[];
  readonly outputs?: readonly { name: string; payload?: string; description?: string }[];
  readonly templates?: readonly { name: string; context?: string; description?: string }[];
}
export interface Section {
  readonly id: string;
  readonly label?: string;
  readonly description?: string;
  readonly examples?: { readonly typescript: string };
}
export interface ComponentDoc {
  readonly name: string;
  readonly title: string;
  readonly description?: string;
  readonly sections?: readonly Section[];
  readonly tokens?: readonly { name: string; variable: string; default: string }[];
}
export interface EntryPoint {
  readonly name: string;
  readonly import: string;
  readonly description?: string;
  readonly declarations?: readonly Declaration[];
  readonly functions?: readonly { name: string; signature: string; description?: string }[];
}
export interface Manifest {
  readonly components: readonly ComponentDoc[];
  readonly entryPoints: readonly EntryPoint[];
}

@Injectable({ providedIn: 'root' })
export class Docs {
  private readonly manifest = httpResource<Manifest>(() => 'ext-docs/manifest.json');

  readonly loading = this.manifest.isLoading;
  readonly components = computed(() => (this.manifest.hasValue() ? this.manifest.value().components : []));
  readonly entryPoints = computed(() => (this.manifest.hasValue() ? this.manifest.value().entryPoints : []));
}
