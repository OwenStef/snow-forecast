O='{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"gain":1.12,"both":2,"max":4,"phase":2,"trace":0.3,"sky":0.88}'
for s in tw tv wlock ext; do node v2/batch.mjs $s r10/k$s "$O"; done
