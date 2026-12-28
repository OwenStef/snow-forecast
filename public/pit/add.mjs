// The form a skier fills in for one aspect: what they measured or saw there. seen.mjs says what it holds.
import { E, NAMES, CM } from './view.mjs';
import { KINDS } from './layers.mjs';
import { MOST, SIGNS, clean, today } from './seen.mjs';
const unit = CM ? 'cm' : 'inches', most = CM ? 1500 : 590, shown = cm => cm == null ? '' : Math.round(CM ? cm : cm / .254) / (CM ? 1 : 10), read = v => v === '' || !Number.isFinite(+v) ? undefined : CM ? +v : +v * 2.54;
const number = (name, v, label) => `<label>${label}<input name="${name}" type="number" inputmode="decimal" min="0" max="${most}" step="any" value="${shown(v)}"></label>`;
const layer = (l = {}) => `<div class="lay">${number('at', l.at, `Depth down, ${unit}`)}<label>What it was<select name="kind"><option value="">Not sure</option>${Object.entries(KINDS).filter(([k]) => k !== 'N').map(([k, v]) => `<option value="${k}"${l.kind === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label><label>Test result<input name="test" maxlength="40" placeholder="ECTP 12" value="${E(l.test)}"></label></div>`;
export const form = (e, side) => `<details class="add"><summary>${e ? 'Change what you added' : 'Add what you know about this slope'}</summary><form>
  <p class="s">For ${side === 'flat' ? 'flat ground' : `${NAMES[side].toLowerCase()} slopes`} here. Fill in only what you measured or saw. It is kept on this device and shown beside the model, which does not change.</p>
  <div class="lay"><label>Day you were there<input name="on" type="date" required max="${today()}" value="${e?.on ?? today()}"></label>${number('depth', e?.depth, `Snow depth, ${unit}`)}<label>Wind<select name="wind"><option value="">Not sure</option>${[['loaded', 'Added snow'], ['scoured', 'Stripped snow']].map(([k, v]) => `<option value="${k}"${e?.wind === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
  <fieldset><legend>Weak layers or crusts you found</legend><div class="lays">${(e?.layers?.length ? e.layers : [{}]).map(layer).join('')}</div><button type="button" data-more${(e?.layers?.length ?? 0) >= MOST ? ' hidden' : ''}>Add another layer</button></fieldset>
  <fieldset><legend>Signs of unstable snow</legend>${Object.entries(SIGNS).map(([k, v]) => `<label class="tick"><input type="checkbox" name="signs" value="${k}"${e?.signs?.includes(k) ? ' checked' : ''}>${v[0].toUpperCase() + v.slice(1)}</label>`).join('')}</fieldset>
  <label>Anything else<textarea name="note" maxlength="300" rows="3">${E(e?.note)}</textarea></label>
  <div class="ctl"><button class="go">Save to this aspect</button>${e ? '<button type="button" data-remove>Remove</button>' : ''}</div></form></details>`;
// What the form holds now, or undefined when it is empty.
export function filled(f, side) {
  const d = new FormData(f), at = d.getAll('at'), kind = d.getAll('kind'), test = d.getAll('test');
  return clean({ sides: { [side]: { on: d.get('on'), depth: read(d.get('depth')), wind: d.get('wind'), signs: d.getAll('signs'), note: d.get('note'), layers: at.map((v, i) => ({ at: read(v), kind: kind[i], test: test[i] })) } } }).sides[side];
}
export function another(f) { const box = f.querySelector('.lays'); box.insertAdjacentHTML('beforeend', layer()); f.querySelector('[data-more]').hidden = box.children.length >= MOST; box.lastElementChild.querySelector('input').focus(); }
