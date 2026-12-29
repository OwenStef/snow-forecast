"""Storm days for one area and winter: weather, the backcountry pit, the storm on a skied base, and the arithmetic version."""
import json, numpy as np, pandas as pd
H = 3600000; DAY = 24*H
FLOOR = 100/np.cos(np.radians(35))
def new(p):
    h = np.array(p.get('h', [])); top = h[-1] if len(h) else FLOOR; k = h > FLOOR + .5; o = dict(depth=max(0, top - FLOOR))
    if k.sum() < 1 or 'sn' not in p: return {**o, 'sn': 6., 'sk': 6., 'rho': 450., 'soft': 0.}
    deep = k & (top - h >= 10); rho = np.array(p['rho'])[k]; th = np.diff(np.r_[FLOOR, h[k]]); v = lambda c: np.where(np.array(p[c]) < 0, 6, np.array(p[c]))[deep]
    return {**o, 'sn': float(min(v('sn'), default=6)), 'sk': float(min(v('sk'), default=6)), 'rho': float((rho*th).sum()/th.sum()), 'soft': float(th[rho < 200].sum())}
def snoss(t, sn, rho0, ta, marks, th=np.radians(38)):
    """New snow on a hard base, hour by hour: each hour's snow settles and strengthens under what falls on it (after Conway and Wilbour, 1999; constants as in par.nsf.gov/servlets/purl/10444840)."""
    m = np.zeros(0); r = np.zeros(0); T = np.zeros(0); res = {}
    for i in range(len(t)):
        if sn[i] > .05: m = np.r_[m, sn[i]]; r = np.r_[r, rho0[i]]; T = np.r_[T, min(0, ta[i])]
        if len(m):
            over = np.cumsum(m[::-1])[::-1]*9.81; T = T + (min(0, ta[i]) - T)*.02
            eta = 6.5e-7*np.exp(19.3*r/917)*np.exp(67.3/(.008314*(T+273.15))); r = np.minimum(450, r*(1 + 3600*(75 + over*np.cos(th)**2)/eta))
        if t[i] in marks:
            if len(m): over = np.cumsum(m[::-1])[::-1]; si = 5320*(r/917)**1.35/(over*9.81*np.sin(th)*np.cos(th)); ok = over >= 8; res[t[i]] = (float(si[ok].min()) if ok.any() else 6., float((m/r).sum()*100))
            else: res[t[i]] = (6., 0.)
    return res
def storms(wx, pits):
    X = json.load(open(wx)); w = X['w']; P = json.load(open(pits)); tz = X['tz']; day_of = lambda T: pd.Timestamp(T + tz*H, unit='ms').strftime('%Y-%m-%d')
    t = np.array(w['t']); ps = np.array(w['psum'], float); ph = np.array(w['ph'] if w['ph'] else np.zeros(len(t)), float); ta = np.array(w['ta']); g = np.array([np.nan if v is None else v for v in w['gust']], float)
    sn = ps*(1-ph); dens = np.clip(67.92 + 51.25*np.exp(ta/2.59), 50, 200); cm = sn/dens*100; rain = ps*ph
    pit = {p['t']: p for p in P['pit']}; S = P['storms']; W = lambda x, T, A, B: x[(t > T - A*H) & (t <= T - B*H)]
    for j, s in enumerate(S):
        t0 = s['t0']; stop = min(t0 + 7*DAY, S[j+1]['t0'] if j+1 < len(S) else 9e15); first4 = cm[(t > t0) & (t <= min(t0 + 4*DAY, stop))].sum()
        if first4 < 15.24: continue
        i = (t > t0) & (t <= t0 + 8*DAY); days = {p['t']: p for p in s['days']}; arith = snoss(t[i], sn[i], dens[i], ta[i], {t0 + k*DAY for k in range(8)}); arith[t0] = (6., 0.); rows = []
        for k in range(7):
            T = t0 + k*DAY
            if T >= stop or T not in days or T > t[-1]: continue
            n = new(days[T]); p = pit.get(T, {}); hh = np.array(p.get('h', []))
            row = dict(storm=f"{X['id']}{day_of(t0)}", k=k, day=day_of(T), size=first4, s1=W(cm,T,24,0).sum() if k else 0, s2=W(cm,T,48,24).sum() if k > 1 else 0, s3=W(cm,T,72,48).sum() if k > 2 else 0, s4=cm[(t > t0) & (t <= T - 72*H)].sum(), rain=W(rain,T,48,0).sum(), today=W(cm,T,0,-9).sum(), temp=W(ta,T,24,0).mean(), warm=W(ta,T,24,0).mean()-W(ta,T,72,24).mean(), g1=np.nanmean(W(g,T,24,0)), gd=np.nanmean(W(g,T,-1,-9)) if len(W(g,T,-1,-9)) else np.nan, HS=p.get('H'), ar_si=arith[T][0], ar_depth=arith[T][1], **{'new_'+c: v for c, v in n.items()})
            if len(hh) and 'sn' in p:
                deep = (hh[-1]-hh >= 10) & (hh[-1]-hh <= 120)
                for c in ('sn','sk'): v = np.array(p[c]); row['pit_'+c] = float(min(np.where(v < 0, 6, v)[deep], default=6))
            rows.append(row)
        yield day_of(t0), day_of(t0 - 4*DAY), rows
