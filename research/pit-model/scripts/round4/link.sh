export EM_CONFIG=/tmp/w/wasm/emcfg PATH=/tmp/w/emsdk/install/emscripten:$PATH
cd /tmp/w/wasm; S=src
em++ -std=c++17 -fwasm-exceptions -O3 -DNDEBUG -D_VERSION=\"browser\" -Wno-everything -I$S/meteoio -I$S/snowpack $S/snowpack/applications/snowpack/Main.cc $S/snowpack/lib/libsnowpack.a $S/meteoio/lib/libmeteoio.a -o snowpack.mjs \
 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=Snowpack -sALLOW_MEMORY_GROWTH=1 -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sENVIRONMENT=web,worker,node -sSTACK_SIZE=2MB "$@" 2>&1 | tail -20
ls -la snowpack.*; for f in snowpack.wasm snowpack.mjs; do gzip -9 -c $f | wc -c; done
