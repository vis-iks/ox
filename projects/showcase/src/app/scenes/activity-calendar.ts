import { Component } from '@angular/core';
import { OxActivityCalendar } from 'optimus-ext/activity-calendar';

@Component({
  selector: 'sc-scene-activity-calendar',
  imports: [OxActivityCalendar],
  template: `<ox-activity-calendar [days]="sailed" [special]="storm" today="2026-10-23" month="2026-10" label="Days sailed" locale="en" />`,
})
export class ActivityCalendarScene {
  readonly sailed = [1, 2, 3, 5, 6, 7, 8, 12, 13, 14, 15, 16, 17, 20, 21, 22].map((day) => `2026-10-${String(day).padStart(2, '0')}`);
  readonly storm = ['2026-10-09'];
}
