// Runs SNOWPACK away from the page, so the page stays usable. One message in, one answer out.
import Snowpack from './snowpack.mjs';
import { run, read } from './model.mjs';
onmessage = async ({ data: { point, weather, options } }) => {
  try {
    const { code, log, res } = await run(Snowpack, point, weather, options);
    const profiles = Object.values(res).map(text => text && read(text).at(-1));
    // When its sums break down, the model stops early and leaves the last good day behind. That is not today's snow.
    if (!profiles.every(p => p && weather.t.at(-1) - p.t < 2 * 864e5)) throw new Error(`The model stopped (${code}). ${log.filter(l => l.startsWith('[E]')).slice(0, 2).join(' ')}`);
    postMessage({ profiles });
  } catch (e) { postMessage({ error: String(e?.message ?? e) }); }
};
