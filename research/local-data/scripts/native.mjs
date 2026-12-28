import fs from 'fs'; import { execFile } from 'child_process';
export function native(D) { return async (files, p, w, opt, ph) => {
  const d = fs.mkdtempSync('/dev/shm/sp'), { out, end } = files(p, w, opt); fs.mkdirSync(d + '/in'); fs.mkdirSync(d + '/out');
  if (ph) { const [h, b] = out['/in/P.smet'].split('[DATA]\n'); out['/in/P.smet'] = h.replace('PSUM TSG', 'PSUM TSG PSUM_PH') + '[DATA]\n' + b.trimEnd().split('\n').map((l, i) => l + ' ' + ph[i].toFixed(3)).join('\n') + '\n'; }
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(d + k, v.replaceAll('= /in', '= ./in').replaceAll('= /out', '= ./out'));
  return new Promise(ok => execFile('/tmp/w/nat/sp', ['-c', 'io.ini', '-e', end], { cwd: d, maxBuffer: 1e8 }, (e, so, se) => { const res = {}; for (const i of [0, 1]) { try { res[i] = fs.readFileSync(`${d}/out/P${i || ''}_x.pro`, 'utf8'); } catch { res[i] = null; } } fs.rmSync(d, { recursive: true }); ok({ log: (so + se).split('\n'), res }); }));
}; }
