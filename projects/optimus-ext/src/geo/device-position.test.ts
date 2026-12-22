import { canLocateDevice, deviceFixOf, deviceProblemOf, locateDevice, watchDevice } from './device-position';

const reading = (extra: Partial<GeolocationCoordinates> = {}) =>
  ({ coords: { longitude: 4.9, latitude: 52.3, accuracy: 12, heading: null, speed: Number.NaN, altitude: null, altitudeAccuracy: null, ...extra }, timestamp: 1000 }) as GeolocationPosition;

describe('device position', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('turns a reading into a fix, with nothing for what the device does not know', () => {
    expect(deviceFixOf(reading())).toEqual({ position: [4.9, 52.3], accuracy: 12, heading: null, speed: null, time: 1000 });
    expect(deviceFixOf(reading({ heading: 90, speed: 3 }))).toMatchObject({ heading: 90, speed: 3 });
  });

  it('names what went wrong by a short code', () => {
    expect(deviceProblemOf({ code: 1 })).toBe('denied');
    expect(deviceProblemOf({ code: 2 })).toBe('unavailable');
    expect(deviceProblemOf({ code: 3 })).toBe('timeout');
    expect(deviceProblemOf(undefined)).toBe('unavailable');
  });

  it('asks once, and reports a refusal', async () => {
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (ok: PositionCallback) => ok(reading()) } });
    expect(canLocateDevice()).toBe(true);
    await expect(locateDevice()).resolves.toMatchObject({ position: [4.9, 52.3] });
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: (_: PositionCallback, fail: PositionErrorCallback) => fail({ code: 1 } as GeolocationPositionError) } });
    await expect(locateDevice()).rejects.toBe('denied');
  });

  it('watches until stopped, and says when there is nothing to watch', () => {
    const cleared: number[] = [];
    let report: PositionCallback = () => undefined;
    vi.stubGlobal('navigator', { geolocation: { watchPosition: (ok: PositionCallback) => ((report = ok), 7), clearWatch: (id: number) => cleared.push(id) } });
    const fixes: unknown[] = [];
    const stop = watchDevice((fix) => fixes.push(fix), () => undefined);
    report(reading());
    stop();
    expect(fixes).toHaveLength(1);
    expect(cleared).toEqual([7]);

    vi.stubGlobal('navigator', {});
    const problems: string[] = [];
    watchDevice(() => undefined, (problem) => problems.push(problem));
    expect(problems).toEqual(['unsupported']);
  });
});
