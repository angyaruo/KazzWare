import { expect, test } from 'bun:test';
import { DEFAULTS, replaceRange, settings, slopHits, uniqueRange, textareaRange, textareaOffset } from '../src/shared';
test('literal phrases escape regex syntax and honor Unicode word boundaries', () => {
  expect(slopHits('orbs Orbs sorbs orbsé (a+b) a+b', ['orbs', 'a+b'], true)).toEqual([{ phrase: 'orbs', count: 2 }, { phrase: 'a+b', count: 2 }]);
  expect(slopHits('orbsé', ['orbs'], false)[0].count).toBe(1);
});
test('range editing preserves exact source bytes outside UTF-16 offsets', () => {
  expect(replaceRange('🌑 **old**\r\nend', { start: 5, end: 8 }, 'new')).toBe('🌑 **new**\r\nend');
  expect(() => replaceRange('🌑', { start: 1, end: 2 }, 'x')).toThrow('Unicode');
  expect(() => replaceRange('abc', { start: 2, end: 1 }, '')).toThrow();
  expect(uniqueRange('repeat repeat', 'repeat')).toBeUndefined(); expect(uniqueRange('a **word**', 'word')).toEqual({ start: 4, end: 8 });
});
test('settings enforce bounded lists, intervals, and format', () => {
  expect(() => settings({ ...DEFAULTS, interval: 0 })).toThrow(); expect(() => settings({ ...DEFAULTS, slop: [''] })).toThrow();
  expect(settings({ ...DEFAULTS, slop: ['a', 'a'] }).slop).toEqual(['a']);
  for (const [key, value] of [['commentaryDuration', 1], ['commentaryWidth', 401], ['commentaryInterval', 0], ['commentaryInterval', 51], ['twitchInterval', 4], ['twitchInterval', 301], ['twitchWidth', 200], ['twitchHeight', 600], ['twitchMood', 'bogus'], ['mobilePeek', 'yes']]) expect(() => settings({ ...DEFAULTS, [key]: value })).toThrow();
  expect(settings({ ...DEFAULTS, commentaryDuration: 0 }).commentaryDuration).toBe(0);
  expect(settings({ ...DEFAULTS, twitchEnabled: true, twitchInterval: 25, twitchMood: 'shippers' })).toMatchObject({ twitchEnabled: true, twitchInterval: 25, twitchMood: 'shippers' });
});
test('textarea normalized newlines map back to original source offsets', () => {
  const source = '🌑\r\nfirst\rsecond\r\nlast';
  const displayed = source.replace(/\r\n?/g, '\n'); const start = displayed.indexOf('second');
  const range = textareaRange(source, start, start + 6);
  expect(source.slice(range.start, range.end)).toBe('second');
  expect(replaceRange(source, range, 'changed')).toBe('🌑\r\nfirst\rchanged\r\nlast');
  expect(textareaOffset(source, range.start)).toBe(start);
});


test('widget style validation preserves the legacy mobile preference and permits both poses on any device', () => {
  for (const widgetStyle of ['auto', 'peeking', 'floating'] as const) expect(settings({ ...DEFAULTS, widgetStyle }).widgetStyle).toBe(widgetStyle);
  expect(() => settings({ ...DEFAULTS, widgetStyle: 'broken' })).toThrow('widget style');
  const { widgetStyle, ...legacy } = DEFAULTS;
  expect(settings({ ...legacy, mobilePeek: false }).widgetStyle).toBe('floating');
  expect(settings({ ...legacy, mobilePeek: true }).widgetStyle).toBe('auto');
});

test('theme, widgetMode, gallery formats fic/video, and toy toggles validate cleanly', () => {
  for (const theme of ['coral', 'violet', 'ice', 'amber'] as const) expect(settings({ ...DEFAULTS, theme }).theme).toBe(theme);
  expect(() => settings({ ...DEFAULTS, theme: 'neon' })).toThrow('theme');
  for (const format of ['fic', 'video'] as const) expect(settings({ ...DEFAULTS, format }).format).toBe(format);
  for (const widgetMode of ['mascot', 'twitch', 'phone', 'ost', 'rpg'] as const) {
    const res = settings({ ...DEFAULTS, widgetMode, twitchEnabled: widgetMode === 'twitch' });
    expect(res.widgetMode).toBe(widgetMode);
    expect(res.twitchEnabled).toBe(widgetMode === 'twitch');
  }
  expect(() => settings({ ...DEFAULTS, widgetMode: 'radio' })).toThrow('widget mode');
  expect(() => settings({ ...DEFAULTS, phoneInterval: 9 })).toThrow();
  expect(() => settings({ ...DEFAULTS, tickerEnabled: 'yes' })).toThrow();
  expect(() => settings({ ...DEFAULTS, workshopOnly: 'yes' })).toThrow();
  expect(settings({ ...DEFAULTS, workshopOnly: true }).workshopOnly).toBe(true);
  expect(settings({ ...DEFAULTS, twitchEnabled: true }).widgetMode).toBe('twitch');
});
