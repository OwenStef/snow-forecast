// Which ski areas in places.mjs are on each season pass, for the filter on the Regions tab. Names only, never logos.
// From each pass's own site, checked on December 27, 2026 for winter 2026-27. Check them again every fall: change `season`
// and `ids`, and raise this file's ?v= in index.html.
// - Epic: epicpass.com/regions.aspx, its pages for Europe and Japan, and the partner page (Telluride, Resorts of the Canadian Rockies).
// - Ikon: ikonpass.com/en/opening-closing-dates, plus its Bonus Mountains (Tamarack, Snowy Range, Jiminy Peak). Myoko Suginohara
//   is not Myoko Akakura, so that one is left out. Mt.T is Tanigawadake Tenjindaira and Nekoma was Alts Bandai.
// - Indy: indyskipass.com/our-resorts. Allied resorts (Whiteface, Gore, Belleayre) only give a discount, and cross-country centers
//   are not ski areas here, so both are left out. So is Sälen: the pass covers Stöten, a different hill nearby.
(() => {
const ids = text => text.trim().split(/\s+/);
globalThis.Passes = { season: '2026–27', list: {
  epic: { name: 'Epic', url: 'https://www.epicpass.com/regions.aspx', ids: ids(`
    northstar heavenly kirkwood stevens-pass park-city vail beaver-creek breckenridge keystone crested-butte telluride
    afton-alps stowe okemo mount-snow wildcat attitash mount-sunapee hunter-mountain seven-springs
    whistler-blackcomb fernie kicking-horse kimberley nakiska mont-sainte-anne stoneham
    rusutsu happo-one hakuba-goryu-and tsugaike-kogen hakuba-cortina
    val-thorens courchevel meribel verbier andermatt crans-montana madonna-di-campiglio
    st-anton lech-zurs solden mayrhofen hintertux saalbach kitzsteinhorn`) },
  ikon: { name: 'Ikon', url: 'https://www.ikonpass.com/en/destinations', ids: ids(`
    palisades-tahoe alpine-meadows sierra-at-tahoe mammoth-mountain june-mountain big-bear-mountain snow-valley
    mt-bachelor crystal-mountain snoqualmie alpental alyeska sun-valley schweitzer tamarack
    alta snowbird brighton solitude deer-valley snowbasin
    copper-mountain arapahoe-basin winter-park steamboat aspen-snowmass aspen-mountain aspen-highlands eldora
    jackson-hole big-sky snowy-range taos-ski-valley lutsen granite-peak boyne-mountain the-highlands
    killington pico sugarbush stratton loon sunday-river sugarloaf jiminy-peak blue-mountain-pa camelback snowshoe
    revelstoke red-mountain sun-peaks silverstar panorama cypress-mountain lake-louise banff-sunshine mt-norquay
    mont-tremblant le-massif blue-mountain-on
    niseko-united furano shiga-kogen madarao lotte-arai tanigawadake-tenjindaira zao-onsen alts-bandai appi-kogen
    chamonix megeve zermatt st-moritz ischgl kitzbuhel cortina-dampezzo val-gardena alta-badia kronplatz arabba
    cervinia courmayeur la-thuile monterosa grandvalira pal-arinsal ordino-arcalis`) },
  indy: { name: 'Indy', url: 'https://www.indyskipass.com/our-resorts', ids: ids(`
    donner-ski-ranch bear-valley dodge-ridge china-peak mt-shasta-ski-park mountain-high
    mt-hood-meadows white-pass hoodoo degrees-north bluewood eaglecrest arctic-valley
    brundage tamarack soldier-mountain pomerelle silver-mountain pebble-creek kelly-canyon magic-mountain
    beaver-mountain eagle-point loveland sunlight powderhorn snow-king red-lodge montana-snowbowl lost-trail showdown
    spirit-mountain whitecap-mountains big-powderhorn marquette-mountain nubs-nob crystal-mountain-mi terry-peak
    jay-peak smugglers-notch bolton-valley burke-mountain magic-mountain-vt middlebury-snowbowl
    cannon waterville-valley saddleback berkshire-east dartmouth-skiway greek-peak
    wisp massanutten wintergreen cataloochee big-white mount-washington apex-mountain castle-mountain mont-sutton owls-head
    kamui-ski-links geto-kogen avoriaz obertauern baqueira-beret riksgransen hafjell`) },
} };
})();
