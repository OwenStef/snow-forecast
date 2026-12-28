set -e
cd /tmp/w; mkdir -p wasm; rm -rf wasm/src; cp -r src/snowpack-master/Source wasm/src
grep -rl 'INCLUDE("${CMAKE_MODULE_PATH}' wasm/src | xargs -r sed -i 's#INCLUDE("${CMAKE_MODULE_PATH}#INCLUDE("${CMAKE_SOURCE_DIR}/tools/cmake#'
cat > wasm/emcfg <<X
LLVM_ROOT = '/tmp/w/emsdk/install/bin'
BINARYEN_ROOT = '/tmp/w/emsdk/install'
NODE_JS = '$(which node)'
CACHE = '/tmp/w/wasm/cache'
X
export EM_CONFIG=/tmp/w/wasm/emcfg PATH=/tmp/w/emsdk/install/emscripten:$PATH
cd wasm
F="-fwasm-exceptions -Oz"
OFF=$(for p in A3DIO ALPUG ARCIO ARPSIO CSVIO GEOTOPIO GOESIO GRASSIO iCSVIO PGMIO SNIO SYNTHIO; do echo -DPLUGIN_$p=OFF; done)
emcmake cmake -S src/meteoio -B m -DBUILD_SHARED_LIBS=OFF -DBUILD_STATIC_LIBS=ON -DCMAKE_BUILD_TYPE=release -DCMAKE_CXX_FLAGS="$F" -DCMAKE_C_FLAGS="$F" $OFF
make -C m -j4
ls src/meteoio/lib
emcmake cmake -S src/snowpack -B s -DBUILD_SHARED_LIBS=OFF -DBUILD_STATIC_LIBS=ON -DCMAKE_BUILD_TYPE=release -DCMAKE_CXX_FLAGS="$F" -DCMAKE_C_FLAGS="$F" -DMETEOIO_INCLUDE_DIR=$PWD/src/meteoio -DMETEOIO_LIBRARY=$PWD/src/meteoio/lib/libmeteoio.a
make -C s -j4
