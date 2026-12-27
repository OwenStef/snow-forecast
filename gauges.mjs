// Snow measurements that forecasts outside the West are graded against. They change no forecast.
// US: volunteers (CoCoRaHS) and Weather Service observers, read once a day, from NOAA's GHCN-Daily archive, which runs about 6 days
// behind. British Columbia: the province's hourly sensors, which weigh the snow on the ground.
// Picked in December 2026: within 10 miles of the place and 1,000 ft of its slopes, 20 or more reports from December 1 to 26, read at
// a steady hour, the 3 closest for each place. A station near two places speaks for the closest one.
// region | place | station | name | feet | hours from UTC, standard time | hour it is read (24 = midnight)
const LIST = `
bc-new-england|ammonoosuc-ravine|USC00273535|Gray Knob|4373|-5|6
bc-new-england|braintree-mountain|US1VTOG0010|Braintree 2.8 SW|1611|-5|7
bc-new-england|camels-hump|US1VTCH0007|Huntington 1.1 E|991|-5|7
bc-new-england|camels-hump|US1VTCH0013|Richmond 3.4 SSE|733|-5|7
bc-new-england|camels-hump|USC00435490|Nashville 1 E|755|-5|7
bc-new-england|crescent-ridge-glade|USC00270690|Berlin|920|-5|7
bc-new-england|dutch-hill|US1VTBN0012|Stamford 5.0 NNE|2238|-5|16
bc-new-england|maple-villa-glade|US1NHCR0015|Jackson 3.7 NW|1166|-5|7
bc-new-england|mount-cardigan|US1NHGR0001|Bristol 0.4 SSE|502|-5|7
bc-new-england|oquossoc-glade|USC00177039|Rangeley 2 NW|1780|-5|7
bc-new-england|oquossoc-glade|USC00177037|Rangeley|1530|-5|7
bc-new-england|ski-tow-glade|USC00434748|Lunenburg 2 NNW|1472|-5|7
bc-new-england|ski-tow-glade|US1NHCS0019|Carroll 4.6 NE|1728|-5|7
bc-new-england|ski-tow-glade|USC00276365|Northumberland|1112|-5|8
bc-new-england|west-side-glade|USC00275995|North Conway|522|-5|8
bc-new-england|west-side-glade|US1NHCR0011|North Conway 1.4 SSW|512|-5|7
bc-new-england|willoughby-state-forest|US1VTOL0037|Brownington 4.7 ESE|1467|-5|8
mid-atlantic|beech-mountain|USC00310645|Beech Mountain|5060|-5|7
mid-atlantic|blue-mountain-pa|US1PALH0017|Schnecksville 1.7 ENE|655|-5|8
mid-atlantic|camelback|US1PAMN0016|Mount Pocono 0.7 N|1890|-5|7
mid-atlantic|camelback|USC00368596|East Stroudsburg|471|-5|24
mid-atlantic|massanutten|US1VARH0023|Harrisonburg 9.2 NE|1224|-5|7
mid-atlantic|mountain-creek|US1NJSS0069|Vernon Twp 3.8 WSW|592|-5|7
mid-atlantic|mountain-creek|USC00283706|Highland Lakes 1Sw|1363|-5|5
mid-atlantic|mountain-creek|US1NJSS0007|Hardyston Twp 3.2 SE|1061|-5|7
mid-atlantic|seven-springs|US1PASM0001|Hidden Valley 0.3 ENE|2750|-5|5
mid-atlantic|seven-springs|USC00363928|Hidden Valley|2876|-5|8
mid-atlantic|seven-springs|USC00362183|Donegal 2 NW|1800|-5|7
mid-atlantic|sugar-mountain|USC00313566|Grandfather Mtn Museum|4678|-5|11
mid-atlantic|sugar-mountain|USC00310506|Banner Elk|3730|-5|8
mid-atlantic|sugar-mountain|US1NCWT0080|Blowing Rock 2.4 WNW|3726|-5|8
mid-atlantic|timberline-mountain|USC00462211|Davis 3Se|3735|-5|7
mid-atlantic|timberline-mountain|USC00461397|Canaan Valley #2|3254|-5|7
midwest|afton-alps|US1MNWG0233|Lakeland 0.7 SSW|719|-6|8
midwest|afton-alps|US1WISC0065|Hudson 0.8 NNE|878|-6|8
midwest|afton-alps|US1MNDK0104|Hastings 1.6 NW|856|-6|7
midwest|big-powderhorn|USC00204105|Ironwood #2|1520|-6|7
midwest|big-powderhorn|US1WIIR0009|Hurley 1.0 NE|1492|-6|7
midwest|big-powderhorn|USC00204104|Ironwood|1430|-6|7
midwest|boyne-mountain|USC00202381|East Jordan|587|-5|8
midwest|cascade-mountain|US1WICB0004|Portage 5.7 WSW|816|-6|6
midwest|cascade-mountain|USC00476718|Portage Wwtp|785|-6|7
midwest|crystal-mountain-mi|US1MIBZ0001|Benzonia 5.3 S|805|-5|9
midwest|crystal-mountain-mi|USC00200758|Beulah 7Ssw|773|-5|8
midwest|granite-peak|US1WIMT0024|Wausau 2.4 W|1200|-6|8
midwest|granite-peak|USW00014897|Wausau Asos|1201|-6|24
midwest|granite-peak|USC00478969|Wausau Wsaw Tv|1197|-6|24
midwest|lutsen|US1MNCK0003|Tofte 4.9 NE|927|-6|7
midwest|lutsen|US1MNCK0031|Tofte 0.9 SW|620|-6|7
midwest|marquette-mountain|US1MIMQ0030|Marquette 6.1 SSW|1247|-5|9
midwest|marquette-mountain|US1MIMQ0016|Marquette 0.4 ESE|700|-5|8
midwest|marquette-mountain|USW00014838|Marquette|613|-5|8
midwest|perfect-north-slopes|US1INDR0015|Lawrenceburg 3.1 WNW|831|-5|8
midwest|perfect-north-slopes|US1OHHM0075|Cleves 0.7 NNE|667|-5|7
midwest|spirit-mountain|US1MNSL0348|Duluth 9.6 SW|1155|-6|5
midwest|spirit-mountain|US1MNSL0314|Proctor 0.6 NNE|1316|-6|9
midwest|spirit-mountain|US1WIDG0018|Superior 3.7 WNW|641|-6|8
midwest|terry-peak|US1SDLW0006|Lead 5.5 SSW|5879|-7|7
midwest|terry-peak|USC00394834|Lead|5112|-7|9
midwest|the-highlands|US1MIEM0005|Harbor Springs 0.7 ENE|684|-5|7
midwest|the-highlands|USC00206510|Petoskey Ncmc|748|-5|8
midwest|the-highlands|USC00206507|Petoskey|599|-5|8
midwest|welch-village|US1MNGH0021|Welch 1.8 ENE|971|-6|7
midwest|welch-village|US1MNGH0077|Welch 4.1 SW|895|-6|7
midwest|welch-village|USC00216822|Red Wing Dam 3|683|-6|6
midwest|whitecap-mountains|US1WIIR0003|Pence 0.1 E|1637|-6|7
midwest|whitecap-mountains|US1WIIR0008|Saxon 3.8 W|1011|-6|7
new-england|berkshire-east|US1MAFR0017|Buckland 1.8 ESE|930|-5|8
new-england|berkshire-east|US1MAHS0007|Plainfield 2.2 SW|1388|-5|7
new-england|berkshire-east|US1MAFR0031|Colrain 3.7 WNW|738|-5|7
new-england|dartmouth-skiway|US1VTOG0016|Strafford 2.4 SSE|1022|-5|7
new-england|gunstock|USC00274480|Lakeport 2|500|-5|7
new-england|gunstock|US1NHBK0034|Laconia 2.8 SSE|497|-5|7
new-england|jiminy-peak|US1MABE0036|Cheshire 2.6 N|1136|-5|7
new-england|jiminy-peak|US1MABE0021|Cheshire 0.5 NNW|980|-5|7
new-england|mount-sunapee|US1NHMR0070|New London 0.8 S|1238|-5|5
new-england|mount-sunapee|US1NHMR0063|Sutton Mills 0.1 ENE|745|-5|7
new-england|sugarloaf|USC00174324|Kingfield|598|-5|7
new-england|wachusett|US1MAWR0044|Westminster 0.6 WSW|1064|-5|6
new-england|wachusett|US1MAWR0056|Sterling 4.3 NW|771|-5|7
new-england|wachusett|USC00190190|Ashburnham|1108|-5|7
new-york|bristol-mountain|US1NYON0017|Canandaigua 4.6 S|842|-5|9
new-york|bristol-mountain|US1NYYT0008|Middlesex 3.5 S|940|-5|9
new-york|bristol-mountain|US1NYON0027|Canandaigua 2.6 S|789|-5|7
new-york|gore-mountain|USC00305925|North Creek 5 SE|890|-5|7
new-york|greek-peak|US1NYCR0001|Freetown 1.0 NE|1564|-5|7
new-york|greek-peak|US1NYTM0005|Freeville 1.5 NE|1073|-5|7
new-york|holiday-valley|USC00304808|Little Valley|1625|-5|7
new-york|whiteface|USC00304555|Lake Placid 2 S|1888|-5|7
vermont|burke-mountain|USC00432314|East Haven|1000|-5|7
vermont|burke-mountain|US1VTCL0035|Lyndonville 1.8 N|999|-5|8
vermont|burke-mountain|US1VTCL0018|Wheelock 1.6 S|1159|-5|7
vermont|magic-mountain-vt|US1VTBN0003|Landgrove 1.1 NNE|1809|-5|8
vermont|magic-mountain-vt|USC00436335|Peru|1700|-5|7
vermont|middlebury-snowbowl|USC00437612|South Lincoln|1341|-5|7
vermont|smugglers-notch|USC00434261|Jeffersonville|1163|-5|7
vermont|smugglers-notch|US1VTCH0057|Underhill 3.6 ESE|1107|-5|7
vermont|smugglers-notch|US1VTCH0004|Underhill 4.4 NNE|936|-5|7
vermont|sugarbush|USC00430921|Bristol|533|-5|7
canada-bc|whistler-blackcomb|3A20P|Callaghan Creek|3337|-8|24
canada-bc|revelstoke|2A06P|Mount Revelstoke|6070|-8|24
canada-bc|fernie|2C09Q|Morrissey Ridge|6102|-8|24
canada-bc|silverstar|2F10P|Silver Star Mountain|6037|-8|24
canada-bc|cypress-mountain|3A09P|Palisade Lake|2953|-8|24`;
export const GAUGES = LIST.trim().split('\n').map(line => {
  const [region, area, id, name, ft, zone, hour] = line.split('|');
  return { region, area, id, name, elevation: +ft, zone: +zone, hour: +hour };
});
export const EAST = GAUGES.filter(g => g.id.startsWith('US')), BC = GAUGES.filter(g => !g.id.startsWith('US'));
const DAY = 864e5, HOUR = 36e5, date = t => new Date(t).toISOString().slice(0, 10), round = (x, n) => +x.toFixed(n);

// Both return { day the 24 hours began: { station: [water, gain in snow water, new snow] } }, in inches, with null for what was not measured.
// A report covers the 24 hours before it was read. No report is not the same as no snow, so it is left out. So are values that NOAA
// flags as doubtful, or as missing and presumed zero, and any read over 2 hours from the usual time.
export function reports(rows) {
  const out = {}, by = new Map(EAST.map(g => [g.id, g]));
  for (const r of rows) {
    const g = by.get(r.STATION);
    if (!g) continue;
    const value = (key, unit) => {
      if (r[key] == null || !String(r[key]).trim()) return null;
      const [m, q, , at] = String(r[key + '_ATTRIBUTES'] ?? '').split(','), hour = at ? Math.floor(at / 100) || 24 : g.hour;
      return m === 'P' || q || Math.abs(hour - g.hour) > 2 ? null : round(r[key] / unit, 2);
    };
    const water = value('PRCP', 254), snow = value('SNOW', 25.4);
    if (water != null || snow != null) (out[date(Date.parse(r.DATE) - (g.hour === 24 ? 0 : DAY))] ??= {})[g.id] = [water, null, snow];
  }
  return out;
}
// Hourly snow water in mm, one column for each station, times in UTC. Falling numbers are melt, not snow.
export function sensors(csv, from, to) {
  const [head, ...lines] = csv.trim().split(/\r?\n/).map(l => l.split(',')), out = {}, at = new Map(lines.map(l => [Date.parse(l[0].replace(' ', 'T') + 'Z'), l]));
  for (const g of BC) {
    const col = head.findIndex(h => h.startsWith(g.id + ' '));
    if (col < 0) continue;
    const read = t => { const v = at.get(t)?.[col]; return v ? +v : NaN; };
    for (let d = Date.parse(from); d <= Date.parse(to); d += DAY) {
      const gain = (read(d + DAY - g.zone * HOUR) - read(d - g.zone * HOUR)) / 25.4;
      if (Math.abs(gain) < 10) (out[date(d)] ??= {})[g.id] = [null, Math.max(0, round(gain, 2)), null];
    }
  }
  return out;
}

const ask = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`HTTP ${r.status} from ${new URL(url).host}`); return r; };
// The two sources fail apart. Days outside from..to never count.
export async function measured(from, to, log = console.error) {
  const q = new URLSearchParams({ dataset: 'daily-summaries', stations: EAST.map(g => g.id).join(), startDate: from, endDate: date(Date.parse(to) + DAY), dataTypes: 'PRCP,SNOW', includeAttributes: 'true', format: 'json' });
  const got = await Promise.all([
    ask('https://www.ncei.noaa.gov/access/services/data/v1?' + q).then(r => r.json()).then(reports),
    ask('https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/SW.csv').then(r => r.text()).then(t => sensors(t, from, to)),
  ].map(p => p.catch(e => { log(`Grading outside the West: ${e.message}`); return {}; })));
  const out = {};
  for (const list of got) for (const [day, v] of Object.entries(list)) if (day >= from && day <= to) out[day] = { ...out[day], ...v };
  return out;
}
