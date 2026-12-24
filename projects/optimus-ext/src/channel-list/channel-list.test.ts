import { TestBed } from '@angular/core/testing';
import { OxChannelList } from './channel-list';
import { type ChannelGroup, moveChannel, shownChannels, unreadIn } from './channel-list-model';

const TEAM: ChannelGroup = {
  id: 'team',
  label: 'Team',
  channels: [{ id: 'general', name: 'general' }, { id: 'design', name: 'design', unread: true, mentions: 2 }, { id: 'news', name: 'news', unread: true }, { id: 'random', name: 'random', unread: true, muted: true }],
};

describe('the model of the channel list', () => {
  it('lets a muted channel ask for attention only when the viewer is named', () => {
    expect(TEAM.channels.map(unreadIn)).toEqual([false, true, true, false]);
    expect(unreadIn({ id: 'x', name: 'x', muted: true, mentions: 1 })).toBe(true);
  });
  it('keeps the open channel and what is new in a folded group', () => {
    expect(shownChannels(TEAM, true, 'general').map(({ id }) => id)).toEqual(['general', 'design', 'news']);
    expect(shownChannels(TEAM, false, null)).toBe(TEAM.channels);
  });
});

describe('OxChannelList', () => {
  function render() {
    const fixture = TestBed.createComponent(OxChannelList);
    fixture.componentRef.setInput('groups', [TEAM, { id: 'loose', channels: [{ id: 'saved', name: 'Saved' }] }]);
    fixture.componentRef.setInput('selectedId', 'general');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, rows: () => [...host.querySelectorAll<HTMLElement>('.ox-channel-list-channel')] };
  }

  it('says in words what is new, and which is open', () => {
    const { host, rows } = render();
    expect(host.getAttribute('aria-label')).toBe('Channels');
    expect(rows().map((row) => row.getAttribute('aria-label'))).toEqual(['general', 'design, 2 mentions', 'news, unread', 'random, muted', 'Saved']);
    expect(rows().map((row) => row.getAttribute('aria-current'))).toEqual(['true', null, null, null, null]);
    expect(host.querySelectorAll('.ox-channel-list-dot')).toHaveLength(1);
  });

  it('opens a channel and folds a group with a heading', () => {
    const { fixture, host, rows } = render();
    rows()[2].click();
    expect(fixture.componentInstance.selectedId()).toBe('news');
    const headings = host.querySelectorAll<HTMLElement>('.ox-channel-list-heading');
    expect(headings).toHaveLength(1);
    headings[0].click();
    fixture.detectChanges();
    expect(headings[0].getAttribute('aria-expanded')).toBe('false');
    expect(rows()).toHaveLength(3);
    expect(fixture.componentInstance.folded()).toEqual(['team']);
  });

  it('moves a channel within its group and to another', () => {
    const groups = [TEAM, { id: 'loose', channels: [{ id: 'saved', name: 'Saved' }] }];
    const ids = (after: readonly ChannelGroup[]) => after.map((group) => group.channels.map((channel) => channel.id));
    expect(ids(moveChannel(groups, { channelId: 'general', groupId: 'team', index: 1 }))[0].slice(0, 2)).toEqual(['design', 'general']);
    expect(ids(moveChannel(groups, { channelId: 'news', groupId: 'loose', index: 0 }))).toEqual([['general', 'design', 'random'], ['news', 'saved']]);
    expect(moveChannel(groups, { channelId: 'gone', groupId: 'loose', index: 0 })).toBe(groups);
  });
});
