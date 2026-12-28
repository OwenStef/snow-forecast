cd /tmp/w/v2
run(){ node batch.mjs dev /tmp/w/r6/$1 "$2"; }
run C '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"max":5}'
run E '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"max":5,"phase":2}'
run F '{"native":true,"rel":[0],"tfix":1,"lapse":5,"phase":2}'
run G '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":4,"max":5,"phase":1}'
