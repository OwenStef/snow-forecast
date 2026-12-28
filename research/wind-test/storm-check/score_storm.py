#!/usr/bin/env python3
"""Score the forecasts saved on December 27, 2026 against measured gusts. Needs only Python 3.9+ and internet
(mesonet.agron.iastate.edu and wcc.sc.egov.usda.gov).   python3 score_storm.py forecasts-dec28-30.csv"""
import csv, io, json, sys, time, urllib.error, urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

# id: (Iowa State network, time zone). Exposed stations first, then the Tahoe ones worth a look.
EXPOSED = {'HMDC1': 'CA_DCP', 'TADC1': 'CA_DCP', 'MMTC1': 'CA_DCP', 'CRII1': 'ID_DCP', 'FLEI1': 'ID_DCP', 'OHOI1': 'ID_DCP', 'PHYM8': 'MT_DCP',
           'PNTM8': 'MT_DCP', 'BHCU1': 'UT_RWIS', '0CO': 'CO_ASOS', 'C99': 'CO_ASOS', 'CCU': 'CO_ASOS', 'CPW': 'CO_ASOS'}
OTHER = {'784SNTL': 'SNOTEL', 'CD027': 'CA_RWIS', 'LVYN2': 'NV_DCP'}
TZ = {'CA': 'America/Los_Angeles', 'NV': 'America/Los_Angeles', 'SN': 'America/Los_Angeles', 'ID': 'America/Boise'}
IEM = 'https://mesonet.agron.iastate.edu/cgi-bin/request/'


def get(url):
    for wait in (3, 10, 30, 60, 0):  # Iowa State refuses quick repeats, so pause and try again
        try:
            time.sleep(1)
            with urllib.request.urlopen(url, timeout=90) as r:
                return r.read().decode()
        except urllib.error.HTTPError as e:
            if e.code != 429 or not wait:
                raise
            time.sleep(wait)


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def readings(i, net, a, b):
    """(UTC time, gust in mph) from a to b."""
    out = []
    if net == 'SNOTEL':  # hourly highest gust, stamped in Pacific standard time
        f = lambda t: (t - timedelta(hours=8)).strftime('%Y-%m-%d')
        j = json.loads(get(f'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?stationTriplets={i[:3]}:CA:SNTL&elements=WSPDX&duration=HOURLY&beginDate={f(a)}&endDate={f(b + timedelta(days=1))}'))
        for x in j[0]['data'][0]['values'] if j else []:
            if x.get('value') is not None:
                out.append((datetime.strptime(x['date'], '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc) + timedelta(hours=8), x['value']))
        return out
    s, e = a.strftime('%Y-%m-%dT%H:%MZ'), b.strftime('%Y-%m-%dT%H:%MZ')
    if net.endswith('DCP'):
        text = get(f'{IEM}hads.py?network={net}&stations={i}&sts={s}&ets={e}&what=dl&delim=comma')
    elif net.endswith('RWIS'):
        text = get(f'{IEM}rwis.py?network={net}&stations={i}&sts={s}&ets={e}&vars=sknt,gust&what=txt&tz=UTC')
    else:
        text = get(f'{IEM}asos.py?station={i}&data=sknt&data=gust&tz=Etc/UTC&format=onlycomma&missing=empty&report_type=3&report_type=4&year1={a.year}&month1={a.month}&day1={a.day}&year2={b.year}&month2={b.month}&day2={b.day + 0}')
    for r in csv.DictReader(io.StringIO(text)):
        t = r.get('utc_valid') or r.get('valid') or r.get('obtime')
        if not t:
            continue
        t = datetime.fromisoformat(t[:19].replace('T', ' ')).replace(tzinfo=timezone.utc)
        if net.endswith('DCP'):
            v = [num(x) for k, x in r.items() if k and k[:2] in ('UP', 'UG')]
            v, t = [x for x in v if x is not None], t - timedelta(minutes=1)  # highest gust of the hour that just ended
        else:
            v = [x * 1.15078 for x in (num(r.get('gust')), num(r.get('sknt')) if net.endswith('ASOS') else None) if x is not None]  # knots
        if v and 0 <= max(v) <= 120:
            out.append((t, max(v)))
    return out


def measured(i, net, day):
    """Highest gust 6 AM to 6 PM local time, or None when under 10 hours reported or the sensor looks frozen."""
    z = ZoneInfo(TZ.get(net[:2], 'America/Denver'))
    a = datetime.fromisoformat(f'{day} 06:00').replace(tzinfo=z).astimezone(timezone.utc)
    hours = {}
    for t, g in readings(i, net, a.replace(hour=0) - timedelta(days=1), a.replace(hour=0) + timedelta(days=3)):
        if net == 'SNOTEL':
            t -= timedelta(minutes=1)
        h = t.replace(minute=0, second=0)
        hours[h] = max(hours.get(h, 0), g)
    near = lambda h: [hours[k] for k in (h - timedelta(hours=1), h + timedelta(hours=1)) if k in hours]
    good = {h: g for h, g in hours.items() if not (g > 45 and near(h) and all(g > 2.2 * x for x in near(h)))}  # lone spikes
    v = [good[h] for h in (a.replace(minute=0) + timedelta(hours=k) for k in range(12)) if h in good]
    return None if len(v) < 10 or max(v) < 3 or v.count(0) >= 3 else max(v)


def main(path):
    F = {(r['id'], r['day']): r for r in csv.DictReader(open(path))}
    days = sorted({d for _, d in F})
    print(f"{'station':34}{'day':12}{'measured':>9}{'NWS':>6}{'ours':>6}  closer")
    rows = []
    for group, name in ((EXPOSED, 'exposed'), (OTHER, 'other')):
        for i, net in group.items():
            for d in days:
                r = F.get((i, d))
                if not r or not r['nws']:
                    continue
                try:
                    m = measured(i, net, d)
                except Exception as e:
                    print(f"{r['name'][:33]:34}{d:12} could not be read: {e}"); continue
                n, o = float(r['nws']), float(r['avg'])
                if m is None:
                    print(f"{r['name'][:33]:34}{d:12} too few readings"); continue
                w = 'tie' if abs(n - m) == abs(o - m) else 'NWS' if abs(n - m) < abs(o - m) else 'ours'
                rows.append((name, r['region'], n, o, m, w)); print(f"{r['name'][:33]:34}{d:12}{m:9.0f}{n:6.0f}{o:6.0f}  {w}")
    for label, f in (('Exposed, Tahoe', lambda x: x[0] == 'exposed' and x[1] == 'tahoe'), ('Exposed, all West', lambda x: x[0] == 'exposed'),
                     ('NWS 55+ and ours under 55', lambda x: x[2] >= 55 > x[3])):
        s = [x for x in rows if f(x)]
        if s:
            k = len(s)
            print(f"\n{label}: {k} place-days. Average miss: NWS {sum(abs(x[2] - x[4]) for x in s) / k:.1f}, ours {sum(abs(x[3] - x[4]) for x in s) / k:.1f} mph. "
                  f"Closer: NWS {sum(x[5] == 'NWS' for x in s)}, ours {sum(x[5] == 'ours' for x in s)}. Measured 55+ on {sum(x[4] >= 55 for x in s)}.")


if __name__ == '__main__':
    main(sys.argv[1])
