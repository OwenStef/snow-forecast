// Avalanche danger for the European ski areas: each official service's own rating, never one worked out here.
// The bulletins are collected in one format by avalanche.report. Every service keeps its own terms, so a rating is shown
// only where they allow it, with the credit they ask for. For the others the page links to the service and shows no rating.
// Permission was looked up on 2026-12-27. Change `rated` only when a service's terms or its written answer allow it.
import { get } from './engine.mjs';
import './public/avalanche.js';

const FILES = 'https://static.avalanche.report/eaws_bulletins';
const BY = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'];
// id: [name, its own forecast page, licence if ratings may be shown, credit if it is not the name]
const service = (name, link, licence, credit = name) => ({ name, link, rated: !!licence, credit: licence && { text: credit, licence: licence[0], terms: licence[1] } });
export const SERVICES = {
  CH: service('SLF', 'https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/', BY, 'WSL Institute for Snow and Avalanche Research SLF (www.slf.ch)'),
  FR: service('Météo-France', 'https://meteofrance.com/meteo-montagne/alpes-du-nord/risques-avalanche', ['Licence Ouverte 2.0', 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/'], 'Source: Météo-France'),
  'AT-05': service('Avalanche Warning Service Salzburg', 'https://lawine.salzburg.at/', BY, 'State of Salzburg, Avalanche Warning Service Salzburg'),
  'AT-06': service('Avalanche Warning Service Styria', 'https://lawine-steiermark.at/', BY, 'Daten bereitgestellt vom Lawinenwarndienst Steiermark, Amt der Steiermärkischen Landesregierung'),
  'AT-07': service('Avalanche Warning Service Tyrol', 'https://avalanche.report/', BY, 'Avalanche Warning Service Tyrol, avalanche.report'),
  'IT-32-BZ': service('Avalanche Warning Service South Tyrol', 'https://avalanche.report/', BY, 'Avalanche Warning Services of South Tyrol and Trentino, avalanche.report'),
  'IT-32-TN': service('Avalanche Warning Service Trentino', 'https://avalanche.report/', BY, 'Avalanche Warning Services of South Tyrol and Trentino, avalanche.report'),
  'IT-21': service('AINEVA Piedmont', 'https://bollettini-en.aineva.it/', BY, 'AINEVA and Piedmont'),
  'IT-23': service('AINEVA Aosta Valley', 'https://bollettini-en.aineva.it/', BY, 'AINEVA and Aosta Valley'),
  'IT-25': service('AINEVA Lombardy', 'https://bollettini-en.aineva.it/', BY, 'AINEVA and Lombardy'),
  'IT-34': service('AINEVA Veneto', 'https://bollettini-en.aineva.it/', BY, 'AINEVA and Veneto'),
  // Its terms want the whole warning shown or linked, never a number alone.
  NO: service('Norwegian Avalanche Warning Service', 'https://www.varsom.no/en/', ['NLOD', 'https://data.norge.no/nlod/en/2.0'], 'Varsler fra Snøskredvarslingen i Norge og www.varsom.no'),
  // Links only. Aran allows it (CC BY 4.0), but avalanche.report's files left its bulletin out when checked on 2026-12-27.
  'ES-CT-L': { ...service("Centre de Lauegi d'Aran", 'https://lauegi.report/'), absent: true },
  // The others need to give permission first, or their terms do not say.
  'AT-08': service('Avalanche Warning Service Vorarlberg', 'https://lawinen-warnung.eu/'),
  'DE-BY': service('Avalanche Warning Service Bavaria', 'https://lawinenwarndienst.bayern.de/'),
  'ES-AR': service('Aragon avalanche service', 'https://aludes.aragon.es/'),
  AD: service('Andorra weather service', 'https://www.meteo.ad/en/snowstate/general'),
  SE: service('Swedish avalanche service', 'https://www.lavinprognoser.se/en/'),
};
// The service and warning region each ski area is in, from the official outlines (gitlab.com/eaws/eaws-regions, CC0) on
// 2026-12-27. Åre and Riksgränsen lie about 1 km outside Sweden's. Left out, because no service covers them: Sälen,
// Trysil, Hafjell and Sierra Nevada. A ski area that is not in this list gets a link to the European services.
const AREAS = {
  chamonix: 'FR-03', 'val-thorens': 'FR-10', courchevel: 'FR-10', meribel: 'FR-10', 'val-disere': 'FR-06', tignes: 'FR-06', 'les-arcs': 'FR-06', 'la-plagne': 'FR-10',
  'alpe-dhuez': 'FR-12', 'les-deux-alpes': 'FR-15', 'la-grave': 'FR-15', 'serre-chevalier': 'FR-16', avoriaz: 'FR-01', flaine: 'FR-01', megeve: 'FR-03', 'la-clusaz': 'FR-02',
  zermatt: 'CH-4222', verbier: 'CH-4115', 'st-moritz': 'CH-7114', 'davos-klosters': 'CH-5123', laax: 'CH-5124', andermatt: 'CH-2224', engelberg: 'CH-2122', 'saas-fee': 'CH-4223',
  'grindelwald-and-wengen': 'CH-1242', murren: 'CH-1234', 'arosa-lenzerheide': 'CH-5122', 'crans-montana': 'CH-4121',
  'st-anton': 'AT-07-07', 'lech-zurs': 'AT-08-03-01', ischgl: 'AT-07-13', solden: 'AT-07-20', obergurgl: 'AT-07-21', 'stubai-glacier': 'AT-07-22', mayrhofen: 'AT-07-16', hintertux: 'AT-07-23-02',
  kitzbuhel: 'AT-07-17-02', saalbach: 'AT-05-14', kitzsteinhorn: 'AT-05-10', 'bad-gastein': 'AT-05-05', obertauern: 'AT-05-04', schladming: 'AT-06-04-01', 'garmisch-classic': 'DE-BY-30', zugspitze: 'DE-BY-30',
  'cortina-dampezzo': 'IT-34-BL-02', 'val-gardena': 'IT-32-BZ-18-02', 'alta-badia': 'IT-32-BZ-18-02', kronplatz: 'IT-32-BZ-19', arabba: 'IT-34-BL-01', 'madonna-di-campiglio': 'IT-32-TN-04',
  livigno: 'IT-25-SO-03', bormio: 'IT-25-SO-03', cervinia: 'IT-23-AO-20', courmayeur: 'IT-23-AO-22', 'la-thuile': 'IT-23-AO-15', monterosa: 'IT-23-AO-06', sestriere: 'IT-21-TO-03',
  grandvalira: 'AD-01', 'pal-arinsal': 'AD-01', 'ordino-arcalis': 'AD-01', 'baqueira-beret': 'ES-CT-L-01', formigal: 'ES-AR-04', cerler: 'ES-AR-19',
  are: 'SE-03', riksgransen: 'SE-02', hemsedal: 'NO-3032', voss: 'NO-3031', narvik: 'NO-3015',
};
// The regions' English names, from the same outlines, because some services send none, or codes in capitals.
const NAMES = {
  'FR-03': 'Mont-Blanc', 'FR-10': 'Vanoise', 'FR-06': 'Haute-Tarentaise', 'FR-12': 'Grandes-Rousses', 'FR-15': 'Oisans',
  'FR-16': 'Pelvoux', 'FR-01': 'Chablais', 'FR-02': 'Aravis', 'CH-4222': 'Zermatt', 'CH-4115': 'Martigny-Verbier',
  'CH-7114': 'St. Moritz', 'CH-5123': 'Davos', 'CH-5124': 'Flims', 'CH-2224': 'Southern Urseren', 'CH-2122': 'Engelberg',
  'CH-4223': 'Saas Fee', 'CH-1242': 'Grindelwald', 'CH-1234': 'Jungfrau - Schilthorn', 'CH-5122': 'Schanfigg', 'CH-4121': 'Montana',
  'AT-07-07': 'Lechtal Alps West', 'AT-07-13': 'Samnaun Mountains', 'AT-07-20': 'Weißkugel Group', 'AT-07-21': 'Gurgler Group', 'AT-07-22': 'Stubai Alps Central',
  'AT-07-16': 'Tuxer Alps East', 'AT-07-23-02': 'Zillertal Alps Northwest', 'AT-07-17-02': 'Kitzbühel Alps Brixental', 'AT-08-03-01': 'Lechtal Alps Vorarlberg', 'AT-05-14': 'Kitzbühel Alps Glemmtal',
  'AT-05-10': 'Glockner Group North', 'AT-05-05': 'Goldberg Group Central', 'AT-05-04': 'Lower Tauern Central', 'AT-06-04-01': 'Schladming Tauern North', 'DE-BY-30': 'Werdenfels Alps',
  'IT-34-BL-02': 'Ampezzo Dolomites', 'IT-34-BL-01': 'Agordo and Zoldano Dolomites', 'IT-32-BZ-18-02': 'Gröden Dolomites', 'IT-32-BZ-19': 'Prags Dolomites', 'IT-32-TN-04': 'Northern Brenta - Peller',
  'IT-25-SO-03': 'Eastern Retiche Alps', 'IT-23-AO-20': 'Cervinia and Upper Valpelline Valley', 'IT-23-AO-22': 'Veny Valley', 'IT-23-AO-15': 'La Thuile Valley', 'IT-23-AO-06': 'Gressoney and Ayas Valleys Head',
  'IT-21-TO-03': 'Upper Susa and Chisone Valleys', 'AD-01': 'North Zone', 'ES-CT-L-01': 'North and center of Aran', 'ES-AR-04': 'Canal Roya-Portalet', 'ES-AR-19': 'Cerler-Castanesa',
  'SE-03': 'Södra Jämtlandsfjällen', 'SE-02': 'Abisko/Riksgränsfjällen', 'NO-3032': 'Hallingdal', 'NO-3031': 'Voss', 'NO-3015': 'Ofoten',
};
export const serviceOf = region => Object.keys(SERVICES).filter(id => region.startsWith(id + '-')).sort((a, b) => b.length - a.length)[0];

const LEVEL = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 };
// Météo-France lists its bulletins by range, and Serre Chevalier's is with the southern Alps.
const LINKS = { 'FR-16': 'https://meteofrance.com/meteo-montagne/alpes-du-sud/risques-avalanche' };
const zone = (region, x = {}) => {
  const s = SERVICES[serviceOf(region)];
  return { name: NAMES[region] ?? s.name, center: s.name, id: serviceOf(region), eu: true, rated: s.rated, absent: s.absent, credit: s.credit || undefined, level: 0, link: LINKS[region] ?? s.link, advice: null, from: null, until: null, notice: null, ...x };
};
// The bulletin in force for a region now, or the last one that was. One already out that starts later goes in `next`,
// and the page changes over by itself.
export function current(bulletins, region, now = Date.now()) {
  const start = b => Date.parse(b.validTime.startTime), mine = bulletins.filter(b => b.regions?.some(r => r.regionID === region) && start(b));
  mine.sort((a, b) => start(b) - start(a) || Date.parse(b.publicationTime ?? 0) - Date.parse(a.publicationTime ?? 0)); // newest first
  const b = mine.find(b => start(b) <= now), first = mine.filter(b => start(b) > now).at(-1), then = first && mine.find(b => start(b) === start(first));
  const next = then && rate(then), z = zone(region, b && rate(b));
  return next?.level ? { ...z, next } : z;
}
function rate(b) {
  const iso = t => t && !isNaN(Date.parse(t)) ? new Date(t).toISOString() : null, until = iso(b.validTime.endTime);
  // A bulletin can rate two elevations or two halves of the day. The highest is shown, and the page says so.
  const level = until ? Math.max(0, ...(b.dangerRatings ?? []).map(d => LEVEL[d.mainValue] ?? 0)) : 0;
  return { level, from: iso(b.validTime.startTime), until };
}
// { zones, places } in the same form as the US ones. `old` is the last file: a service that does not answer keeps its
// last rating, which the page drops when it expires.
export async function europe(regions, old, now = Date.now(), load = get) {
  const places = {}, zones = {}, day = n => new Date(now + n * 864e5).toISOString().slice(0, 10);
  for (const g of regions) if (g.area === 'Europe') for (const r of g.resorts) if (AREAS[r.id]) places[r.id] = AREAS[r.id];
  const ids = [...new Set(Object.values(places))];
  // All at once, so that a server that is down cannot hold up the snow forecasts for long.
  await Promise.all([...new Set(ids.map(serviceOf))].map(async s => {
    const mine = ids.filter(id => serviceOf(id) === s);
    // A day's folder starts the evening before, and can hold a bulletin that began then.
    const [today, tomorrow] = SERVICES[s].rated ? await Promise.all([0, 1].map(d => load(`${FILES}/${day(d)}/${day(d)}-${s}.json`).then(j => j.bulletins).catch(e => { if (!d) console.error(`Avalanche danger, ${s}: ${e.message}`); }))) : [];
    const list = today || tomorrow ? [...today ?? [], ...tomorrow ?? []] : null;
    for (const id of mine) {
      if (!SERVICES[s].rated) { zones[id] = zone(id); continue; }
      const found = list && current(list, id, now), before = old?.zones?.[id];
      // `gone` says that nothing arrived, which is not the same as a service that gave no rating.
      zones[id] = found?.level || found?.next || today ? found : before?.rated ? before : zone(id, { gone: true });
    }
  }));
  return { zones, places };
}
