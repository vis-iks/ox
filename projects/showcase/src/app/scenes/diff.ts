import { Component } from '@angular/core';
import { OxDiff } from 'optimus-ext/diff';

const SUMMER = `line: Vlieland
departures:
  - 09:15
  - 13:20
  - 17:05
crossing: 90 min
bicycles: 60
`;
const WINTER = `line: Vlieland
departures:
  - 09:45
  - 17:05
crossing: 95 min
bicycles: 60
heating: on
`;

@Component({
  selector: 'sc-scene-diff',
  imports: [OxDiff],
  template: `<ox-diff [oldText]="summer" [newText]="winter" mode="split" oldLabel="Summer timetable" newLabel="Winter timetable" ariaLabel="Changes to the timetable" />`,
})
export class DiffScene {
  readonly summer = SUMMER;
  readonly winter = WINTER;
}
