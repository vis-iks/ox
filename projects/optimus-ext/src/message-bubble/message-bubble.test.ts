import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OxMessageBubble } from './message-bubble';

@Component({
  imports: [OxMessageBubble],
  template: `
    <div style="width: 600px">
      <ox-message-bubble id="first" text="Hello" author="Ada" meta="10:05" [last]="false"><b oxBubbleAvatar>A</b></ox-message-bubble>
      <ox-message-bubble id="next" text="Second" author="Ada" [first]="false"><b oxBubbleAvatar>A</b></ox-message-bubble>
      <ox-message-bubble id="own" mine author="Me" meta="10:06">
        <em>Marked up</em>
        <button type="button" oxBubbleActions>Reply</button>
        <i oxBubbleFooter>under</i>
      </ox-message-bubble>
      <ox-message-bubble id="gone" text="Removed" variant="outlined" [pt]="{ root: { 'data-x': 'y' } }" />
    </div>
  `,
})
class Host {}

describe('OxMessageBubble', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, find: (id: string, part = '') => host.querySelector<HTMLElement>(`#${id}${part ? ` .ox-message-bubble-${part}` : ''}`)! };
  }

  it('shows the author and the avatar at the start of a run, and keeps the room of the avatar after it', async () => {
    const { fixture, find } = await render();
    expect(find('first', 'author').textContent).toBe('Ada');
    expect(find('next', 'author')).toBeNull();
    expect(getComputedStyle(find('next', 'avatar')).visibility).toBe('hidden');
    expect(find('next', 'box').getBoundingClientRect().left).toBe(find('first', 'box').getBoundingClientRect().left);
    expect(getComputedStyle(find('first', 'box')).borderBottomLeftRadius).not.toBe(getComputedStyle(find('first', 'box')).borderTopLeftRadius);
    fixture.destroy();
  });

  it('puts the own message on the right, with your content, actions and footer and without a name', async () => {
    const { fixture, find } = await render();
    expect(find('own').getBoundingClientRect().right).toBeCloseTo(find('own').parentElement!.getBoundingClientRect().right, 0);
    expect(find('own', 'author')).toBeNull();
    expect(find('own', 'box').textContent).toContain('Marked up');
    expect(find('own', 'meta').textContent).toBe('10:06');
    expect(find('own', 'actions').textContent).toBe('Reply');
    expect(find('own', 'footer').textContent).toBe('under');
    expect(getComputedStyle(find('own', 'avatar')).display).toBe('none');
    fixture.destroy();
  });

  it('shows the actions while the keyboard is in the message', async () => {
    const { fixture, find } = await render();
    expect(getComputedStyle(find('own', 'actions')).pointerEvents).toBe('none');
    find('own', 'actions').querySelector('button')!.focus();
    expect(getComputedStyle(find('own', 'actions')).pointerEvents).toBe('auto');
    fixture.destroy();
  });

  it('draws a removed message as an outline', async () => {
    const { fixture, find } = await render();
    expect(find('gone').getAttribute('data-x')).toBe('y');
    expect(getComputedStyle(find('gone', 'box')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    fixture.destroy();
  });
});
