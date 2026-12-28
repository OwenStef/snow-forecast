import { files, ASPECTS } from './pit.mjs'; import fs from 'fs'; import { execFile } from 'child_process';
export function runNative(p, w, opt = {}) {
  const d = fs.mkdtempSync('/dev/shm/sp'), { out, end } = files(p, w, opt); fs.mkdirSync(d + '/in'); fs.mkdirSync(d + '/out');
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(d + k, v.replaceAll('= /in', '= ./in').replaceAll('= /out', '= ./out'));
  return new Promise(ok => execFile(process.env.SP_BIN ?? '/tmp/w/snowpack-orig', ['-c', 'io.ini', '-e', end], { cwd: d, maxBuffer: 1e8 }, (e, so, se) => { const res = {}; for (let i = 0; i <= (opt.slopes ?? ASPECTS).length; i++) { try { res[i] = fs.readFileSync(`${d}/out/P${i || ''}_x.pro`, 'utf8'); } catch { res[i] = null; } } fs.rmSync(d, { recursive: true }); ok({ code: e?.code ?? 0, log: (so + se).split('\n'), res }); }));
}
