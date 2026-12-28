set -e
R=/home/user/snow-forecast/snowpack
git clone -q https://github.com/snowpack-model/snowpack.git src; git -C src checkout -q b324cbdd1b7f4da4db8ff8a5b408274e88ac1945; git -C src apply --whitespace=nowarn $R/storm-sense.patch
S=$PWD/src/Source; off=$(for p in A3DIO ALPUG ARCIO ARPSIO CSVIO GEOTOPIO GOESIO GRASSIO iCSVIO PGMIO SNIO SYNTHIO; do echo "-DPLUGIN_$p=OFF"; done)
common=(-DBUILD_SHARED_LIBS=OFF -DBUILD_STATIC_LIBS=ON -DCMAKE_BUILD_TYPE=release "-DUSER_COMPILER_OPTIONS=-w -include $R/compat.h")
cmake -S $S/meteoio -B meteoio "${common[@]}" $off >/dev/null; make -C meteoio -j4 meteoio_STATIC >/dev/null
cmake -S $S/snowpack -B snowpack "${common[@]}" "-DMETEOIO_INCLUDE_DIR=$S/meteoio" "-DMETEOIO_LIBRARY=$S/meteoio/lib/libmeteoio.a" >/dev/null; make -C snowpack -j4 snowpack_STATIC >/dev/null
g++ -std=c++17 -O3 -DNDEBUG '-D_VERSION="native"' -w -I$S/meteoio -I$S/snowpack $S/snowpack/applications/snowpack/Main.cc $S/snowpack/lib/libsnowpack.a $S/meteoio/lib/libmeteoio.a -ldl -o sp
echo built
