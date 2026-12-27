// Local wall-clock time, expressed as if it were UTC, so that hour arithmetic is simple.
const fmts = {};
export function wall(ms, tz) {
  const f = fmts[tz] ??= new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(ms).map(x => [x.type, x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
}
