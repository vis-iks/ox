import { PhotosPage } from '../templates/photos';
import { Albums } from '../templates/photos/albums';
import { chaptersOf, moveBefore, placeIn } from '../templates/photos/chapters';
import { LEAST, fitted, flipFrame, pull, turnFrame } from '../templates/photos/crop';
import { makePhotos } from '../templates/photos/data';
import { Desk } from '../templates/photos/desk';
import { Finder, fits } from '../templates/photos/finder';
import { BIN_DAYS, Library, tileOf } from '../templates/photos/library';
import { Links, isOver } from '../templates/photos/links';
import { memoriesOf } from '../templates/photos/memories';
import type { Entry, Page, Photo } from '../templates/photos/model';
import { distance, heapsOf } from '../templates/photos/near';
import { People } from '../templates/photos/people';
import { Picked } from '../templates/photos/picked';
import { blurredOf, twinsOf } from '../templates/photos/tidying';
import { type Known, understand, without } from '../templates/photos/understand';
import { Uploads, isPicture, printOf } from '../templates/photos/uploads';
import { Vault } from '../templates/photos/vault';
import { addDays, dayStart, size } from '../templates/photos/words';
import { dropFiles, openPage } from '../testing/page';

async function open(page: Page = 'photos') {
  const own = await openPage(PhotosPage);
  const { injector } = own.fixture.debugElement;
  const stores = { desk: injector.get(Desk), library: injector.get(Library), albums: injector.get(Albums), people: injector.get(People), finder: injector.get(Finder), links: injector.get(Links), picked: injector.get(Picked), uploads: injector.get(Uploads), vault: injector.get(Vault) };
  const { desk, library } = stores;
  const stable = () => own.fixture.whenStable();
  const go = async (next: Page) => { desk.show(next); await stable(); };
  const type = async (selector: string, text: string) => {
    const field = document.querySelector<HTMLInputElement>(selector)!;
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await stable();
  };
  const key = async (name: string, on: Element = document.body) => { on.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); await stable(); };
  const undo = async () => { await stable(); expect(desk.message()?.action?.label).toBe('Undo'); await own.press('Undo'); };
  /** A button of the dialog that is open. */
  const answer = async (text: string) => { [...document.querySelectorAll<HTMLElement>('[role=dialog] button, [role=alertdialog] button')].find((button) => button.textContent!.trim() === text)!.click(); await stable(); };
  const heading = () => own.host.querySelector('main h2, main h1')?.textContent?.trim() ?? '';
  /** A few photos of your own that are in no stack. */
  const some = (many: number): readonly Photo[] => library.timeline().filter(({ owner, stack }) => owner === 'me' && !stack).slice(0, many);
  if (page !== 'photos') await go(page);
  return { ...own, ...stores, stable, go, type, key, undo, answer, heading, some };
}
const ids = (photos: readonly Photo[]): readonly string[] => photos.map(({ id }) => id);

/** A photo with only what a rule looks at. */
const photo = (id: string, how: Partial<Photo> = {}): Photo => ({ id, kind: 'photo', width: 4000, height: 3000, at: new Date(2024, 5, 1), name: `${id}.jpg`, bytes: 1e6, people: [], things: [], about: '', favourite: false, archived: false, locked: false, owner: 'me', seconds: 0, sharp: 1, print: id, added: new Date(2024, 5, 1), ...how });
const on = (day: number): Date => new Date(2024, 5, day);

describe('photos template', () => {
  afterEach(() => vi.useRealTimers());

  describe('a search in words', () => {
    const known: Known = { people: [{ id: 'fenna', name: 'Fenna' }, { id: 'greet', name: 'Greet Hoekstra' }], places: ['Lisbon', 'Netherlands', 'Grote Markt'], things: ['beach', 'dog', 'tree', 'christmas tree', 'bicycle'], cameras: ['Kestrel X4'] };
    const now = new Date(2026, 11, 24);
    const read = (text: string) => understand(text, known, now).map(({ kind, label }) => `${kind} ${label}`);

    it('finds people, places, things, dates and cameras between the small words', () => {
      expect(read('Fenna at the beach in Lisbon, June 2023')).toEqual(['person Fenna', 'thing Beach', 'place Lisbon', 'time June 2023']);
      expect(read('kestrel grote markt')).toEqual(['camera Kestrel X4', 'place Grote Markt']);
      expect(read('greet’s bikes')).toEqual(['person Greet Hoekstra', 'thing Bicycle']);
    });
    it('takes the longest name first', () => {
      expect(read('christmas tree')).toEqual(['thing Christmas tree']);
      expect(read('christmas 2023')).toEqual(['time Christmas 2023']);
    });
    it('knows which summer the last one was', () => {
      const when = (text: string, day: Date) => understand(text, known, day)[0].when!;
      expect(when('last summer', now)(new Date(2026, 6, 10))).toBe(true);
      expect(when('last summer', new Date(2026, 6, 10))(new Date(2025, 6, 10))).toBe(true);
      expect(when('last summer', new Date(2026, 6, 10))(new Date(2026, 6, 1))).toBe(false);
      expect(when('winter 2024', now)(new Date(2025, 0, 10))).toBe(true);
      expect(when('winter 2024', now)(new Date(2024, 0, 10))).toBe(false);
    });
    it('keeps a word it does not know, and takes one clue out again', () => {
      const clues = understand('dog zebra', known, now);
      expect(clues.map(({ kind }) => kind)).toEqual(['thing', 'text']);
      expect(without('dog zebra', clues[0])).toBe('zebra');
      expect(without('dogs in the  dog house', understand('dog', known, now)[0])).toBe('dogs in the house');
    });
    it('wants two people together, but one of two places', () => {
      const spot = (town: string) => ({ name: town, town, country: 'Portugal', lat: 0, lng: 0 });
      const clue = (kind: 'person' | 'place', value: string) => ({ kind, value, label: value, words: value });
      const own = photo('a', { people: ['fenna', 'greet'], spot: spot('Lisbon') });
      expect(fits(own, [clue('person', 'fenna'), clue('person', 'greet')])).toBe(true);
      expect(fits(own, [clue('person', 'fenna'), clue('person', 'otis')])).toBe(false);
      expect(fits(own, [clue('place', 'Lisbon'), clue('place', 'Porto')])).toBe(true);
    });
  });

  describe('cropping', () => {
    const all = { x: 0, y: 0, w: 1, h: 1 };
    it('pulls a corner and stays inside the picture', () => {
      expect(pull(all, 'nw', 0.2, 0.1)).toEqual({ x: 0.2, y: 0.1, w: 0.8, h: 0.9 });
      expect(pull(all, 'nw', -0.5, -0.5)).toEqual(all);
      expect(pull(all, 'e', -5, 0).w).toBeCloseTo(LEAST);
      expect(pull({ x: 0.5, y: 0.5, w: 0.5, h: 0.5 }, 'move', 1, -1)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 });
    });
    it('keeps a shape, and the corner across from the hand where it is', () => {
      const own = pull({ x: 0.2, y: 0.2, w: 0.6, h: 0.6 }, 'se', -0.3, 0, 1);
      expect(own.x).toBeCloseTo(0.2);
      expect(own.w).toBeCloseTo(0.3);
      expect(own.h).toBeCloseTo(0.3);
      const big = pull({ x: 0.2, y: 0.2, w: 0.3, h: 0.3 }, 'se', 5, 5, 2);
      expect(big.w).toBeCloseTo(0.8);
      expect(big.h).toBeCloseTo(0.4);
    });
    it('makes the largest frame of a shape', () => {
      expect(fitted(all, 0.5)).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 });
      expect(fitted({ x: 0.8, y: 0, w: 0.2, h: 1 }, 0.5).x).toBe(0.5);
    });
    it('turns and flips the frame with the picture', () => {
      const own = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
      const round = [1, 2, 3, 4].reduce(turnFrame, own);
      (['x', 'y', 'w', 'h'] as const).forEach((side) => expect(round[side]).toBeCloseTo(own[side]));
      expect(flipFrame(flipFrame(own)).x).toBeCloseTo(0.1);
    });
  });

  describe('the order in an album', () => {
    const photos = new Map([['a', 1], ['b', 5], ['c', 9]].map(([id, day]) => [id as string, photo(id as string, { at: on(day as number) })]));
    const find = (id: string) => photos.get(id);
    const entry = (own: string): Entry => ({ id: `e-${own}`, photo: own });
    const text: Entry = { id: 't', text: 'The second week' };

    it('moves a text with the photos behind it when the newest comes first', () => {
      const entries = [entry('a'), text, entry('b'), entry('c')];
      expect(chaptersOf({ entries, order: 'oldest' }, find).map((own) => ids(own.photos).join(''))).toEqual(['a', 'bc']);
      const back = chaptersOf({ entries, order: 'newest' }, find);
      expect(back.map((own) => ids(own.photos).join(''))).toEqual(['cb', 'a']);
      expect(back[0].text?.text).toBe('The second week');
    });
    it('puts a photo in the chapter of its day, and never twice', () => {
      const entries = [text, entry('a'), entry('c')];
      const more = placeIn({ entries, order: 'oldest' }, [photos.get('b')!, photos.get('a')!], find, ({ id }) => `e-${id}`);
      expect(more.map(({ id }) => id)).toEqual(['t', 'e-a', 'e-b', 'e-c']);
    });
    it('moves a few before another one, in the order they had', () => {
      const entries = [entry('a'), entry('b'), entry('c'), text];
      expect(moveBefore(entries, ['e-c', 'e-b'], 'e-a').map(({ id }) => id)).toEqual(['e-b', 'e-c', 'e-a', 't']);
      expect(moveBefore(entries, ['e-a'], null).at(-1)!.id).toBe('e-a');
    });
  });

  describe('on the map', () => {
    const at = (id: string, lat: number, lng: number) => photo(id, { spot: { name: id, town: id, country: 'Netherlands', lat, lng } });
    it('takes photos together from far, and apart from close by', () => {
      const own = [at('a', 52.38, 4.63), at('b', 52.38, 4.63), at('c', 52.4, 4.6), at('far', 38.7, -9.1), photo('nowhere')];
      expect(heapsOf(own, 4).map(({ photos }) => photos.length)).toEqual([3, 1]);
      expect(heapsOf(own, 15).map(({ photos }) => photos.length)).toEqual([2, 1, 1]);
    });
    it('knows how far it is from Haarlem to Amsterdam', () => {
      expect(distance({ lat: 52.3812, lng: 4.6368 }, { lat: 52.3791, lng: 4.9003 })).toBeCloseTo(17.9, 0);
    });
  });

  describe('tidying up', () => {
    it('keeps the best of the same: the one from the camera, then the largest', () => {
      const shot = { camera: 'Aster 5', lens: 'Wide', focal: 26, aperture: 1.8, speed: 100, iso: 100 };
      const own = twinsOf([photo('small', { print: 'x', width: 800, height: 600 }), photo('sent', { print: 'x' }), photo('camera', { print: 'x', shot }), photo('other')]);
      expect(own.map(({ photos }) => ids(photos))).toEqual([['camera', 'sent', 'small']]);
    });
    it('finds photos that are not sharp, and leaves videos alone', () => {
      expect(ids(blurredOf([photo('a', { sharp: 0.1 }), photo('b', { sharp: 0.1, kind: 'video' }), photo('c')]))).toEqual(['a']);
    });
    it('writes sizes as people read them', () => {
      expect([size(4_120), size(2_400_000), size(95e9)]).toEqual(['4.1 KB', '2.4 MB', '95 GB']);
    });
  });

  describe('files', () => {
    it('gives the same number to the same file only', () => {
      const bytes = (text: string) => new TextEncoder().encode(text);
      expect(printOf(bytes('one'))).toBe(printOf(bytes('one')));
      expect(printOf(bytes('one'))).not.toBe(printOf(bytes('eno')));
    });
    it('takes pictures and videos, also when the browser does not know the kind', () => {
      expect([{ type: 'image/png', name: 'a' }, { type: '', name: 'B.JPG' }, { type: 'text/plain', name: 'notes.txt' }].map(isPicture)).toEqual([true, true, false]);
    });
  });

  describe('the photos themselves', () => {
    const photos = makePhotos();
    it('are thousands, over years, each with its own id, and none from tomorrow', () => {
      expect(photos.length).toBeGreaterThan(3000);
      expect(new Set(ids(photos)).size).toBe(photos.length);
      expect(new Set(photos.map(({ at }) => at.getFullYear())).size).toBeGreaterThan(5);
      expect(photos.every(({ at }) => at < addDays(dayStart(new Date()), 1))).toBe(true);
    });
    it('have only photos in a stack', () => {
      expect(photos.filter(({ stack, kind }) => stack && kind !== 'photo')).toEqual([]);
    });
    it('bring back these days in earlier years', () => {
      const now = new Date(2026, 5, 4);
      const years = [2025, 2024].flatMap((year) => [1, 2, 3, 4, 5].map((day) => photo(`${year}-${day}`, { at: new Date(year, 5, day) }))).reverse();
      const own = memoriesOf(years, [], [], now);
      expect(own.map(({ title }) => title)).toEqual(['1 year ago', '2 years ago']);
      expect(own[0].photos).toHaveLength(5);
    });
  });

  it('counts the last day of a link until midnight', () => {
    const until = new Date(2026, 4, 10, 9);
    expect(isOver({ until }, new Date(2026, 4, 10, 23, 59))).toBe(false);
    expect(isOver({ until }, new Date(2026, 4, 11, 0, 0))).toBe(true);
    expect(isOver({ until: undefined })).toBe(false);
  });

  describe('the library', () => {
    it('puts a whole stack in the bin, and back with undo', async () => {
      const { library, undo } = await open();
      const top = library.timeline().find(({ stack, owner }) => stack && owner === 'me')!;
      const all = library.stacks().get(top.stack!)!.length;
      const before = library.live().length;
      library.toBin([top.id]);
      expect(library.live()).toHaveLength(before - all);
      expect(library.left(library.bin()[0])).toBe(BIN_DAYS);
      await undo();
      expect(library.live()).toHaveLength(before);
    });
    it('moves the others with the first when the date changes', async () => {
      const { library, some, undo } = await open();
      const [late, early] = some(2);
      const apart = late.at.getTime() - early.at.getTime();
      library.setDate([late.id, early.id], new Date(2020, 0, 1, 12));
      expect(library.photo(early.id)!.at).toEqual(new Date(2020, 0, 1, 12));
      expect(library.photo(late.id)!.at.getTime() - library.photo(early.id)!.at.getTime()).toBe(apart);
      const times = library.photos().map(({ at }) => at.getTime());
      expect(times).toEqual([...times].sort((a, b) => b - a));
      await undo();
      expect(library.photo(early.id)!.at).toEqual(early.at);
    });
    it('shows an edit in the new shape and keeps the original', async () => {
      const { library, some, undo } = await open();
      const [own] = some(1);
      library.edit(own.id, { light: 0, contrast: 0, bright: 0, shadows: 0, warmth: 0, tint: 0, colour: 0, edges: 0, turns: 1, flip: false, lean: 0, frame: { x: 0, y: 0, w: 1, h: 1 }, look: '' });
      const edited = library.photo(own.id)!;
      expect([edited.width, edited.height]).toEqual([own.width, own.height]);
      expect(tileOf(edited).width / tileOf(edited).height).toBeCloseTo(own.height / own.width);
      await undo();
      expect(library.photo(own.id)!.edit).toBeUndefined();
    });
    it('leaves what a partner took as it is, and can take it out of the timeline', async () => {
      const { library, picked, desk, some, stable } = await open();
      const theirs = library.timeline().find(({ owner }) => owner === 'jonas')!;
      picked.ids.set([theirs.id, some(1)[0].id]);
      picked.with((own) => library.toArchive(own, true));
      expect(library.photo(theirs.id)!.archived).toBe(false);
      expect(desk.message()!.text).toContain('1 of somebody else stayed');
      library.partner.set(false);
      await stable();
      expect(library.timeline().some(({ owner }) => owner === 'jonas')).toBe(false);
    });
    it('keeps one of the same, also in the album that had the other', async () => {
      const { library, albums, some, undo } = await open();
      const [best, other] = some(2);
      const album = albums.create('Test', [other.id]);
      albums.keepOne([{ keep: best.id, all: [best.id, other.id] }]);
      expect(ids(albums.photosOf(albums.album(album)!))).toEqual([best.id]);
      expect(library.photo(other.id)!.binned).toBeDefined();
      await undo();
      expect(ids(albums.photosOf(albums.album(album)!))).toEqual([other.id]);
    });
    it('makes one person of two, with the photos of both', async () => {
      const { people, undo } = await open();
      const [one, two] = [people.named()[0], people.nameless()[0]];
      people.merge(one.person.id, [two.person.id]);
      expect(people.person(two.person.id)).toBeUndefined();
      expect(people.photosOf(one.person.id).length).toBeGreaterThanOrEqual(one.photos.length);
      expect(ids(people.photosOf(one.person.id))).toEqual(expect.arrayContaining([...ids(two.photos)]));
      await undo();
      expect(people.photosOf(two.person.id)).toHaveLength(two.photos.length);
    });
  });

  describe('the page', () => {
    it('opens every page without an error', async () => {
      const { go, host } = await open();
      const error = vi.spyOn(console, 'error');
      for (const page of ['search', 'map', 'people', 'albums', 'sharing', 'favourites', 'archive', 'locked', 'bin', 'tidy', 'photos'] as const) {
        await go(page);
        expect(host.querySelector('main')!.textContent!.trim().length, page).toBeGreaterThan(0);
      }
      expect(error).not.toHaveBeenCalled();
    }, 30_000);
    it('goes to a page with g and a letter, also while photos are picked', async () => {
      const { desk, picked, key, some } = await open();
      picked.ids.set(ids(some(2)));
      await key('g');
      await key('a');
      expect(desk.place().page).toBe('albums');
      expect(picked.ids()).toEqual([]);
    });
    it('makes photos favourites from the bar', async () => {
      const { library, picked, some, stable, press } = await open();
      const own = some(12).filter(({ favourite }) => !favourite).slice(0, 2);
      picked.ids.set(ids(own));
      await stable();
      await press('Add to favourites');
      expect(own.every(({ id }) => library.photo(id)!.favourite)).toBe(true);
      expect(picked.ids()).toEqual([]);
    });
    it('opens the locked folder with the code only, and locks it when you leave', async () => {
      const { vault, go, host } = await open('locked');
      expect(host.querySelector('ox-photos-grid')).toBeNull();
      expect(vault.try('0000')).toBe(false);
      expect(vault.try('2580')).toBe(true);
      await go('locked');
      expect(host.querySelector('main ox-photos-grid')).not.toBeNull();
      await go('photos');
      expect(vault.open()).toBe(false);
    });
    it('searches, and takes a clue out again', async () => {
      const { finder, stable, host } = await open();
      finder.search('Fenna beach');
      await stable();
      expect(finder.clues().map(({ kind }) => kind)).toEqual(['person', 'thing']);
      const both = finder.found().length;
      expect(both).toBeGreaterThan(0);
      expect(host.querySelector('ox-photos-search')!.textContent).toContain('Fenna');
      finder.search(without(finder.words(), finder.clues()[1]));
      expect(finder.found().length).toBeGreaterThan(both);
    });
    it('goes from photo to photo in the viewer, and on to the next after deleting', async () => {
      const { desk, library, key, some, stable } = await open();
      const own = ids(some(4));
      desk.view(own, own[0]);
      await stable();
      await key('ArrowRight');
      expect(desk.viewing()!.id).toBe(own[1]);
      await key('Delete');
      expect(library.photo(own[1])!.binned).toBeDefined();
      expect(desk.viewing()!.id).toBe(own[2]);
      await key('Escape');
      expect(desk.viewing()).toBeNull();
    });
    it('gives the keyboard back to what opened a dialog', async () => {
      const { desk, host, stable } = await open('albums');
      const button = [...host.querySelectorAll<HTMLElement>('main button')].find((own) => own.textContent!.trim() === 'New album')!;
      button.focus();
      button.click();
      await stable();
      await vi.waitFor(() => expect(document.activeElement?.closest('.p-dialog')).toBeTruthy());
      desk.collecting.set(null);
      await stable();
      await vi.waitFor(() => expect(document.activeElement).toBe(button), { timeout: 3000 });
    });
    it('closes a slideshow with Escape, also after a click beside the buttons', async () => {
      const { desk, host, some, stable } = await open();
      desk.playing.set({ id: 'show', title: 'Test', about: '', photos: ids(some(3)) });
      await stable();
      const show = host.querySelector<HTMLElement>('ox-photos-player [role=dialog]')!;
      (document.activeElement as HTMLElement).blur();
      await vi.waitFor(() => expect(document.activeElement).toBe(show));
      show.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await stable();
      expect(desk.playing()).toBeNull();
    });
    it('shows a birthday on the day of the cake', async () => {
      const { people } = await open();
      const own = people.person('otis')!;
      const cakes = people.photosOf('otis').filter(({ sketch, people: who }) => sketch?.scene === 'birthday' && who[0] === 'otis').map(({ at }) => `${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`);
      expect(cakes).toContain(own.born!.slice(5));
    });
    it('names a face, and offers to make one of two with the same name', async () => {
      const { desk, people, stable, type, answer } = await open('people');
      const face = people.nameless()[0].person.id;
      const somebody = people.named().find(({ person }) => person.name)!.person;
      desk.naming.set(face);
      await stable();
      await type('#photos-person-name', somebody.name);
      expect(document.querySelector('[role=dialog]')!.textContent).toContain(`There is a ${somebody.name} already`);
      await answer('Same person');
      expect(people.person(face)).toBeUndefined();
      expect(people.person(somebody.id)!.faces).toContain(face);
    });
    it('asks for the password of a link, and shows its photos after', async () => {
      const { desk, links, host, stable, type } = await open('sharing');
      const own = links.all().find(({ password }) => password)!;
      desk.go({ page: 'sharing', link: own.id });
      await stable();
      const visitor = host.querySelector('ox-photos-visitor')!;
      expect(visitor.querySelector('ox-photos-grid')).toBeNull();
      await type('#photos-visit', own.password);
      visitor.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await stable();
      expect(visitor.querySelector('ox-photos-grid')).not.toBeNull();
    });
    it('adds files one after the other, and says which were there already', async () => {
      const { uploads, library } = await open();
      const before = library.photos().length;
      uploads.addExamples();
      await vi.waitFor(() => expect(uploads.busy()).toBe(0), { timeout: 8000, interval: 100 });
      expect(uploads.all().map(({ state }) => state).sort()).toEqual(['done', 'done', 'done', 'done', 'done', 'double', 'refused']);
      expect(library.photos()).toHaveLength(before + 5);
    }, 15_000);
  });

  it('takes files that are dropped anywhere, into the album that is open', async () => {
    const { uploads, albums, desk, library, stable } = await open();
    const picture = await new Promise<Blob>((done) => Object.assign(document.createElement('canvas'), { width: 40, height: 30 }).toBlob((own) => done(own!), 'image/png'));
    const album = albums.mine().find((own) => albums.mayAdd(own))!;
    desk.place.set({ page: 'albums', album: album.id });
    await stable();
    const [before, inside] = [library.photos().length, albums.photosOf(album).length];
    dropFiles('.page', new File([picture], 'square.png', { type: 'image/png' }), new File(['x'], 'list.txt', { type: 'text/plain' }));
    await vi.waitFor(() => expect(uploads.busy()).toBe(0), { timeout: 8000, interval: 100 });
    expect(uploads.all().map(({ state }) => state).sort()).toEqual(['done', 'refused']);
    expect(library.photos().length).toBe(before + 1);
    expect(albums.photosOf(albums.album(album.id)!).length).toBe(inside + 1);
  }, 15_000);
});
