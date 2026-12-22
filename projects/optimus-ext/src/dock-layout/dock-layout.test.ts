import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxDockHandle } from 'optimus-ext/dock-splitter';
import { OxDockBottom, OxDockLayout, OxDockLeft, OxDockRight } from './dock-layout';
import { DOCK_NONE_COLLAPSED, type DockCollapsed, type DockSizes, applySplit, clampDock, dockSizes, glideEnd, glideStart, presetTarget, shownDocks } from './dock-layout-model';

const BOUNDS = { left: { size: 260, min: 200, max: 400 }, right: { size: 300, min: 260, max: 420 }, bottom: { size: 220, min: 140, max: 480 } };

describe('dock layout model', () => {
  it('keeps sizes in bounds and takes the bounds own size for what is not given', () => {
    expect(clampDock(500, BOUNDS.left)).toBe(400);
    expect(clampDock(10, BOUNDS.left)).toBe(200);
    expect(dockSizes(BOUNDS)).toEqual({ left: 260, right: 300, bottom: 220 });
    expect(dockSizes(BOUNDS, { left: 999, bottom: 100 })).toEqual({ left: 400, right: 300, bottom: 140 });
  });

  it('shows a dock that has content, is not folded and is not bare', () => {
    const present = { left: true, right: true, bottom: false };
    expect(shownDocks(present, { ...DOCK_NONE_COLLAPSED, right: true }, false)).toEqual({ left: true, right: false, bottom: false });
    expect(shownDocks(present, DOCK_NONE_COLLAPSED, true)).toEqual({ left: false, right: false, bottom: false });
  });

  it('reaches a preset: sizes in bounds, what it leaves out stays, glides start flat for docks that open', () => {
    const from: DockSizes = { left: 260, right: 300, bottom: 220 };
    const was: DockCollapsed = { left: true, right: false, bottom: false };
    const { sizes, collapsed } = presetTarget({ sizes: { left: 100, bottom: 400 }, collapsed: { left: false, right: true } }, from, was, BOUNDS);
    expect(sizes).toEqual({ left: 200, right: 300, bottom: 400 });
    expect(collapsed).toEqual({ left: false, right: true, bottom: false });
    expect(glideStart(from, was, collapsed)).toEqual({ sizes: { left: 0, right: 300, bottom: 220 }, collapsed: { left: false, right: false, bottom: false } });
    expect(glideEnd(sizes, collapsed)).toEqual({ left: 200, right: 0, bottom: 400 });
  });

  it('applies what a splitter reports: a fold, or a size', () => {
    const state = { sizes: { left: 260, right: 300, bottom: 220 }, collapsed: DOCK_NONE_COLLAPSED };
    expect(applySplit(state, 'left', { size: 260, collapsed: true }).collapsed.left).toBe(true);
    expect(applySplit(state, 'left', { size: 300, collapsed: false }).sizes.left).toBe(300);
    expect(applySplit(state, 'left', { size: 300, collapsed: true }).sizes).toBe(state.sizes);
    expect(applySplit(state, 'left', { size: 260, collapsed: false })).toEqual(state);
  });
});

@Component({
  imports: [OxDockLayout, OxDockLeft, OxDockRight, OxDockBottom, OxDockHandle],
  template: `
    <div style="height: 500px; width: 900px">
      <ox-dock-layout [hideAll]="bare()" [narrowBelow]="narrowBelow()" [(collapsed)]="collapsed" (onResize)="resized = $event" (onCommit)="commits = commits + 1">
        @if (left()) {
          <div oxDockLeft class="left-content">{{ 'Layers' }}</div>
        }
        <div class="stage-content">{{ 'Stage' }}</div>
        <div oxDockRight class="right-content">{{ 'Properties' }}</div>
        @if (own()) {
          <ng-template oxDockHandle><i class="own-grip"></i></ng-template>
        }
      </ox-dock-layout>
    </div>
  `,
})
class Host {
  readonly bare = signal(false);
  readonly left = signal(true);
  readonly own = signal(false);
  readonly narrowBelow = signal(0);
  readonly collapsed = signal<DockCollapsed>(DOCK_NONE_COLLAPSED);
  resized: DockSizes | null = null;
  commits = 0;
}

describe('OxDockLayout', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;
  const layout = (): OxDockLayout => fixture.debugElement.query((e) => e.componentInstance instanceof OxDockLayout).componentInstance as OxDockLayout;
  const separators = (): HTMLElement[] => [...host.querySelectorAll<HTMLElement>('[role=separator]')];
  const key = (el: HTMLElement, name: string): void => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('puts the stage in the middle with a named dock and a splitter for each side that has content', () => {
    expect(host.querySelector('.ox-dock-layout-stage .stage-content')).not.toBeNull();
    expect(host.querySelector('aside.ox-dock-layout-left')?.getAttribute('aria-label')).toBe('Left panel');
    expect(host.querySelector('aside.ox-dock-layout-right')?.getAttribute('aria-label')).toBe('Right panel');
    expect(separators().map((s) => s.getAttribute('aria-label'))).toEqual(['Resize the left panel', 'Resize the right panel']);
    expect(separators()[0].getAttribute('aria-valuetext')).toBe('260 pixels');
    expect(host.querySelector<HTMLElement>('aside.ox-dock-layout-left')?.style.width).toBe('260px');
    fixture.componentInstance.left.set(false);
    fixture.detectChanges();
    expect(separators().length).toBe(1);
  });

  it('resizes a dock with the keys and says when to keep it', () => {
    key(separators()[0], 'ArrowRight');
    fixture.detectChanges();
    expect(host.querySelector<HTMLElement>('aside.ox-dock-layout-left')?.style.width).toBe('268px');
    expect(fixture.componentInstance.resized?.left).toBe(268);
    expect(fixture.componentInstance.commits).toBe(1);
    expect(layout().sizes().left).toBe(268);
    key(separators()[1], 'ArrowLeft');
    fixture.detectChanges();
    expect(layout().current().right).toBe(308);
  });

  it('folds a dock on Enter, keeping its content mounted, and unfolds it again', () => {
    key(separators()[0], 'Enter');
    fixture.detectChanges();
    expect(fixture.componentInstance.collapsed().left).toBe(true);
    expect(host.querySelector('aside.ox-dock-layout-left')?.classList).toContain('ox-dock-layout-off');
    expect(host.querySelector('.left-content')).not.toBeNull();
    layout().toggle('left');
    fixture.detectChanges();
    expect(host.querySelector('aside.ox-dock-layout-left')?.classList).not.toContain('ox-dock-layout-off');
  });

  it('leaves the stage alone with hideAll, or under narrowBelow, and brings the docks back unchanged', async () => {
    fixture.componentInstance.bare.set(true);
    fixture.detectChanges();
    expect(separators().length).toBe(0);
    expect(host.querySelector('aside.ox-dock-layout-left')?.classList).toContain('ox-dock-layout-off');
    fixture.componentInstance.bare.set(false);
    fixture.componentInstance.narrowBelow.set(5000);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(layout().bare()).toBe(true);
    expect(separators().length).toBe(0);
    fixture.componentInstance.narrowBelow.set(0);
    fixture.detectChanges();
    expect(separators().length).toBe(2);
  });

  it('applies a preset at once or glides to it', async () => {
    await layout().applyPreset({ sizes: { left: 320 }, collapsed: { right: true } }, false);
    fixture.detectChanges();
    expect(layout().current().left).toBe(320);
    expect(fixture.componentInstance.collapsed().right).toBe(true);
    expect(fixture.componentInstance.resized).toBeNull();
    expect(fixture.componentInstance.commits).toBe(0);
    const glide = layout().applyPreset({ sizes: { left: 240 }, collapsed: { right: false } });
    fixture.detectChanges();
    await glide;
    fixture.detectChanges();
    expect(layout().current().left).toBe(240);
    expect(fixture.componentInstance.collapsed().right).toBe(false);
    expect(layout().gliding()).toBe(false);
  });

  it('draws the handle you give it in each splitter and keeps their role and keys', () => {
    fixture.componentInstance.own.set(true);
    fixture.detectChanges();
    expect(host.querySelectorAll('[role=separator] .own-grip').length).toBe(2);
    key(separators()[0], 'End');
    fixture.detectChanges();
    expect(layout().current().left).toBe(400);
  });

  it('takes its words from the translation', () => {
    TestBed.inject(Optimus).setTranslation({ aria: { oxDockLayoutLeft: 'Linkerpaneel', oxDockLayoutResizeLeft: 'Breedte', oxDockLayoutPixels: '{size} px' } } as never);
    TestBed.tick();
    fixture.detectChanges();
    expect(host.querySelector('aside.ox-dock-layout-left')?.getAttribute('aria-label')).toBe('Linkerpaneel');
    expect(separators()[0].getAttribute('aria-label')).toBe('Breedte');
    expect(separators()[0].getAttribute('aria-valuetext')).toBe('260 px');
  });
});
