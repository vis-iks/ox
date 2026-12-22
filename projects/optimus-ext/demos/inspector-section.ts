import { Component } from '@angular/core';
import { OxInspectorSection, OxInspectorSectionHeading } from 'optimus-ext/inspector-section';

/**
 * Basic
 * A titled part whose heading folds it; `collapsed` starts it folded and a `count` follows the heading.
 */
@Component({
  selector: 'ox-demo-inspector-section-basic',
  imports: [OxInspectorSection],
  template: `
    <div style="max-width: 22rem">
      <ox-inspector-section heading="Details"><p style="margin: 0">Owner: Ines Carvalho</p></ox-inspector-section>
      <ox-inspector-section heading="History" [count]="3" [collapsed]="true"><p style="margin: 0">Nothing yet.</p></ox-inspector-section>
    </div>
  `,
})
export class InspectorSectionBasicDemo {}

/**
 * Template
 * `oxInspectorSectionHeading` draws what is in the heading button; it keeps `aria-expanded` and the click.
 */
@Component({
  selector: 'ox-demo-inspector-section-template',
  imports: [OxInspectorSection, OxInspectorSectionHeading],
  template: `
    <div style="max-width: 22rem">
      <ox-inspector-section heading="Comments" [count]="4">
        <ng-template oxInspectorSectionHeading let-view><i class="pi pi-comments" aria-hidden="true"></i> {{ view.heading }} ({{ view.count }}) {{ view.open ? '–' : '+' }}</ng-template>
        <p style="margin: 0">Four comments.</p>
      </ox-inspector-section>
    </div>
  `,
})
export class InspectorSectionTemplateDemo {}
