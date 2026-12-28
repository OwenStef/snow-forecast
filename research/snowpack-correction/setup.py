# Turns stations.csv into the two files the other scripts read: P.pkl (stations) and G.pkl (each model's grid cell and its height).
import pandas as pd, pickle
d = pd.read_csv('stations.csv')
grid = [c for c in d if '|' in c]
d.drop(columns=grid).to_pickle('P.pkl')
pickle.dump({m: tuple(d[f'{m}|{k}'].values for k in ('y', 'x', 'elev')) for m in dict.fromkeys(c.split('|')[0] for c in grid)}, open('G.pkl', 'wb'))
