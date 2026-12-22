import { Injectable } from '@angular/core';
import { DOCK_PRESET_MS } from './dock-layout-model';
import { OxStyle } from 'optimus-ext/theme';
import { dockLayoutTokens } from './dock-layout-tokens';

/** The CSS of `ox-dock-layout`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-dock-layout {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: dt('oxdocklayout.root.background');
  }
  .ox-dock-layout-row { display: flex; flex: 1 1 0; min-height: 0; }
  .ox-dock-layout-stage { position: relative; display: flex; flex: 1 1 0; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
  .ox-dock-layout-dock {
    display: flex;
    flex: none;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: dt('oxdocklayout.dock.background');
    color: dt('oxdocklayout.dock.color');
  }
  .ox-dock-layout-dock > * { flex: 1 1 0; min-height: 0; }
  .ox-dock-layout-left,
  .ox-dock-layout-right { max-width: dt('oxdocklayout.dock.maxWidth'); }
  .ox-dock-layout-bottom { max-height: dt('oxdocklayout.dock.maxHeight'); }
  .ox-dock-layout-off { display: none; }
  /* A preset being applied: the docks glide to their new sizes (not for people who ask for less motion). */
  .ox-dock-layout-gliding .ox-dock-layout-left,
  .ox-dock-layout-gliding .ox-dock-layout-right { transition: width ${DOCK_PRESET_MS}ms cubic-bezier(0.2, 0, 0, 1); }
  .ox-dock-layout-gliding .ox-dock-layout-bottom { transition: height ${DOCK_PRESET_MS}ms cubic-bezier(0.2, 0, 0, 1); }
  @media (prefers-reduced-motion: reduce) {
    .ox-dock-layout-gliding .ox-dock-layout-dock { transition: none; }
  }
`;

const classes = {
  root: ({ instance }: { instance: { bare(): boolean; gliding(): boolean } }) => ['ox-dock-layout p-component', { 'ox-dock-layout-bare': instance.bare(), 'ox-dock-layout-gliding': instance.gliding() }],
  row: 'ox-dock-layout-row',
  stage: 'ox-dock-layout-stage',
  dock: ({ side, off }: { side: string; off: boolean }) => ['ox-dock-layout-dock', `ox-dock-layout-${side}`, { 'ox-dock-layout-off': off }],
};

@Injectable()
export class DockLayoutStyle extends OxStyle {
  override name = 'oxdocklayout';
  override tokens = dockLayoutTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum DockLayoutClasses {
  root = 'ox-dock-layout',
  row = 'ox-dock-layout-row',
  stage = 'ox-dock-layout-stage',
  left = 'ox-dock-layout-left',
  right = 'ox-dock-layout-right',
  bottom = 'ox-dock-layout-bottom',
}
