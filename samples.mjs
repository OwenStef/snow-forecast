// Made-up forecasts for the tests, so that no test needs the network or today's weather.
import { REGIONS, summary } from './engine.mjs';
export const day = (n, tz = 'America/Los_Angeles', now = Date.now()) => new Date(Date.parse(new Date(now).toLocaleDateString('en-CA', { timeZone: tz }) + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
const list = f => Array.from({ length: 30 }, (_, i) => f(i));
// Ski area number n of a region gets n + 1 inches a day at mid-mountain. `first` is the day it starts, counted from today.
export function region(id, { first = 0, snow = n => n + 1, made } = {}) {
  const g = REGIONS.find(x => x.id === id), at = k => n => list(() => snow(n) / 2 * k);
  const heights = n => ({ base: at(.5)(n), mid: at(1)(n), summit: at(2)(n) });
  return { region: id, weighted: false, every: 3, touring: g.touring, name: g.name, tz: g.tz, made: made ?? new Date(Date.now() + first * 864e5 - 36e5).toISOString(), start: day(first, g.tz),
    models: [{ id: 'a', name: 'Model A' }, { id: 'b', name: 'Model B' }], sources: [{ id: 'a', name: 'Model A', by: 'Test', url: 'https://example.com/', ok: true }], alerts: [], discussions: [], avalanche: [], stations: {}, past: [],
    resorts: g.resorts.map((r, n) => ({ ...r, station: null, nws: null, average: heights(n), models: { a: heights(n), b: heights(n) },
      wx: { liquid: list(() => .1), lo: list(() => 20), hi: list(() => 30), wind: list(() => 10), gust: list(() => 20), level: list(() => 3000) } })) };
}
export const index = (options = {}) => REGIONS.map(g => summary(g, region(g.id, options)));
export const area = (id, name) => REGIONS.find(g => g.id === id).resorts.find(r => r.name === name);
