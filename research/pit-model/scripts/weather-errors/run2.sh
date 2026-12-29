cd /tmp/w; O='{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"gain":1.0,"both":2,"max":4,"phase":2,"trace":0.3,"sky":0.88}'
node v2/batch.mjs tv r10/gtv "$O"; node v2/batch.mjs wlock r10/gwlock "$O" 2; node v2/batch.mjs ext r10/gext "$O"
