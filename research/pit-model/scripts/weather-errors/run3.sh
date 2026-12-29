cd /tmp/w; while pgrep -f r10/run2.sh >/dev/null; do sleep 5; done
O='{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"gain":1.0,"both":2,"max":4,"phase":2,"trace":0.3,"sky":0.88'
node v2/batch.mjs sou r10/sown "$O,\"af\":2}"; node v2/batch.mjs sou r10/shalf "$O}"; node v2/batch.mjs wls r10/wown "$O}"; node v2/batch.mjs wls r10/whalf "$O,\"af\":0.5}"
