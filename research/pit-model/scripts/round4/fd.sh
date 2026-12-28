cd /tmp/w; n=$1; o=$2
for s in dev train2 wsub; do node jsrun/fday2.mjs $s "$o" fd/$n 0/1 >/dev/null & done; for k in 0 1 2; do node jsrun/fday2.mjs more "$o" fd/$n $k/3 >/dev/null & done; wait
cat fd/$n-*-*.jsonl > fdx$n-all.jsonl; node jsrun/feat.mjs all '{}' fdx$n- ffx$n-; wc -l ffx$n-all.jsonl
