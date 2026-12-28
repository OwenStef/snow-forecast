#!/usr/bin/env python3
"""Did lifts go on hold when our average gust said so, December 28 to 30, 2026? Python 3.9+, no packages.
First:  git clone --depth 1 --filter=blob:none --sparse https://github.com/jacobschulman/ski-run-scraper
        cd ski-run-scraper && git sparse-checkout set data/palisades data/mammoth data/heavenly data/kirkwood data/deervalley && cd ..
Then:   python3 score_lifts.py ski-run-scraper forecasts-dec28-30.csv"""
import csv, json, re, sys
from pathlib import Path

# folder: (id on our site, cutoff in mph chosen on last winter, does the resort name wind as the cause)
RESORTS = {'palisades': ('palisades-tahoe', 29, True), 'mammoth': ('mammoth-mountain', 34, True), 'deervalley': ('deer-valley', 28, True),
           'heavenly': ('heavenly', 36, False), 'kirkwood': ('kirkwood', 31, False)}
WIND, HOLD = {'wind hold', 'wind closure', 'windy conditions', 'weather hold'}, {'onhold', 'hold', 'on_hold'}
SURFACE = re.compile(r'magic|carpet|rope|tow\b|surface|platter|t-bar|conveyor', re.I)


def held(file, words):
    """Lifts seen on hold between 8 AM and 3:30 PM local time."""
    out = set()
    for line in open(file, errors='replace'):
        try:
            x = json.loads(line)
        except ValueError:
            continue
        t = re.match(r'(?:\S+ )?(\d+):(\d\d)', x.get('localTime') or '')
        if t and 8 <= int(t[1]) + int(t[2]) / 60 < 15.5 and (x.get('status') or '').strip().lower() in words and not SURFACE.search(f"{x.get('type') or ''} {x['name']}"):
            out.add(x['name'])
    return sorted(out)


def main(repo, forecasts):
    F = {(r['id'], r['day']): r for r in csv.DictReader(open(forecasts))}
    for folder, (place, cut, named) in RESORTS.items():
        for day in sorted({d for _, d in F}):
            f = Path(repo) / 'data' / folder / 'lifts' / f'{day}.ndjson'
            r = F.get((place, day))
            if not r or not f.exists():
                print(f'{folder:11}{day}  no lift record yet'); continue
            g, h = float(r['avg']), held(f, WIND if named else HOLD)
            said, was = g >= cut, len(h) >= 2
            word = {(1, 1): 'caught', (1, 0): 'false alarm', (0, 1): 'missed', (0, 0): 'right, quiet'}[said, was]
            print(f"{folder:11}{day}  our gust {g:3.0f} (cutoff {cut})  lifts held {len(h):2d}  {word}  {', '.join(h[:6])}")


if __name__ == '__main__':
    main(*sys.argv[1:3])
