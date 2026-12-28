cd /tmp/w/jsrun
run(){ node batch.mjs dev /tmp/w/r6/$1 "$2"; }
run A '{"native":true,"rel":[0]}'
run B '{"native":true,"rel":[0],"tfix":1,"lapse":5}'
run C '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":2,"max":5}'
run D '{"native":true,"rel":[0],"tfix":1,"lapse":5,"prism":2,"max":5,"extra":"THRESH_RAIN = 0.6"}'
