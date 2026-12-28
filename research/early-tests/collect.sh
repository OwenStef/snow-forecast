#!/bin/bash
# Usage: collect.sh START END OUTDIR. Downloads archived forecasts for those run days and packs them.
set -e; export START=$1 END=$2; mkdir -p fc nd
for pass in 1 2; do # second pass retries dropped connections
  python3 fetch.py precipitation,temperature_2m snow > log.txt; head -5 log.txt
  python3 fetch.py air air > log.txt; head -5 log.txt
  python3 ndfd.py qpf,snow; python3 ndfd.py sky,wspd
done
echo "files: $(ls fc | wc -l) models, $(ls nd | wc -l) weather service"
tar czf /tmp/f.tgz fc nd; cp /tmp/f.tgz "$3/forecasts_${START}_${END}.tgz"; ls -la "$3"
