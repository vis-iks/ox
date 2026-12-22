import { Component, signal } from '@angular/core';
import { type HexSelection, OxHexView } from 'optimus-ext/hex-view';

@Component({
  selector: 'sc-scene-hex-view',
  imports: [OxHexView],
  template: `<ox-hex-view [data]="message" [(selection)]="selection" ariaLabel="Position message as it came in" />`,
})
export class HexViewScene {
  readonly message = 'EIDER;53.2281N;5.1934E;11.8kn;VLIELAND;ETA 10:45';
  readonly selection = signal<HexSelection | null>({ anchor: 6, cursor: 13 });
}
