# SNOWPACK, as used here

`snowpack.wasm` and `snowpack.mjs` are [SNOWPACK](https://github.com/snowpack-model/snowpack) and MeteoIO by the WSL Institute for Snow and Avalanche Research SLF, commit `b324cbdd1b7f4da4db8ff8a5b408274e88ac1945`, compiled to run in a browser. They are free software under the GNU Lesser General Public License, version 3: see `LICENSE-SNOWPACK.txt`.

Storm Sense changed two things on December 28, 2026. The model's settings and helper objects are read once instead of at every time step, which makes it faster and gave identical profiles in a test. Some missing `#include` lines were added so that it compiles.

The changes and the steps to build it again are in the [`snowpack` folder of the site's code](https://github.com/OwenStef/snow-forecast/tree/main/snowpack). To use your own build, replace these two files. SLF did not check or endorse this site.
