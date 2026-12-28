#!/bin/bash
# Rebuilds public/pit/snowpack.mjs and snowpack.wasm from SNOWPACK's own source. Needs git, cmake, make and Emscripten 7.0.5 (emcc on PATH).
# Usage: snowpack/build.sh [folder to work in]
set -euo pipefail
COMMIT=b324cbdd1b7f4da4db8ff8a5b408274e88ac1945
here=$(cd "$(dirname "$0")" && pwd); work=${1:-$(mktemp -d)}; cd "$work"
git clone https://github.com/snowpack-model/snowpack.git src
git -C src checkout -q "$COMMIT"
git -C src apply --whitespace=nowarn "$here/storm-sense.patch"
S=$work/src/Source
flags="-fwasm-exceptions -w -include $here/compat.h"
off=$(for p in A3DIO ALPUG ARCIO ARPSIO CSVIO GEOTOPIO GOESIO GRASSIO iCSVIO PGMIO SNIO SYNTHIO; do echo "-DPLUGIN_$p=OFF"; done)
common=(-DBUILD_SHARED_LIBS=OFF -DBUILD_STATIC_LIBS=ON -DCMAKE_BUILD_TYPE=release "-DUSER_COMPILER_OPTIONS=$flags")
emcmake cmake -S "$S/meteoio" -B meteoio "${common[@]}" $off
make -C meteoio -j4 meteoio_STATIC
emcmake cmake -S "$S/snowpack" -B snowpack "${common[@]}" "-DMETEOIO_INCLUDE_DIR=$S/meteoio" "-DMETEOIO_LIBRARY=$S/meteoio/lib/libmeteoio.a"
make -C snowpack -j4 snowpack_STATIC
em++ -std=c++17 -fwasm-exceptions -O3 -DNDEBUG '-D_VERSION="browser"' -w "-I$S/meteoio" "-I$S/snowpack" "$S/snowpack/applications/snowpack/Main.cc" \
  "$S/snowpack/lib/libsnowpack.a" "$S/meteoio/lib/libmeteoio.a" -o "$here/../public/pit/snowpack.mjs" \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=Snowpack -sALLOW_MEMORY_GROWTH=1 -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sENVIRONMENT=web,worker,node -sSTACK_SIZE=2MB
