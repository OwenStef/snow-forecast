// Cat and heli skiing companies, for the Backcountry tab. British Columbia comes first, because that is where most of them are.
// Facts and links only, from each company's own site, checked on December 27, 2026 for winter 2026-27. Never copy their words, photos,
// maps or prices. Check them again every fall: change `season`, `checked` and `until`, and raise this file's ?v= in index.html.
// One line each: name | cat, heli or both | town | this winter | usual season | forecast | link | note.
// - This winter: the dates on its site, "yes" when the site shows it is running but gives no season dates, or "?" when nothing there
//   says so. "?" does not mean closed, and the page must not suggest that.
// - Forecast: a place in places.mjs and the miles to it in a straight line from the town, or 0 when the skiing is there. Left empty
//   when the skiing is far from every place we cover, or far from the town (Mica, Chatter Creek, most CMH lodges).
// Left out on purpose. Their sites say they stopped: Grand Targhee, Alaska Snowboard Guides, Powder Stagecoach (Castle Mountain).
// Nothing about it on their sites now: Powder Mountain (Utah), Chicago Ridge (Ski Cooper), Deer Valley. No working site: Sweetwater Heli,
// Whisper Ridge, H2O Guides, Wildhorse.
(() => {
const GROUPS = [
  ['Kootenays', 'Fernie, Nelson, Rossland, Kaslo and Nakusp', 'BC', `
Island Lake Lodge|cat|Fernie|Dec 11 to Apr 5||fernie 3|https://www.islandlakelodge.com/catskiing
Fernie Wilderness Adventures|cat|Fernie|yes||fernie 3|https://ferniewildernessadventures.com/
Baldface Lodge|cat|Nelson|yes|December to mid-April|whitewater 7|https://baldface.com/
Baldface Valhalla|cat|Passmore|yes|||https://baldface.com/valhalla/
Big Red Cats|cat|Rossland|yes|Dec 31 to late March|red-mountain 3|https://bigredcatskiing.com/
CMH Galena|heli|Trout Lake|yes|December to May||https://www.cmhheli.com/destinations/galena
CMH Kootenay|heli|Nakusp|yes|December to May||https://www.cmhheli.com/destinations/kootenay
Great Northern Snowcat Skiing|cat|Trout Lake|Dec 16 to Mar 31|||https://greatnorthernsnowcat.com/
Mt. Kirkup Cat, RED Mountain|cat|Rossland|?|mid-January to mid-March, Friday to Sunday|red-mountain 0|https://www.redresort.com/kirkupcat/|Single rides, not a guided tour
Retallack|cat|Nelson, about an hour north|Dec 11 to Apr 2|||https://www.retallack.com/
Selkirk Snowcat Skiing|cat|Meadow Creek|Dec 12 to Apr 3|||https://selkirksnowcatskiing.com/
Snowwater Heliskiing|heli|Nelson|Dec 28 to Apr 1||whitewater 7|https://snowwater.com/
Stellar Heliskiing|heli|Kaslo|yes|Dec 16 to Apr 10||https://stellarheliskiing.com/
White Grizzly Cat Skiing|cat|Meadow Creek|yes|mid-December to early April||https://whitegrizzly.com/`],
  ['Golden and the Purcells', 'Golden, Panorama and Radium Hot Springs', 'BC', `
Chatter Creek|cat|Golden, by helicopter from Donald|Dec 15 to Apr 2|||https://chattercreek.ca/
CMH Adamants|heli|Golden|yes|December to May||https://www.cmhheli.com/destinations/adamants
CMH Bobbie Burns|heli|Parson|yes|December to May||https://www.cmhheli.com/destinations/bobbie-burns
CMH Bugaboos|heli|Radium Hot Springs|yes|December to May||https://www.cmhheli.com/destinations/bugaboos
CMH Purcell|heli|Golden|yes|December to May|kicking-horse 5|https://www.cmhheli.com/destinations/purcell
Great Canadian Heliskiing|heli|Golden, toward Revelstoke|Dec 18 to Apr 5|||https://canadianheli-skiing.com/
Monster X, Panorama|cat|Panorama|yes|Thursday to Sunday through March|panorama 0|https://www.panoramaresort.com/planning/tickets-and-passes/monster-x|Rides to Taynton Bowl, not a guided tour
RK Heliski|heli|Panorama|Dec 19 to Apr 4||panorama 0|https://rkheliski.com/`],
  ['Revelstoke, Monashees and Okanagan', 'Revelstoke, Sicamous, Cherryville and Oliver', 'BC', `
Baldy Mountain Resort|cat|Oliver|from Jan 8, Friday to Sunday|||https://baldyresort.com/cat-skiing-baldy-mountain/
CMH Gothics|heli|North of Revelstoke|yes|December to May||https://www.cmhheli.com/destinations/gothics
CMH Monashees|heli|North of Revelstoke|yes|December to late March||https://www.cmhheli.com/destinations/monashees
CMH Revelstoke|heli|Revelstoke|yes|December to May|revelstoke 3|https://www.cmhheli.com/destinations/revelstoke
Eagle Pass Heli|heli|Revelstoke|Dec 21 to Mar 31||revelstoke 3|https://eaglepassheli.com/
Eleven Revelstoke Lodge|heli|Revelstoke|?|mid-December through March|revelstoke 3|https://elevenexperience.com/guided-adventures/skiing/heli-skiing/british-columbia
Flowline Lodge|cat|Westbridge|Dec 26 to Apr 4|||https://flowlinemountain.com/
Gostlin Keefer Lake Lodge|cat|Cherryville|Dec 16 to Mar 24|||https://keeferlakelodge.com/
K3 Cat Ski|cat|Sicamous or Revelstoke|Dec 28 to Mar 21|||https://www.k3catski.com/
Mica Heliskiing|heli|Meets in Kelowna|Dec 21 to Apr 9|||https://www.micaheli.com/
Monashee Powder Snowcats|cat|Cherryville|yes|||https://www.monasheepowder.com/
Mustang Powder|cat|Malakwa|Dec 5 to Apr 8|||https://www.mustangpowder.com/
Selkirk Tangiers Heli Skiing|heli|Revelstoke|Dec 20 to Apr 10||revelstoke 3|https://selkirk-tangiers.com/`],
  ['Cariboos and Robson Valley', 'Blue River, Valemount and Williams Lake', 'BC', `
Bearpaw Heli-Skiing|heli|Sinclair Mills|Dec 30 to Apr 3|||https://bearpawheliskiing.com/
Cariboo Snowcat Skiing|cat|Tete Jaune Cache|?|||https://cariboocatskiing.com/
CMH Cariboos|heli|Valemount|yes|December to May||https://www.cmhheli.com/destinations/cariboos
CMH Valemount|heli|Valemount|yes|December to May||https://www.cmhheli.com/destinations/valemount
Crescent Spur Heli-Skiing|heli|Crescent Spur|Jan 2 to Apr 10|||https://crescentspur.com/
Mike Wiegele Heli-Skiing|heli|Blue River|Dec 5 to Apr 10|||https://www.wiegele.com/
Silvertip Lodge Heli Skiing|heli|Williams Lake, then by helicopter|Jan 10 to Apr 2|||https://silvertipheliskiing.com/`],
  ['Whistler and the Coast Mountains', 'Whistler, Pemberton, Gold Bridge and Bella Coola', 'BC', `
Backcountry Snowcats|cat|Pemberton|yes|||https://snowcats.ca/
Bella Coola Heli Sports, Tweedsmuir and Eagle lodges|heli|Bella Coola|Jan 2 to Apr 10|||https://www.bellacoolaheliskiing.com/
Bella Coola Heli Sports, MV Cascadia|heli|On a boat in the Great Bear Rainforest|?|||https://www.bellacoolaheliskiing.com/destinations/mv-cascadia/
Bella Coola Heli Sports, Sand Creek Ranch|heli|Cariboo Chilcotin|?|||https://www.bellacoolaheliskiing.com/destinations/sand-creek-ranch/
Bella Coola Heli Sports, Whistler|heli|Whistler|?|||https://www.bellacoolaheliskiing.com/destinations/whistler/
Coast Range Heli-Skiing|heli|Whistler|?||whistler-blackcomb 3|https://coastrange.com/
Great Bear Heli Skiing|heli|Kimsquit|?|||https://www.greatbearheliskiing.com/
Powder Mountain Heli-Skiing & Cat-Skiing|both|Whistler|Dec 17 to Mar 30||whistler-blackcomb 3|https://powdermountaincatskiing.com/
Tyax Lodge & Heliskiing|heli|Gold Bridge|Jan 9 to Apr 3|||https://tyax.com/
Whistler Heli-Skiing|heli|Whistler|Dec 10 to Apr 11||whistler-blackcomb 3|https://www.whistlerblackcomb.com/explore-the-resort/activities-and-events/whistler-heli-skiing/whistler-heli-skiing.aspx`],
  ['Northern BC', 'Terrace, Smithers and Stewart', 'BC', `
Last Frontier Heliskiing, Bell 2 Lodge|heli|Bell II|from Dec 31|late December to late April||https://www.lastfrontierheli.com/
Last Frontier Heliskiing, Ripley Creek|heli|Stewart|Jan 6 to Apr 12|||https://www.lastfrontierheli.com/heliskiing-tours/
Northern Escape Heli-Skiing|both|Terrace|Jan 1 to Mar 26|December to April||https://www.neheliskiing.com/
Skeena Cat Skiing|cat|Smithers, then by helicopter|Jan 7 to Mar 29|||https://skeenacatskiing.ca/
Skeena Heliskiing|heli|Kispiox|Jan 14 to Apr 8|||https://skeenaheliskiing.com/
White Wilderness Heliskiing|heli|Terrace|Jan 1 to Apr 16|||https://www.wwheliski.com/usca/`],
  ['California and Nevada', '', '', `
Pacific Crest Snowcats|cat|Truckee, California|yes||palisades-tahoe 10|https://pacificcrestsnowcats.com/tours-and-rates/
Ruby Mountain Heli|heli|Lamoille, Nevada|Jan 14 to Apr 1||lamoille-canyon 10|https://helicopterskiing.com/`],
  ['Oregon and Washington', '', '', `
Anthony Lakes Cat Trips|cat|North Powder, Oregon|yes||anthony-lakes 0|https://anthonylakes.com/winter/cat-trips/
Cascade Powder Guides|cat|Leavenworth, Washington|?||stevens-pass 22|https://www.cascadepowderguides.com/
Cat Ski Mt. Bailey|cat|Diamond Lake, Oregon|?|early January to March|mount-bailey 0|https://swsmtns.com/?p=244925
North Cascade Heli|heli|Mazama, Washington|yes||washington-pass 12|https://heli-ski.com/`],
  ['Idaho', '', '', `
Brundage Snowcat Adventures|cat|McCall|yes||brundage 0|https://brundage.com/snowcat
Schweitzer Backcountry Adventures|cat|Sandpoint|until Mar 31||schweitzer 0|https://www.schweitzer.com/things-to-do/schweitzer-backcountry-adventures/
Selkirk Powder Company|cat|Coolin|?||schweitzer 13|https://selkirkpowder.com/products/snowcat-assisted-backcountry-touring
Soldier Mountain Cat Skiing|cat|Fairfield|Nov 27 to Apr 3||soldier-mountain 0|https://soldiermountain.com/backcountryskiing/
Sun Valley Heli Ski|heli|Sun Valley|yes||sun-valley 2|https://www.sunvalleyheliski.com/`],
  ['Montana and Wyoming', '', '', `
Great Northern Powder Guides|cat|Olney, Montana|Dec 26 to Mar 13||whitefish 11|https://greatnorthernpowderguides.com/
Green Mountain, Brush Creek Ranch|cat|Saratoga, Wyoming|?|late December to mid-April||https://brushcreekranch.com/green-mountain
High Mountain Heli|heli|Jackson, Wyoming|yes||jackson-hole 9|https://www.heliskijackson.com/`],
  ['Utah', '', '', `
Diamond Peaks Heli-Ski Adventures|heli|Ogden Valley|?||powder-mountain 6|https://www.diamondpeaks.com/
Park City Powder Cats|cat|Oakley|Dec 23 to Apr 4||trial-lake 19|https://pccats.com/
Powderbird Helicopter Skiing|heli|Snowbird|yes||snowbird 0|https://www.snowbird.com/guiding-lessons/powderbird-helicopter-skiing/utah-trips/
Snowbird Snowcat Skiing|cat|Snowbird|Jan 9 to Apr 11||snowbird 0|https://snowbird.com/guiding-tours/snowcat-skiing`],
  ['Colorado', '', '', `
Aspen Powder Tours|cat|Aspen|Nov 26 to Apr 18||aspen-mountain 0|https://www.aspensnowmass.com/visit/activities/winter/aspen-powder-tours
Devil’s Thumb Ranch CatSki|cat|Tabernash|?|February to the end of the season|winter-park 9|https://www.devilsthumbranch.com/activity/devils-thumb-ranch-catski-backcountry-experience/
Eleven Irwin|cat|Crested Butte|Dec 18 to Apr 5||kebler-pass 6|https://elevenexperience.com/guided-adventures/skiing/cat-skiing/colorado
Jones Pass Guides|cat|Empire|yes|December to April|jones-pass 0|https://www.jonespassguides.com/
Keystone Guided Cat Skiing|cat|Keystone|?||keystone 0|https://www.keystoneresort.com/plan-your-trip/confirmation/activities-confirmation-info.aspx
Loveland Snowcat Tours|cat|Georgetown|?|Friday to Sunday when there is enough snow|loveland 0|https://skiloveland.com/snowcattours/
Monarch Cat Skiing|cat|Monarch|yes||monarch 0|https://skimonarch.com/cat-skiing/
Purgatory Snowcat Adventures|cat|Durango|Jan 1 to Mar 31||purgatory 0|https://www.purgatory.ski/cat-skiing-adventure/
Silverton Mountain|heli|Silverton|Dec 31 to Mar 28||silverton-mountain 0|https://silvertonmountain.com/experience/heli/
Silverton Powdercats|cat|Silverton|yes|early January to March|molas-pass 0|https://www.silvertonpowdercats.com/
Steamboat Powdercats|cat|Steamboat Springs|Dec 23 to Mar 31||buffalo-pass 0|https://www.steamboatpowdercats.com/
Telluride Helitrax|heli|Telluride|?|late December to early April|telluride 2|https://www.helitrax.com/
Vail Powder Guides|cat|Vail Pass|?|early January to early April|vail-pass 0|https://vailpowderguides.com/`],
  ['Alaska', '', '', `
Alaska Backcountry Guides|heli|Valdez|Feb 21 to May 1||thompson-pass 21|https://alaskabackcountryguides.com/backcountry-skiing-heliskiing
Alaska Heliskiing|heli|Haines|?|Feb 1 to May 3||https://www.alaskaheliskiing.com/
Alaska Mountain Guides|heli|Haines|from Mar 9|||https://alaskamountainguides.com/tour-page/alaska-heli-ski-snowboarding/
Black Ops Valdez|both|Valdez|Feb 21 to May 2||thompson-pass 21|https://blackopsvaldez.com/
Chugach Powder Guides|both|Girdwood|yes|mid-January through April|alyeska 3|https://www.chugachpowderguides.com/
Majestic Heli Ski|heli|Glacier View|yes|February to April||https://majesticheliski.com/
Points North Heli-Adventures|heli|Cordova|Feb 20 to Apr 24|||https://www.alaskaheliski.com/
SEABA|heli|Haines|?|||https://seaba-heli.com/
Tordrillo Mountain Lodge|heli|Anchorage, then by plane|Feb 12 to May 1|||https://www.tordrillomountainlodge.com/reservations/
Triple Point Expeditions|heli|Palmer|Feb 13 to Apr 24|||https://triplepointexpeditions.com/
Valdez Heli-Ski Guides|heli|Thompson Pass|Feb 20 to May 1||thompson-pass 0|https://www.valdezheliskiguides.com/`],
  ['Alberta and Yukon', '', '', `
KPOW Cat Skiing, Fortress Mountain|cat|Kananaskis, Alberta|from Dec 1||nakiska 8|https://www.skifortress.com/kpow-cat-skiing
Yukon Heliski|heli|Whitehorse, Yukon|?|March and April||https://www.yukonheliski.com/`],
  ['Michigan and Maine', '', '', `
Burnt Mountain Cat Skiing, Sugarloaf|cat|Carrabassett Valley, Maine|?|only when scheduled|sugarloaf 0|https://www.sugarloaf.com/winter-activities/cat-skiing
Voodoo Mountain, Mount Bohemia|cat|Lac La Belle, Michigan|yes|Wednesday, Thursday, Saturday and Sunday|mount-bohemia 3|https://www.mtbohemia.com/how-to-reserve-cat-skiing/|Mount Bohemia passholders only`],
];
const KINDS = { cat: 'Cat skiing', heli: 'Heli skiing', both: 'Cat and heli skiing' };
const LIST = GROUPS.flatMap(([group, , bc, rows]) => rows.trim().split('\n').map(l => {
  const [name, kind, town, now, usual, near, url, note = ''] = l.split('|'), [id, miles] = near.split(' ');
  return { name, kind, town, now, usual, near: id || null, miles: +miles || 0, url, note, group, bc: !!bc };
}));
const until = '2027-07-01';
// The line about its season. Once this winter is over, the dates above are old, so only the usual season is left.
function season(o, today) {
  const usual = o.usual ? `Usually ${o.usual}` : '';
  if (today >= until) return usual || 'See its site for dates';
  const now = o.now === '?' ? 'This winter not confirmed' : o.now === 'yes' ? 'Running this winter' : `This winter: ${o.now}`;
  return usual ? `${now}. ${usual}` : now;
}
// kind '' is all of them. One that does both is on either list.
const of = kind => LIST.filter(o => !kind || o.kind === kind || o.kind === 'both');
// Every word typed has to start a word of its name, town, area or type. norm is the search's own, from extras.js.
function find(q, norm) {
  const words = norm(q).split(' ').filter(Boolean);
  return norm(q).length < 2 ? [] : LIST.filter(o => { const t = ' ' + norm(`${o.name} ${o.town} ${o.group} ${KINDS[o.kind]} ${o.kind === 'heli' ? 'helicopter' : 'snowcat catskiing'} ${o.bc ? 'British Columbia BC' : ''}`); return words.every(w => t.includes(' ' + w)); });
}
globalThis.Cats = { LIST, GROUPS: GROUPS.map(([name, about, bc]) => ({ name, about, bc: !!bc })), KINDS, checked: 'December 27, 2026', until, season, of, find };
})();
