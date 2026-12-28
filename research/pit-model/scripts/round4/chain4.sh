cd /tmp/w/v2
O='{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"gain":1.12,"both":2,"max":4,"phase":2}'
while pgrep -f "/tmp/w/r6/H" >/dev/null; do sleep 2; done
for s in train2 wsub ext; do node batch.mjs $s /tmp/w/r7/$s "$O"; done
