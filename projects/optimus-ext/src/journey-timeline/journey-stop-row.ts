import { Directive } from '@angular/core';
import type { JourneyLeg, JourneyStop } from './journey-timeline-model';

/** What the row of a stop is drawn from. */
export interface StopContext {
  readonly $implicit: JourneyStop;
  readonly kind: 'start' | 'end' | 'via';
}

/** Gives the component's own template of a stop its types; not part of the entry's API. */
@Directive({ selector: 'ng-template[oxJourneyTimelineStopRow]' })
export class JourneyStopRow {
  static ngTemplateContextGuard(_directive: JourneyStopRow, context: unknown): context is StopContext {
    void context;
    return true;
  }
}

/** What the parts of a leg are drawn from. */
export interface LegContext {
  readonly $implicit: JourneyLeg;
  readonly index: number;
}

/** Gives the component's own templates of a leg (the button that folds it out, and what it folds out to) their types; not part of the entry's API. */
@Directive({ selector: 'ng-template[oxJourneyTimelineLeg]' })
export class JourneyLegRow {
  static ngTemplateContextGuard(_directive: JourneyLegRow, context: unknown): context is LegContext {
    void context;
    return true;
  }
}
