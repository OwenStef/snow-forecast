// Turns hourly weather into the files SNOWPACK reads, runs it, and reads its profiles back.
const iso = t => new Date(t).toISOString().slice(0, 16);
export const ASPECTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const f = (v, d) => v == null || !Number.isFinite(v) ? '-999' : v.toFixed(d);
// The sunny side gets half its steepness, southeast to southwest (northeast to northwest south of the equator). At its real steepness the
// model melts and crusts those slopes more than real pits show.
export const tilt = (angle, azimuth, lat) => Math.abs((azimuth - (lat < 0 ? 0 : 180) + 540) % 360 - 180) <= 45 ? angle / 2 : angle;
export function files(p, w, opt = {}) {
  const angle = opt.angle ?? 35, slopes = opt.slopes ?? ASPECTS.map((_, i) => i * 45), t0 = w.t[0];
  const head = (id) => `SMET 1.1 ASCII\n[HEADER]\nstation_id = ${id}\nstation_name = ${id}\nlatitude = ${p.lat.toFixed(5)}\nlongitude = ${p.lon.toFixed(5)}\naltitude = ${p.elev.toFixed(0)}\nnodata = -999\ntz = 0\n`;
  const out = {};
  let s = head('P') + 'fields = timestamp TA RH VW DW ISWR ILWR PSUM TSG' + (w.ph ? ' PSUM_PH' : '') + '\n[DATA]\n';
  for (let i = 0; i < w.t.length; i++) s += `${iso(w.t[i])} ${f(w.ta[i] + 273.15, 2)} ${f(w.rh[i], 3)} ${f(w.vw[i], 1)} ${f(w.dw[i], 0)} ${f(w.iswr[i], 0)} ${f(w.ilwr[i], 0)} ${f(w.psum[i], 3)} 273.15${w.ph ? ' ' + f(w.ph[i], 3) : ''}\n`;
  out['/in/P.smet'] = s;
  const sno = (id, a, z) => head(id) + `ProfileDate = ${iso(t0 + 3 * 36e5)}\nHS_Last = 0.0000\nSlopeAngle = ${a}\nSlopeAzi = ${z}\nnSoilLayerData = 0\nnSnowLayerData = 0\nSoilAlbedo = 0.15\nBareSoil_z0 = 0.02\nCanopyHeight = 0.00\nCanopyLeafAreaIndex = 0.00\nCanopyDirectThroughfall = 1.00\nWindScalingFactor = 1.00\nErosionLevel = 0\nTimeCountDeltaHS = 0.000000\nfields = timestamp Layer_Thick T Vol_Frac_I Vol_Frac_W Vol_Frac_V Vol_Frac_S Rho_S Conduc_S HeatCapac_S rg rb dd sp mk mass_hoar ne CDot metamo\n[DATA]\n`;
  out['/in/P.sno'] = sno('P', 0, 0);
  slopes.forEach((z, i) => { out[`/in/P${i + 1}.sno`] = sno('P' + (i + 1), tilt(angle, z, p.lat), z); });
  out['/io.ini'] = `[General]
BUFFER_SIZE = 370
BUFF_BEFORE = 1.5
[Input]
COORDSYS = UTM
COORDPARAM = 12N
TIME_ZONE = 0
METEO = SMET
METEOPATH = /in
METEOFILE1 = P
SNOWPATH = /in
SNOW = SMET
SNOWFILE1 = P
[Output]
COORDSYS = UTM
COORDPARAM = 12N
TIME_ZONE = 0
METEOPATH = /out
SNOWPATH = /out
EXPERIMENT = x
SNOW_WRITE = false
TS_WRITE = false
PROF_WRITE = true
PROF_FORMAT = PRO
PROF_START = ${opt.start ?? 0}
PROF_DAYS_BETWEEN = ${opt.every ?? 1}
AGGREGATE_PRO = false
[Snowpack]
CALCULATION_STEP_LENGTH = ${opt.step ?? 15}.0
ROUGHNESS_LENGTH = 0.002
HEIGHT_OF_METEO_VALUES = 5
HEIGHT_OF_WIND_VALUE = 10
ENFORCE_MEASURED_SNOW_HEIGHTS = false
SW_MODE = INCOMING
ATMOSPHERIC_STABILITY = ${opt.air ?? "MO_MICHLMAYR"}
CANOPY = false
MEAS_TSS = false
CHANGE_BC = false
SNP_SOIL = false
SOIL_FLUX = false
GEO_HEAT = 0.06
[SnowpackAdvanced]
RESEARCH = true
T_CRAZY_MIN = 150
ADJUST_HEIGHT_OF_METEO_VALUES = false
ADJUST_HEIGHT_OF_WIND_VALUE = false
NUMBER_SLOPES = ${slopes.length + 1}
SNOW_EROSION = ${opt.erosion ?? 'NONE'}
SNOW_REDISTRIBUTION = ${!!opt.drift}
${opt.extra ?? ''}
[Interpolations1D]
MAX_GAP_SIZE = 86400
PSUM::resample1 = accumulate
PSUM::ARG1::period = ${(opt.step ?? 15) * 60}
`;
  return { out, end: iso(w.t.at(-1)) };
}
const CODE = { '0501': 'h', '0502': 'rho', '0503': 'T', '0506': 'lwc', '0509': 'sp', '0512': 'gs', '0513': 'g', '0534': 'hard', '0505': 'age' };
// A .pro file as [{ t, h: [cm above ground, top of each layer], rho, T, lwc, gs, g, hard, date }]. keep(t) picks the times to read.
export function read(text, keep = () => true) {
  const out = []; let cur = null, data = false;
  for (const line of text.split('\n')) {
    if (!data) { data = line.startsWith('[DATA]'); continue; }
    const c = line.slice(0, 4);
    if (c === '0500') { const [, d, m, y, hh, mm] = line.match(/(\d+)\.(\d+)\.(\d+) (\d+):(\d+)/), t = Date.UTC(y, m - 1, d, hh, mm); cur = keep(t) ? { t, h: [] } : null; if (cur) out.push(cur); }
    else if (cur && CODE[c]) { const v = line.split(','); cur[CODE[c]] = v.slice(2).map(x => +x); }
    else if (cur && c === '0514') { const v = line.split(',').slice(2).map(Number); cur.sh = v; }
  }
  return out;
}
export async function run(make, p, w, opt = {}) {
  const { out, end } = files(p, w, opt), log = [];
  const M = await make({ print: s => log.push(s), printErr: s => log.push(s), ...opt.module });
  M.FS.mkdir('/in'); M.FS.mkdir('/out');
  for (const [k, v] of Object.entries(out)) M.FS.writeFile(k, v);
  let code; try { code = M.callMain(['-c', '/io.ini', '-e', end]); } catch (e) { code = String(e?.message ?? e) + ' ' + String(e?.stack ?? '').slice(0, 300); }
  const res = {}, n = (opt.slopes ?? ASPECTS).length;
  for (let i = 0; i <= n; i++) { const name = `/out/P${i || ''}_x.pro`; try { res[i] = M.FS.readFile(name, { encoding: 'utf8' }); } catch { res[i] = null; } }
  return { code, log, res };
}
