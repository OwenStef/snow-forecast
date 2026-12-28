cd /tmp/w/v2
while pgrep -f "/tmp/w/r6/F" >/dev/null; do sleep 2; done
pkill -f chain2.sh; pkill -f "/tmp/w/r6/G"
run(){ node batch.mjs dev /tmp/w/r6/$1 "$2"; }
run H '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"gain":1.12,"both":2,"max":4,"phase":2}'
run I '{"native":true,"rel":[0],"tfix":0.75,"lapse":5,"prism":4,"gain":1.12,"max":5,"phase":2}'
