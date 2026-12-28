from gw import *
x=L('night_x'); v=G['fitted']; print('\nNIGHT (6 PM to 6 AM), winter 2024-25')
for l,z in(('all',x),('  near ski areas',x[x.id.isin(ski)]),('  exposed',x[x.id.isin(ex)])): sc(z,v,l)
