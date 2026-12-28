// Best ski day, forecast changes and storm odds. Plain functions, shared by the page and the tests.
(() => {
const ELEVS = ['base', 'mid', 'summit'], DAY = 864e5, HOUR = 36e5;
const plus = (date, n) => new Date(Date.parse(date + 'T12:00Z') + n * DAY).toISOString().slice(0, 10);
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Drops the days that are over, by the region's own calendar, so that day 0 is always today: for a forecast that is
// days old, and for the hours between midnight and the next refresh. Every resort needs its blend first.
function advance(d, now = Date.now()) {
  const today = new Date(now).toLocaleDateString('en-CA', { timeZone: d.tz }), off = gap(d.start, today);
  if (!(off > 0)) return false;
  const cut = o => { for (const k in o) if (Array.isArray(o[k])) o[k] = o[k].slice(off * 2); };
  for (const r of d.resorts) { cut(r.blend); cut(r.wx); Object.values(r.models).forEach(cut); if (r.nws) r.nws.snow = r.nws.snow.slice(off * 2); }
  d.start = today;
  return true;
}

// Names as people type them: no accents, capitals or periods, a hyphen is a space, and Mount is Mt.
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/&/g, ' and ').replace(/[-‐–]/g, ' ')
  .replace(/[^\p{L}\p{N} ]/gu, '').replace(/\bmount\b/g, 'mt').replace(/\bsaint\b/g, 'st').replace(/\bsainte\b/g, 'ste').replace(/ +/g, ' ').trim();
// How many letters differ between two words
function slips(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce((out, up, j) => [...out, j ? Math.min(up + 1, out[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length];
}
// Towns, passes and other names near a place, for the search.
const CLOSE = {
  'donner summit': ['sugar-bowl', 'boreal', 'donner-ski-ranch', 'soda-springs', 'donner-pass', 'castle-peak'], 'tahoe city': ['palisades-tahoe', 'alpine-meadows', 'homewood', 'jakes-peak'], 'olympic valley': ['palisades-tahoe'],
  'echo summit': ['sierra-at-tahoe', 'echo-peak', 'waterhouse-peak'], 'incline village': ['diamond-peak', 'mt-rose', 'tamarack-peak'], stateline: ['heavenly'], 'mammoth lakes': ['mammoth-mountain', 'mammoth-lakes-basin'], 'mt shasta': ['mt-shasta-ski-park', 'mount-shasta-avalanche-gulch'],
  'snoqualmie pass': ['snoqualmie', 'alpental', 'commonwealth-basin', 'alpental-valley'], leavenworth: ['stevens-pass', 'skyline-lake'], wenatchee: ['mission-ridge'], bellingham: ['mt-baker', 'artist-point'], 'government camp': ['timberline', 'mt-hood-skibowl', 'mt-hood-meadows', 'mount-hood-south-side'],
  'mt hood': ['timberline', 'mt-hood-meadows', 'mt-hood-skibowl', 'mount-hood-south-side', 'tilly-jane'], 'crater lake': ['crater-lake-rim'],
  'west yellowstone': ['lionhead', 'bacon-rind', 'big-sky'], 'island park': ['lionhead'], ketchum: ['sun-valley', 'galena-summit'], mccall: ['brundage', 'tamarack', 'lick-creek-summit'], sandpoint: ['schweitzer', 'roman-nose'], kellogg: ['silver-mountain'], stanley: ['banner-summit', 'redfish-lake'], 'idaho city': ['mores-creek-summit'],
  driggs: ['grand-targhee', 'teton-canyon'], victor: ['teton-pass', 'grand-targhee'], jackson: ['jackson-hole', 'snow-king', 'teton-pass'], kalispell: ['whitefish', 'blacktail-mountain', 'jewel-basin'], missoula: ['montana-snowbowl', 'discovery', 'lolo-pass'],
  'cottonwood canyon': ['alta', 'snowbird', 'brighton', 'solitude'], 'little cottonwood': ['alta', 'snowbird', 'white-pine-canyon', 'grizzly-gulch'], 'big cottonwood': ['brighton', 'solitude', 'butler-fork', 'days-fork'], ogden: ['snowbasin', 'powder-mountain', 'nordic-valley', 'ben-lomond'], logan: ['beaver-mountain', 'tony-grove', 'franklin-basin'], provo: ['sundance', 'timpanogos'],
  frisco: ['copper-mountain', 'keystone', 'breckenridge'], silverthorne: ['keystone', 'copper-mountain', 'breckenridge', 'arapahoe-basin'], dillon: ['keystone', 'arapahoe-basin', 'breckenridge'], 'glenwood springs': ['sunlight'], durango: ['purgatory'], 'pagosa springs': ['wolf-creek', 'wolf-creek-pass-co'], gunnison: ['crested-butte', 'monarch'], salida: ['monarch'], 'grand junction': ['powderhorn'], leadville: ['ski-cooper', 'copper-mountain'],
  hakuba: ['happo-one', 'hakuba-goryu-and', 'tsugaike-kogen', 'hakuba-cortina'],
};
// Other names of one place: nearby towns, landmarks, old and short names, and common misspellings.
const NAMES = {
  'palisades-tahoe': ['Olympic Valley', 'KT-22', 'Squaw Valley USA', 'Squaw Alpine', 'Squaw Valley Alpine Meadows', 'Squaw Vally'], northstar: ['Northstar California', 'Northstar at Tahoe'],
  heavenly: ['Stateline NV', 'Heavenly Valley'], 'sierra-at-tahoe': ['Twin Bridges CA', 'Sierra Ski Ranch'], boreal: ['Woodward Tahoe'], homewood: ['Tahoma'], 'mt-rose': ['Slide Mountain'],
  'diamond-peak': ['Incline Village', 'Ski Incline'], 'mammoth-mountain': ['Mammoth Lakes', 'Mammoth Mt'], 'june-mountain': ['June Mt'], 'bear-valley': ['Arnold CA'],
  'dodge-ridge': ['Pinecrest', 'Twain Harte', 'Long Barn', 'Sonora CA'], 'china-peak': ['Huntington Lake', 'Shaver Lake', 'Sierra Summit'],
  'mt-shasta-ski-park': ['McCloud', 'Dunsmuir', 'Weed CA', 'Mt Shata'], 'big-bear-mountain': ['Big Bear Lake', 'Big Bear City', 'Snow Summit', 'Goldmine'],
  'snow-valley': ['Running Springs', 'Lake Arrowhead', 'Green Valley Lake', 'Arrowbear Lake'], 'mountain-high': ['Wrightwood', 'Holiday Hill', 'Ski Sunrise'],
  'mt-bachelor': ['Sunriver', 'Bachelor Butte'], 'mt-hood-meadows': ['Parkdale', 'Hood River'], timberline: ['Timberline Lodge'],
  'anthony-lakes': ['North Powder', 'Baker City', 'La Grande', 'Haines OR'], 'crystal-mountain': ['Greenwater', 'Enumclaw'], 'stevens-pass': ['Skykomish', 'Leavenworth'],
  snoqualmie: ['Hyak', 'Snoqualmie Pass', 'Summit at Snoqualmie', 'Summit West', 'Summit Central', 'Summit East', 'Ski Acres'],
  'mt-baker': ['Glacier WA', 'Maple Falls', 'Bellingham', 'Heather Meadows'], 'white-pass': ['Packwood', 'Naches'], 'mission-ridge': ['Wenatchee'], hoodoo: ['Sisters', 'Camp Sherman', 'Hoodoo Butte'],
  'willamette-pass': ['Oakridge', 'Crescent Lake', 'Odell Lake'], 'mt-ashland': ['Medford'], 'mt-hood-skibowl': ['Government Camp', 'Multorpor'], 'mt-spokane': ['Mead WA'],
  'degrees-north': ['Chewelah'], bluewood: ['Dayton WA', 'Walla Walla'], alyeska: ['Girdwood'], eaglecrest: ['Juneau', 'Douglas AK'], 'arctic-valley': ['Eagle River AK', 'Alpenglow'],
  brundage: ['McCall', 'New Meadows'], tamarack: ['Donnelly'], 'sun-valley': ['Ketchum', 'Hailey', 'Bald Mountain', 'Dollar Mountain'], 'soldier-mountain': ['Fairfield ID'],
  pomerelle: ['Albion ID', 'Burley'], schweitzer: ['Sandpoint', 'Ponderay'], 'silver-mountain': ['Kellogg', 'Wardner', 'Jackass Ski Bowl', 'Silverhorn'], 'lookout-pass': ['Mullan'],
  'pebble-creek': ['Inkom', 'Pocatello'], 'kelly-canyon': ['Ririe', 'Idaho Falls', 'Rexburg'], 'magic-mountain': ['Twin Falls', 'Hansen ID'], snowbird: ['Hidden Peak'],
  'park-city': ['Kimball Junction', 'Snyderville', 'PCMR', 'The Canyons', 'Canyons Resort', 'Park City West', 'ParkWest'], 'deer-valley': ['Heber City', 'Heber'],
  'powder-mountain': ['PowMow', 'Pow Mow'], 'brian-head': ['Parowan', 'Cedar City'], sundance: ['Provo', 'Orem', 'Timp Haven'], 'beaver-mountain': ['Garden City UT', 'Logan UT'],
  'nordic-valley': ['Liberty UT', 'Wolf Creek Utah'], 'eagle-point': ['Beaver UT', 'Elk Meadows', 'Mt Holly'], 'beaver-creek': ['Avon CO', 'Edwards CO'], breckenridge: ['Blue River'],
  keystone: ['Montezuma'], loveland: ['Silver Plume', 'Georgetown CO', 'Eisenhower Tunnel'], 'winter-park': ['Fraser', 'Granby CO', 'Tabernash', 'Mary Jane'],
  steamboat: ['Steamboat Springs', 'Mount Werner', 'Howelsen Hill'], 'aspen-snowmass': ['Snowmass Village', 'Basalt'], 'aspen-mountain': ['Ajax'], 'crested-butte': ['Mount Crested Butte', 'Gunnison'],
  monarch: ['Salida', 'Poncha Springs', 'Garfield CO'], telluride: ['Mountain Village'], purgatory: ['Durango', 'Hermosa', 'Durango Mountain Resort'], 'wolf-creek': ['Pagosa Springs', 'South Fork CO'],
  'aspen-highlands': ['Highland Bowl'], eldora: ['Nederland', 'Boulder CO', 'Lake Eldora'], 'ski-cooper': ['Leadville', 'Chicago Ridge', 'Cooper Hill'], sunlight: ['Glenwood Springs', 'Carbondale CO'],
  powderhorn: ['Mesa CO', 'Collbran', 'Grand Junction'], 'jackson-hole': ['Teton Village', "Corbet's Couloir", 'Rendezvous Mountain', 'JHMR'], 'grand-targhee': ['Driggs', 'Tetonia'],
  'snow-king': ['Jackson WY'], 'big-sky': ['Lone Peak', 'Lone Mountain', 'Moonlight Basin'], whitefish: ['Columbia Falls', 'Big Mountain', 'The Big Mountain'], 'red-lodge': ['Billings', 'Grizzly Peak'],
  'montana-snowbowl': ['Missoula'], discovery: ['Philipsburg', 'Anaconda', 'Georgetown Lake'], 'lost-trail': ['Darby', 'Sula', 'Salmon ID'],
  showdown: ['Neihart', 'White Sulphur Springs', 'Kings Hill Pass'], 'great-divide': ['Marysville MT', 'Helena'], 'blacktail-mountain': ['Lakeside MT', 'Kalispell', 'Polson'],
  'snowy-range': ['Centennial WY', 'Laramie'], 'taos-ski-valley': ['Arroyo Seco', 'Toas'], 'ski-santa-fe': ['Tesuque', 'Santa Fe Ski Basin'], 'red-river': ['Questa'], sipapu: ['Vadito', 'Penasco'],
  'ski-apache': ['Ruidoso', 'Sierra Blanca'], 'sunrise-park': ['Greer', 'McNary', 'Pinetop', 'Show Low', 'Eagar'], 'lee-canyon': ['Mount Charleston', 'Las Vegas Ski and Snowboard Resort'],
  lutsen: ['Tofte', 'Grand Marais'], 'spirit-mountain': ['Duluth', 'Proctor'], 'afton-alps': ['Hastings MN', 'Stillwater MN'], 'welch-village': ['Red Wing', 'Cannon Falls'],
  'granite-peak': ['Wausau', 'Rib Mountain'], 'cascade-mountain': ['Portage WI', 'Wisconsin Dells', 'Baraboo'], 'whitecap-mountains': ['Upson'],
  'big-powderhorn': ['Bessemer MI', 'Ironwood', 'Wakefield MI'], 'mount-bohemia': ['Lac La Belle MI', 'Copper Harbor', 'Calumet', 'Houghton', 'Boho'], 'boyne-mountain': ['Boyne Falls', 'Boyne City'],
  'the-highlands': ['Boyne Highlands'], 'crystal-mountain-mi': ['Thompsonville', 'Beulah', 'Frankfort MI'], 'terry-peak': ['Lead SD', 'Deadwood', 'Spearfish'], 'perfect-north-slopes': ['Lawrenceburg'],
  stowe: ['Mount Mansfield', 'Spruce Peak', 'Stowe Mountian'], 'jay-peak': ['Montgomery Center', 'Newport VT', 'Troy VT'], killington: ['Beast of the East'],
  sugarbush: ['Warren VT', 'Lincoln Gap', 'Mount Ellen', 'Lincoln Peak', 'Glen Ellen'], 'mad-river-glen': ['Appalachian Gap', 'Stark Mountain'], stratton: ['Bondville', 'Winhall'], okemo: ['Ludlow VT'],
  'smugglers-notch': ['Jeffersonville', 'Cambridge VT', 'Madonna Mountain', 'Smuggs'], 'mount-snow': ['West Dover', 'Wilmington VT', 'Dover VT', 'Carinthia'], 'bolton-valley': ['Richmond VT'],
  'burke-mountain': ['Lyndonville'], pico: ['Sherburne Pass', 'Pico Peek'], bromley: ['Peru VT'], 'magic-mountain-vt': ['Londonderry VT'],
  'middlebury-snowbowl': ['Hancock VT', 'Ripton', 'Middlebury Gap'], 'bretton-woods': ['Twin Mountain', 'Carroll NH', 'Crawford Notch'],
  cannon: ['Franconia', 'Franconia Notch', 'Mittersill', 'Canon Mountain'], loon: ['Lincoln NH', 'North Woodstock'], 'sunday-river': ['Newry', 'Bethel ME'],
  sugarloaf: ['Carrabassett Valley', 'Kingfield', 'Eustis'], attitash: ['Bartlett NH', 'Glen NH'], 'waterville-valley': ['Campton', 'Mount Tecumseh'], 'mount-sunapee': ['Newbury NH'],
  gunstock: ['Gilford', 'Laconia', 'Belknap'], saddleback: ['Rangeley'], wachusett: ['Princeton MA', 'Westminster MA'], 'jiminy-peak': ['Lanesborough', 'Hancock MA', 'Pittsfield'],
  'berkshire-east': ['Charlemont', 'Thunder Mountain'], 'dartmouth-skiway': ['Lyme NH', 'Hanover NH'], whiteface: ['Wilmington NY'], 'gore-mountain': ['North Creek'],
  'hunter-mountain': ['Tannersville NY'], windham: ['Hensonville', 'Cave Mountain'], belleayre: ['Highmount', 'Pine Hill', 'Margaretville', 'Fleischmanns'], 'greek-peak': ['Cortland', 'Virgil NY'],
  'holiday-valley': ['Ellicottville'], 'bristol-mountain': ['Canandaigua', 'Naples NY'], 'blue-mountain-pa': ['Palmerton'], camelback: ['Tannersville PA', 'Stroudsburg', 'Big Pocono'],
  'elk-mountain': ['Union Dale'], 'seven-springs': ['Champion PA', 'Somerset PA'], 'mountain-creek': ['Vernon NJ', 'Vernon Valley Great Gorge', 'Great Gorge', 'Vernon Valley', 'Mt Creek'],
  wisp: ['McHenry MD', 'Oakland MD', 'Deep Creek Lake', 'Deep Creek'], snowshoe: ['Slaty Fork', 'Marlinton'], 'timberline-mountain': ['Davis WV', 'Canaan Valley', 'Timberline Four Seasons'],
  massanutten: ['McGaheysville', 'Harrisonburg'], wintergreen: ['Nellysford', 'Waynesboro'], cataloochee: ['Maggie Valley', 'Waynesville'], 'whistler-blackcomb': ['Pemberton'],
  revelstoke: ['Mount Mackenzie'], 'kicking-horse': ['Golden BC'], fernie: ['Ferny'], 'red-mountain': ['Rossland'], 'big-white': ['Kelowna'], 'sun-peaks': ['Kamloops', 'Tod Mountain'],
  whitewater: ['Nelson BC', 'Ymir'], silverstar: ['Vernon BC'], panorama: ['Invermere'], kimberley: ['Cranbrook'], 'cypress-mountain': ['West Vancouver'],
  'mount-washington': ['Courtenay', 'Comox', 'Cumberland BC', 'Comox Valley'], 'apex-mountain': ['Penticton', 'Keremeos'], 'banff-sunshine': ['Sunshine Village', 'Banff Sunshine Village'],
  'mt-norquay': ['Banff AB'], nakiska: ['Kananaskis Village', 'Kananaskis'], 'marmot-basin': ['Jasper'], 'castle-mountain': ['Pincher Creek'], 'mont-tremblant': ['Saint-Jovite'],
  'mont-sainte-anne': ['Beaupré', 'Mount Saint Anne'], 'le-massif': ['Petite-Rivière-Saint-François', 'Baie-Saint-Paul', 'Charlevoix', 'Massif de Charlevoix'], bromont: ['Granby QC'],
  'owls-head': ['Mansonville'], 'blue-mountain-on': ['Collingwood', 'The Blue Mountains'], 'niseko-united': ['Kutchan', 'Hirafu', 'Hanazono', 'Annupuri', 'Niseko Village'], kiroro: ['Akaigawa'],
  tomamu: ['Shimukappu', 'Hoshino Resorts Tomamu'], sahoro: ['Shintoku'], asahidake: ['Higashikawa', 'Mount Asahi'], 'kamui-ski-links': ['Asahikawa'], 'sapporo-kokusai': ['Jozankei'],
  'happo-one': ['Hakuba Happo', 'Hakuba Happo-one'], 'hakuba-goryu-and': ['Iimori', 'Hakuba Goryo'], 'tsugaike-kogen': ['Hakuba Tsugaike'], 'hakuba-cortina': ['Hakuba Norikura'],
  'shiga-kogen': ['Yamanouchi', 'Yudanaka', 'Okushiga', 'Yakebitaiyama'], 'myoko-akakura': ['Suginohara', 'Ikenotaira', 'Myoko Kogen', 'Akakura Onsen', 'Akakura Kanko'], naeba: ['Neaba'],
  kagura: ['Mitsumata', 'Tashiro'], 'gala-yuzawa': ['Ishiuchi Maruyama'], 'tanigawadake-tenjindaira': ['Minakami'], 'zao-onsen': ['Yamagata'],
  'alts-bandai': ['Inawashiro', 'Aizu', 'Nekoma Mountain', 'Nekoma', 'Hoshino Resorts Nekoma'], 'geto-kogen': ['Kitakami'], 'appi-kogen': ['Hachimantai'], hakkoda: ['Aomori', 'Sukayu'],
  chamonix: ['Argentière', 'Les Houches', 'Grands Montets', 'Brévent', 'Flégère', 'Vallée Blanche', 'Aiguille du Midi', 'Mont Blanc'], 'val-thorens': ['Les Menuires', 'Orelle'],
  courchevel: ['La Tania', 'Courcheville'], meribel: ['Brides-les-Bains', 'Mottaret'], tignes: ['Grande Motte', 'Tinges', 'Tinyes'], 'les-arcs': ['Bourg-Saint-Maurice', 'Peisey-Vallandry', 'Vallandry'],
  'la-plagne': ['Champagny', 'Montchavin', 'Bellecôte'], 'alpe-dhuez': ['Vaujany', 'Oz en Oisans'], 'les-deux-alpes': ['Les 2 Alpes'], 'la-grave': ["Villar-d'Arêne", 'La Meije'],
  'serre-chevalier': ['Briançon', 'Le Monêtier-les-Bains', 'Chantemerle'], avoriaz: ['Morzine', 'Les Gets', 'Châtel', 'Portes du Soleil'], flaine: ['Samoëns', 'Morillon', 'Les Carroz', 'Grand Massif'],
  megeve: ['Combloux', 'Saint-Gervais-les-Bains', 'Les Contamines-Montjoie'], 'la-clusaz': ['Le Grand-Bornand', 'Annecy'], zermatt: ['Matterhorn Glacier Paradise', 'Gornergrat'],
  verbier: ['Nendaz', 'Bagnes', 'Mont Fort', 'Thyon', '4 Vallées', 'Four Valleys'], 'st-moritz': ['Celerina', 'Silvaplana', 'Corviglia', 'Corvatsch', 'Engadin', 'Sankt Moritz'],
  'davos-klosters': ['Parsenn', 'Jakobshorn'], laax: ['Flims', 'Falera', 'Lax'], andermatt: ['Sedrun', 'Disentis', 'Gemsstock', 'Oberalp Pass'], engelberg: ['Titlis', 'Mount Titlis'],
  'saas-fee': ['Saas-Grund', 'Saas-Almagell'], 'grindelwald-and-wengen': ['Kleine Scheidegg', 'Männlichen', 'Jungfraujoch'], murren: ['Lauterbrunnen', 'Gimmelwald', 'Schilthorn'],
  'arosa-lenzerheide': ['Churwalden'], 'st-anton': ['Pettneu', 'St Christoph am Arlberg', 'Sankt Anton'], 'lech-zurs': ['Warth', 'Schröcken', 'Oberlech'], ischgl: ['Galtür', 'Samnaun', 'Kappl'],
  obergurgl: ['Hochgurgl'], 'stubai-glacier': ['Neustift im Stubaital'], mayrhofen: ['Finkenberg', 'Penken'], hintertux: ['Tux', 'Hintertux Glacier'], kitzbuhel: ['Kirchberg', 'Hahnenkamm', 'KitzSki'],
  saalbach: ['Hinterglemm', 'Leogang', 'Fieberbrunn', 'Skicircus', 'Saalbach-Hinterglemm'], kitzsteinhorn: ['Kaprun', 'Zell am See'],
  'bad-gastein': ['Bad Hofgastein', 'Dorfgastein', 'Gasteinertal', 'Stubnerkogel'], obertauern: ['Tweng', 'Untertauern'],
  schladming: ['Haus im Ennstal', 'Ramsau am Dachstein', 'Planai', 'Hochwurzen', 'Reiteralm', 'Dachstein'], 'garmisch-classic': ['Garmisch-Partenkirchen', 'Partenkirchen', 'Alpspitze', 'Kreuzeck'],
  zugspitze: ['Ehrwald', 'Eibsee'], 'cortina-dampezzo': ['Tofana', 'Faloria', 'Cinque Torri'], 'val-gardena': ['Ortisei', 'Selva', 'Santa Cristina', 'Wolkenstein', 'Gröden', 'Groeden'],
  'alta-badia': ['Corvara', 'San Cassiano', 'La Villa', 'Colfosco'], kronplatz: ['Bruneck', 'Brunico', 'Plan de Corones'], arabba: ['Marmolada'], 'madonna-di-campiglio': ['Pinzolo', 'Folgarida'],
  bormio: ['Valdisotto', 'Santa Caterina di Valfurva', 'Stelvio Pass'], cervinia: ['Valtournenche', 'Breuil-Cervinia'], 'la-thuile': ['Little St Bernard Pass'],
  monterosa: ['Champoluc', 'Gressoney-La-Trinité', 'Alagna Valsesia', 'Alagna'], sestriere: ["Sauze d'Oulx", 'Via Lattea', 'Milky Way'],
  grandvalira: ['Soldeu', 'El Tarter', 'Pas de la Casa', 'Encamp', 'Canillo', 'Grau Roig'], 'pal-arinsal': ['La Massana'], 'baqueira-beret': ['Vielha', 'Bonaigua Pass', 'Port de la Bonaigua'],
  formigal: ['Sallent de Gállego', 'Panticosa', 'Formigal-Panticosa'], cerler: ['Benasque'], 'sierra-nevada': ['Granada', 'Monachil', 'Pradollano'], are: ['Duved', 'Järpen', 'Åreskutan'],
  salen: ['Lindvallen', 'Tandådalen', 'Hundfjället', 'Kläppen'], riksgransen: ['Abisko', 'Katterjåkk'], trysil: ['Trysilfjellet'], hafjell: ['Lillehammer', 'Øyer'], voss: ['Vossevangen'],
  narvik: ['Ankenes'], 'donner-pass': ['Mount Judah'], 'castle-peak': ['Andesite Peak', 'Peter Grubb Hut'], 'tamarack-peak': ['Mount Rose Summit', 'Incline Lake'], 'mount-tallac': ['Fallen Leaf Lake'],
  'carson-pass': ['Red Lake Peak', 'Elephants Back', 'Stevens Peak'], 'sonora-pass': ['Leavitt Peak', 'Leavitt Lake'], 'tioga-pass': ['Lee Vining', 'Mount Dana', 'Tuolumne Meadows'],
  'mammoth-lakes-basin': ['The Sherwins', 'Sherwins'], 'rock-creek': ['Toms Place', 'Little Lakes Valley'], 'bishop-creek': ['Aspendell', 'Lake Sabrina'], 'mount-shasta-avalanche-gulch': ['Bunny Flat'],
  'lassen-peak': ['Mineral CA', 'Lassen Volcanic', 'Mount Lassen'], 'jakes-peak': ['Emerald Bay'], 'echo-peak': ['Echo Lakes', 'Angora Lakes'], 'virginia-lakes': ['Conway Summit', 'Dunderberg Peak'],
  'lamoille-canyon': ['Elko', 'Lamoille NV', 'Ruby Mountains'], 'convict-lake': ['Mount Morrison', 'Laurel Mountain'], 'waterhouse-peak': ['Luther Pass'],
  'onion-valley': ['Independence CA', 'Kearsarge Pass'], 'mount-baldy': ['Mount San Antonio'], 'artist-point': ['Austin Pass', 'Mount Shuksan'],
  'washington-pass': ['Mazama WA', 'Winthrop WA', 'Rainy Pass', 'Liberty Bell', 'North Cascades', 'North Cascades Highway'], 'commonwealth-basin': ['Kendall Peak'], 'blewett-pass': ['Swauk Pass'],
  'mount-rainier-paradise': ['Ashford WA', 'Camp Muir', 'Muir Snowfield', 'Longmire', 'Mt Ranier'], 'mount-st-helens': ['Cougar WA', 'Worm Flows'],
  'hurricane-ridge': ['Port Angeles', 'Olympic National Park'], 'crater-lake-rim': ['Rim Village', 'Crater Lake National Park'],
  'mccully-basin': ['Joseph OR', 'Enterprise OR', 'Wallowas', 'Wallowa Mountains'], 'mount-adams-south-climb': ['Trout Lake WA'], 'tilly-jane': ['Cooper Spur'],
  'anthony-lakes-backcountry': ['Elkhorn Mountains', 'Elkhorns'], 'santiam-pass': ['Potato Hill', 'Three Fingered Jack'], 'chinook-pass': ['Cayuse Pass', 'Naches Peak'],
  'alpental-valley': ['Source Lake'], 'mores-creek-summit': ['Idaho City'], 'redfish-lake': ['Stanley ID', 'Sawtooths'], 'roman-nose': ['Bonners Ferry'], 'tony-grove': ['Naomi Peak', 'Mount Magog'],
  'ben-lomond': ['North Ogden'], 'cardiff-pass': ['Mount Superior'], timpanogos: ['Aspen Grove'], 'wolf-creek-pass-ut': ['Woodland UT', 'Hanna UT'],
  'trial-lake': ['Uintas', 'Uinta Mountains', 'Mirror Lake Highway', 'Bald Mountain Pass'], 'fairview-canyon': ['Fairview UT'],
  'la-sal-mountains': ['Moab', 'Geyser Pass', 'Mount Tukuhnikivatz', 'La Sals'], 'abajo-mountains': ['Monticello UT', 'Blanding', 'Abajo Peak', 'Blue Mountains'], 'mill-creek-canyon': ['Millcreek'],
  'cameron-pass': ['Gould CO'], 'brainard-lake': ['Ward CO', 'Indian Peaks'], 'berthoud-pass': ['Empire CO'], 'loveland-pass': ['Mount Sniktau'], 'vail-pass': ['Shrine Pass'],
  'hoosier-pass': ['Alma CO', 'Fairplay'], ashcroft: ['Pearl Pass'], marble: ['Redstone CO'], 'red-mountain-pass': ['Ouray'], 'coal-bank-pass': ['Engineer Mountain'],
  'lizard-head-pass': ['Rico CO', 'Lizardhead'], 'williams-lake-taos': ['Wheeler Peak'], 'jones-pass': ['Henderson Mine'], 'kebler-pass': ['Ohio Pass', 'Irwin', 'Lake Irwin'],
  'saint-marys-glacier': ['Alice CO', "St Mary's Lake"], 'san-francisco-peaks': ['Humphreys Peak', 'Inner Basin', 'Kachina Peaks'], 'monarch-pass': ['Old Monarch Pass'],
  'east-portal': ['Rollinsville', 'Moffat Tunnel'], 'quandary-peak': ['McCullough Gulch'], 'santa-fe-baldy': ['Pecos Wilderness'], 'tennessee-pass': ['Camp Hale'], 'buffalo-mountain': ['Silverthorne'],
  ophir: ['Ophir Pass'], 'grand-mesa': ['Cedaredge', 'Mesa Lakes', 'Lands End'], 'guanella-pass': ['Grant CO', 'Mount Bierstadt'], 'independence-pass': ['Twin Lakes CO', 'Mount Elbert'],
  'teton-pass': ['Wilson WY', 'Victor ID', 'Mount Glory', 'Glory Bowl'], 'grand-teton-national-park': ['Moose WY', 'Garnet Canyon', 'Grand Titon'], 'togwotee-pass': ['Dubois WY'],
  'snowy-range-pass': ['Medicine Bow Peak', 'Libby Flats'], 'cooke-city': ['Silver Gate', 'Daisy Pass', 'Lulu Pass', 'Beartooth Mountains'],
  lionhead: ['West Yellowstone', 'Island Park', 'Targhee Pass', 'Hebgen Lake'], 'hyalite-canyon': ['Mount Blackmore', 'Hyalite Reservoir'],
  'marias-pass': ['East Glacier', 'Essex MT', 'Glacier National Park'], 'jewel-basin': ['Bigfork', 'Swan Range'], 'lolo-pass': ['Lolo MT', 'Lee Creek', 'Packer Meadows'], 'battle-pass': ['Encampment'],
  'powder-river-pass': ['Buffalo WY', 'Ten Sleep', 'Bighorns', 'Bighorn Mountains'], 'lost-trail-pass': ['Chief Joseph Pass'], 'gash-point': ['Victor MT', 'Stevensville'], 'turnagain-pass': ['Hope AK'],
  'hatcher-pass': ['Palmer AK', 'Wasilla', 'Independence Mine', 'Talkeetna Mountains'], 'thompson-pass': ['Valdez', 'Worthington Glacier'], 'summit-lake-ak': ['Moose Pass'],
  'tuckerman-ravine': ['Mount Washington NH', 'Hermit Lake', 'Huntington Ravine', 'Tucks'], 'gulf-of-slides': ['GOS'], 'baldface-glade': ['Chatham NH', 'South Baldface'],
  'cooley-jericho-glade': ['Easton NH', 'Cooley Jerico'], 'crescent-ridge-glade': ['Randolph NH'], 'ski-tow-glade': ['Lancaster NH'], 'black-and-white-glade': ['Rumford'],
  doublehead: ['Jackson NH', 'North Doublehead'], 'mount-cardigan': ['Alexandria NH', 'Canaan NH'], 'katahdin-chimney-pond': ['Millinocket', 'Baxter State Park', 'Baxter Peak', 'Mt Katadin'],
  'brandon-gap': ['Goshen VT'], 'braintree-mountain': ['Randolph VT'], 'dutch-hill': ['Readsboro'], 'willoughby-state-forest': ['Westmore', 'Lake Willoughby', 'Mount Hor', 'Willoby'],
  'camels-hump': ['Huntington VT'], 'thunderbolt-trail': ['Adams MA', 'Mount Greylock', 'Greylock'], 'mount-marcy': ['Keene Valley', 'Adirondak Loj', 'Adirondack Loj', 'Van Hoevenberg'],
  'wright-peak': ['Algonquin Peak'], 'mount-mansfield-west-side': ['Underhill VT', 'Underhill State Park'], 'ammonoosuc-ravine': ['Lakes of the Clouds'],
};
// Names that fit several places. The search shows every one.
const SHARED = {
  'Tahoe City': ['palisades-tahoe', 'alpine-meadows', 'homewood'], 'Donner Lake': ['tahoe-donner', 'truckee', 'donner-pass'], 'Serene Lakes': ['soda-springs', 'sugar-bowl', 'royal-gorge'],
  'Little Cottonwood Canyon': ['alta', 'snowbird'], 'Big Cottonwood Canyon': ['brighton', 'solitude'], 'Wolf Mountain': ['park-city', 'nordic-valley'],
  'Summit County': ['breckenridge', 'keystone', 'copper-mountain', 'arapahoe-basin'], Buttermilk: ['aspen-highlands', 'aspen-snowmass', 'aspen-mountain'],
  Petoskey: ['the-highlands', 'nubs-nob', 'boyne-mountain'], 'Harbor Springs': ['the-highlands', 'nubs-nob'], Waitsfield: ['mad-river-glen', 'sugarbush'],
  'Mad River Valley': ['mad-river-glen', 'sugarbush'], 'Pinkham Notch': ['wildcat', 'tuckerman-ravine', 'gulf-of-slides'], Conway: ['attitash', 'west-side-glade', 'maple-villa-glade'],
  'North Conway': ['attitash', 'west-side-glade', 'maple-villa-glade'], 'Banner Elk': ['sugar-mountain', 'beech-mountain'], Vernon: ['silverstar', 'mountain-creek'],
  Tannersville: ['hunter-mountain', 'camelback'], Wilmington: ['mount-snow', 'whiteface'], Banff: ['mt-norquay', 'banff-sunshine'], 'Rogers Pass': ['revelstoke', 'kicking-horse'],
  'Quebec City': ['stoneham', 'mont-sainte-anne'], Hakuba: ['happo-one', 'hakuba-goryu-and', 'tsugaike-kogen', 'hakuba-cortina'], 'Three Valleys': ['courchevel', 'meribel', 'val-thorens'],
  'Les 3 Vallées': ['courchevel', 'meribel', 'val-thorens'], 'Espace Killy': ['val-disere', 'tignes'], Paradiski: ['les-arcs', 'la-plagne'],
  Tarentaise: ['val-disere', 'tignes', 'les-arcs', 'la-plagne', 'courchevel', 'meribel', 'val-thorens'], Jungfrau: ['grindelwald-and-wengen', 'murren'], Interlaken: ['grindelwald-and-wengen', 'murren'],
  Arlberg: ['st-anton', 'lech-zurs'], 'Ski Arlberg': ['st-anton', 'lech-zurs'], 'Ötztal': ['solden', 'obergurgl'], Zillertal: ['mayrhofen', 'hintertux'], 'Ski Amadé': ['schladming', 'bad-gastein'],
  'Sella Ronda': ['val-gardena', 'alta-badia', 'arabba'], 'Dolomiti Superski': ['cortina-dampezzo', 'val-gardena', 'alta-badia', 'kronplatz', 'arabba'],
  'Andorra la Vella': ['grandvalira', 'pal-arinsal', 'ordino-arcalis'], 'Diamond Lake': ['mount-bailey', 'mount-thielsen'], 'Logan Canyon': ['tony-grove', 'franklin-basin', 'beaver-mountain'],
  'Rocky Mountain National Park': ['bear-lake', 'hidden-valley-co'], 'Twin Lakes': ['matterhorn-peak', 'independence-pass', 'grizzly-gulch'], Victor: ['teton-pass', 'gash-point'],
  Randolph: ['crescent-ridge-glade', 'braintree-mountain'], 'Mount Washington': ['mount-washington', 'tuckerman-ravine'], Yellowstone: ['lionhead', 'cooke-city', 'bacon-rind'],
  'Lake Placid': ['whiteface', 'mount-marcy', 'wright-peak'], Baldy: ['mount-baldy', 'sun-valley', 'santa-fe-baldy'], Snowbowl: ['arizona-snowbowl', 'montana-snowbowl', 'middlebury-snowbowl'],
  Silverton: ['silverton-mountain', 'molas-pass', 'red-mountain-pass'], Norden: ['sugar-bowl', 'boreal', 'donner-ski-ranch', 'soda-springs', 'royal-gorge'], 'Kings Beach': ['northstar', 'diamond-peak'],
  'Echo Summit': ['sierra-at-tahoe', 'echo-peak'], 'North Bend': ['snoqualmie', 'alpental'], Wallace: ['silver-mountain', 'lookout-pass'], Huntsville: ['snowbasin', 'nordic-valley', 'powder-mountain'],
  Ogden: ['snowbasin', 'nordic-valley', 'powder-mountain'], Eden: ['powder-mountain', 'nordic-valley', 'snowbasin'], Minturn: ['vail', 'beaver-creek'],
  Dillon: ['keystone', 'arapahoe-basin', 'loveland'], Frisco: ['breckenridge', 'copper-mountain'], 'Red Cliff': ['vail', 'ski-cooper'], 'Eagle Nest': ['angel-fire', 'red-river'],
  Hurley: ['whitecap-mountains', 'big-powderhorn'], Mendon: ['pico', 'killington'], Rutland: ['pico', 'killington'], Manchester: ['bromley', 'stratton'], Boone: ['beech-mountain', 'sugar-mountain'],
  Thornton: ['waterville-valley', 'loon'], Canmore: ['nakiska', 'mt-norquay'], Otari: ['hakuba-cortina', 'tsugaike-kogen'], Iiyama: ['madarao', 'nozawa-onsen'], Matterhorn: ['zermatt', 'cervinia'],
  'Saint-Martin-de-Belleville': ['val-thorens', 'meribel'], Stuben: ['st-anton', 'lech-zurs'], Grainau: ['garmisch-classic', 'zugspitze'],
  Bridgeport: ['matterhorn-peak', 'virginia-lakes', 'sonora-pass'], 'Todd Lake': ['tumalo-mountain', 'broken-top'], Lowman: ['mores-creek-summit', 'banner-summit'],
  'Gobblers Knob': ['butler-fork', 'mill-creek-canyon'], Kamas: ['trial-lake', 'wolf-creek-pass-ut'], 'Flagstaff Mountain': ['cardiff-pass', 'days-fork'], Walden: ['cameron-pass', 'buffalo-pass'],
  'North Star Mountain': ['hoosier-pass', 'quandary-peak'], Gothic: ['washington-gulch', 'snodgrass-mountain'], 'James Peak': ['saint-marys-glacier', 'east-portal'],
  'Estes Park': ['bear-lake', 'hidden-valley-co'], RMNP: ['bear-lake', 'hidden-valley-co'], Saratoga: ['battle-pass', 'snowy-range-pass'], Bitterroots: ['gash-point', 'lost-trail-pass'],
  'Bitterroot Mountains': ['gash-point', 'lost-trail-pass'], Intervale: ['maple-villa-glade', 'west-side-glade'], 'Warren NH': ['mount-moosilauke', 'the-pike-glades'],
  'Rochester VT': ['brandon-gap', 'braintree-mountain'], 'Million Dollar Highway': ['red-mountain-pass', 'molas-pass', 'coal-bank-pass'], 'Lake Helen': ['mount-shasta-avalanche-gulch', 'lassen-peak'],
  'Table Mountain': ['artist-point', 'teton-canyon'], 'June Lake': ['june-lake', 'june-mountain'], 'Guardsman Pass': ['brighton', 'park-city', 'deer-valley'],
  'Donner Summit': ['donner-pass', 'castle-peak', 'boreal', 'sugar-bowl', 'donner-ski-ranch', 'soda-springs'], Vallnord: ['pal-arinsal', 'ordino-arcalis'],
};
// Every name above as the search reads it, with its places. CLOSE comes first, so its order stays.
const KNOWN = new Map;
for (const [n, ids] of [...Object.entries(CLOSE), ...Object.entries(SHARED), ...Object.entries(NAMES).flatMap(([id, l]) => l.map(n => [n, [id]]))]) KNOWN.set(norm(n), [...new Set([...KNOWN.get(norm(n)) ?? [], ...ids])]);
// The ski areas a search finds. Another name of a region finds the region, and words count from their start first.
const NICK = { squaw: 'palisades', 'squaw valley': 'palisades', whistler: 'whistler blackcomb', abasin: 'arapahoe basin', 'a basin': 'arapahoe basin' };
function search(regions, text) {
  const q = NICK[norm(text)] ?? norm(text);
  if (!q) return [];
  if (/^(us|usa|united states|america)$/.test(q)) return regions.filter(g => !['Canada', 'Japan', 'Europe'].includes(g.area)).flatMap(g => g.resorts.map(r => ({ ...r, g })));
  const known = g => [g.name, g.area, ...g.also ?? []].map(norm), all = regions.flatMap(g => g.resorts.map(r => ({ ...r, g })));
  const exact = regions.filter(g => known(g).includes(q)), starts = r => norm(r.name).startsWith(q);
  const named = all.filter(r => (' ' + norm(r.name)).includes(' ' + q)).sort((a, b) => starts(b) - starts(a));
  const place = all.filter(r => exact.includes(r.g) || known(r.g).some(n => n.length > 2 && q.length > 2 && (' ' + n).includes(' ' + q)));
  // A place whose own name this is, then those with it as another name. Those with a name that has it at the start of a word come last, and not for a full name
  const of = ids => ids.flatMap(id => all.filter(r => r.id === id)), own = all.filter(r => norm(r.name) === q), other = of(KNOWN.get(q) ?? []);
  const part = own.length || q.length < 3 ? [] : of([...KNOWN].filter(([n]) => (' ' + n).includes(' ' + q)).flatMap(x => x[1]));
  const beside = q.length < 4 ? [] : Object.entries(CLOSE).filter(([n, ids]) => n.startsWith(q) || q.startsWith(n + ' ') && (KNOWN.get(q) ?? ids).some(id => ids.includes(id))).flatMap(x => of(x[1])); // "Jackson NH" is not Jackson
  const hits = [...new Set([...own, ...other, ...named, ...beside, ...place, ...part])];
  if (hits.length) return hits;
  if (KNOWN.has(q)) return []; // a name of a place that is not in this list, so there is nothing to guess
  // Every word on its own, in the name or the place: "Vail CO", "Heavenly ski resort"
  const words = q.split(' ').filter(w => !['ski', 'resort', 'area', 'mountain', 'mtn', 'usa', 'us', 'the'].includes(w));
  const at = (text, w) => (' ' + text).includes(' ' + w), wordy = words.length ? all.filter(r => words.some(w => at(norm(r.name), w)) && words.every(w => at(norm(r.name), w) || known(r.g).some(n => (' ' + n + ' ').includes(' ' + w + ' ')))) : [];
  if (wordy.length) return wordy;
  // Another name with its state or country: "Girdwood Alaska"
  const towns = [...KNOWN].filter(([n]) => q.startsWith(n + ' ')).flatMap(([n, ids]) => of(ids).filter(r => q.slice(n.length + 1).split(' ').every(w => !words.includes(w) || known(r.g).some(k => (' ' + k + ' ').includes(' ' + w + ' ')))));
  if (towns.length) return [...new Set(towns)];
  const inside = q.length > 3 ? all.filter(r => norm(r.name).includes(q)) : [];
  if (inside.length || q.length < 4) return inside;
  // A slip of the finger or two: the closest word of a name
  const limit = q.length < 7 ? 1 : 2, close = all.map(r => ({ r, d: Math.min(...[norm(r.name), ...norm(r.name).split(' ')].map(n => slips(q, n))) })).filter(x => x.d <= limit);
  const best = Math.min(...close.map(x => x.d));
  return close.filter(x => x.d === best).map(x => x.r);
}

// Ranks the next 6 days (not today: last night is already over). Fresh snow counts most: the night before in
// full, the day itself half, the previous day a quarter. Wind, rain and warmth count against a day.
// blend = 12-hour snow at the chosen height, wx = the area's weather, feet = that height, mid = mid-mountain, base = the bottom,
// where rain is worth a word (`below`) but does not change the order. all = the day's own snow, 6am to 6am, as its page shows it.
function skiDays(blend, wx, feet, mid, base, last = 6) {
  const shift = (mid - feet) * 0.3048 * 0.0065 * 1.8, out = [];
  for (let i = 1; i <= last; i++) {
    const night = blend[i * 2 - 1], day = blend[i * 2], gust = wx.gust[i * 2], hi = wx.hi[i * 2];
    if (night == null || day == null || hi == null) continue;
    const temp = Math.round(hi + shift), fresh = night + day / 2 + (blend[i * 2 - 2] || 0) / 4;
    const rain = [i * 2 - 1, i * 2].some(b => wx.level[b] > feet + 500 && wx.liquid[b] >= 0.1);
    let score = (1 + fresh) * (1 - 0.7 * Math.min(1, Math.max(0, ((gust || 0) - 30) / 30))) * (1 - 0.03 * i);
    if (rain) score *= 0.3;
    if (temp > 40) score *= 0.7; else if (temp < 5) score *= 0.85;
    const after = blend[i * 2 + 1], below = !rain && base != null && [i * 2 - 1, i * 2].some(b => wx.level[b] > base + 500 && wx.liquid[b] >= 0.1);
    out.push({ i, score, night, day, all: day + (after || 0), fresh, gust, even: (wx.even ?? wx.gust)[i * 2], steady: wx.steady?.[i * 2], before: wx.before?.[i], temp, rain, below });
  }
  return out.sort((a, b) => b.score - a.score);
}
// The day's strongest gust (6 AM to 6 PM, mph, with every model counted the same: `even`) from which lifts often go on hold, for the ski areas where that
// held up. Set on last winter's lift status, then checked on December 8 to 27, 2026: 15 of 21 days with 2 or more lifts on hold were caught the day
// before, with 5 false alarms on 79 other days, and about as well up to 5 days ahead. On the mountain it blows far harder than these numbers.
// Crystal, Big Sky, Park City, Snowbird and Northstar were tried and did not work. Big Sky has a chance below instead.
const HOLDS = { 'palisades-tahoe': 29, 'mammoth-mountain': 34, heavenly: 36, kirkwood: 31, 'deer-valley': 28 };
const mayHold = (id, gust, i) => gust != null && i <= 5 && gust >= (HOLDS[id] ?? Infinity);
// The chance of a wind hold between 8 AM and 3:30 PM, from `steady`, the average of the hourly gusts from 6 AM to 6 PM. For each curve: mid = the
// gust where the chance is half of `top`, k = how fast it climbs, top = the most it says. Only for places where, on days left out of the tuning, it
// beat the warning above, or the usual rate where there is no warning. That was Palisades Tahoe (2 or more lifts, 413 days in three winters) and 19 of its lifts. The strongest gust, wind speed,
// direction, wind near 10,000 ft, each single model and the Weather Service's wind were tried too. None made it clearly better.
// The eastern areas share one steepness and ceiling for `any`, fitted on nine mountains together: that beat separate ones. Their records check each lift
// about every 30 minutes (November 2025 on). Sugarloaf and Sunday River also use older winters, checked once or twice a day, for how their lifts compare.
// last = the last day, 0 to 5, a lift's chance passed on real forecasts, where that is less than 5. days = the same for the whole place.
// snow = how much new snow adds, for places where wind alone did not pass but wind and new snow together did (at Kirkwood that meant beating its warning): the inches at mid-mountain in the 24
// hours before 6 AM that day (`before`), as ln(1 + inches). Their records do not say why a lift was on hold, so the words leave out wind.
// closed: Whistler's records say whether an upper lift opened at all that day, not why. So it is the chance that a lift stays closed, never a wind hold.
const CHANCE = { 'palisades-tahoe': { any: { mid: 25, k: 0.167, top: 0.876 }, k: 0.355, top: 0.759, lifts: {
  Palisades: { Emigrant: 19.1, 'Base to Base Gondola': 20.4, 'Aerial Tram': 25, Solitude: 25.4, Belmont: 27.3, 'Siberia Express': 28.3, 'Big Blue Express': 29.3, 'Wa She Shu': 31.3, 'Shirley Lake Express': 31.4, 'Gold Coast Express': 31.9, Funitel: 33.2 },
  Alpine: { 'Summit Express': 24.5, 'Alpine Bowl': 24.8, Lakeview: 26.5, Scott: 26.9, Yellow: 31.4, Roundhouse: 35.8, 'Treeline Cirque': 37, Subway: 37.9 } } },
  sugarloaf: { any: { mid: 22.4, k: 0.188, top: 0.815 }, k: 0.16, top: 0.877, days: 4, last: { 'King Pine': 3, 'Double Runner East': 2 }, lifts: {
    All: { Timberline: 15.8, 'King Pine': 24.2, Skyline: 25.9, Whiffletree: 29.9, SuperQuad: 34.7, 'Double Runner East': 36.6 } } },
  'sunday-river': { any: { mid: 26.4, k: 0.188, top: 0.815 }, k: 0.173, top: 0.889, lifts: {
    All: { 'White Heat Quad': 28.3, 'Aurora Quad': 29.8, Chondola: 30.2, 'Jordan 8': 33.6, 'Spruce Peak Triple': 34.1, 'Barker 6': 34.7 } } },
  stowe: { any: { mid: 27.9, k: 0.188, top: 0.815 }, k: 0.236, top: 0.759, lifts: {
    All: { 'Mansfield Gondola': 24.3, 'Sensation Quad': 25.2, 'Sunny Spruce Quad': 25.5, 'FourRunner Quad': 26.2 } } },
  stratton: { any: { mid: 29.6, k: 0.188, top: 0.815 }, k: 0.27, top: 0.823, lifts: { All: { Gondola: 25.7, 'Snow Bowl Express': 26.5 } } },
  // At Snowbird snow does most of the work, so its `any` barely climbs with the wind and its mid is far past any real gust.
  snowbird: { any: { mid: 95.7, k: 0.03, top: 0.822, snow: 1.72 }, k: 0.062, top: 0.845, snow: 1.59, last: { Baldy: 2 }, lifts: { All: { Baldy: 49.5, 'Mineral Basin': 54.3 } } },
  'park-city': { any: { mid: 31.1, k: 0.11, top: 0.808, snow: 1.35 }, k: 0.11, top: 0.808, lifts: { All: {} } },
  // Where the snow is not known, Kirkwood falls back to its warning in HOLDS.
  kirkwood: { any: { mid: 28.2, k: 0.174, top: 0.761, snow: 1.52 }, k: 0.159, top: 0.497, snow: 1.27, lifts: {
    All: { 'The Wall': 14.9, Sunrise: 24.7, 'Caples Crest': 29.9, 'Cornice Express': 30.9, 'The Reut': 33.5 } } },
  // Big Sky's steepness and ceiling for `any` come from 22 mountains fitted together. On its own records alone it did not pass.
  'big-sky': { any: { mid: 25.4, k: 0.181, top: 0.776 }, k: 0.089, top: 0.774, lifts: { All: { 'Shedhorn 4': 33.1, 'Lone Peak Tram': 39.3 } } },
  'whistler-blackcomb': { closed: true, any: { mid: 19.3, k: 0.408, top: 0.829 }, k: 0.373, top: 0.905, lifts: {
    All: { Symphony: 18.6, Peak: 19.1, Harmony: 20.3, '7th Heaven': 21.2, Crystal: 25.5 } } } };
// Limits a ski area publishes itself, for forecast gusts (mph). We have no lift records there to test, so the page gives no chance, only which of
// its limits the Weather Service's gust reaches. from = the wind directions it names, in degrees; none = any direction. Strongest limit first.
const OWN_LIMITS = {
  monarch: { url: 'https://skimonarch.com/wind-hold/', limits: [{ gust: 70, says: 'expect all lifts to close' }, { gust: 60, says: 'expect some lifts to close, maybe all' },
    { gust: 50, from: [202.5, 292.5], way: 'west or southwest', lifts: ['Breezeway', 'Tumbelina', 'Pioneer'], says: 'holds possible on Breezeway, Tumbelina and Pioneer' }] },
  'mt-ashland': { url: 'https://www.mtashland.com/wind-holds-delays/', limits: [{ gust: 55, says: 'expect all lifts to close' }, { gust: 45, says: 'expect some lifts to close, maybe all' },
    { gust: 35, from: [67.5, 157.5], way: 'east or southeast', lifts: ['Sonnet', 'Comer', 'Ariel'], says: 'holds possible on Sonnet, Comer and Ariel' }] },
};
// gusts, dirs = one value for each daytime hour. Returns { gust: the strongest, limit: the strongest limit reached, or null }. Null without at least 6 hours.
const ownLimit = (id, gusts, dirs = []) => {
  const g = gusts.filter(v => v != null); if (!OWN_LIMITS[id] || g.length < 6) return null;
  return { gust: Math.max(...g), limit: OWN_LIMITS[id].limits.find(l => gusts.some((v, k) => v != null && v >= l.gust && (!l.from || (dirs[k] != null && dirs[k] >= l.from[0] && dirs[k] <= l.from[1])))) ?? null };
};
// How far the forecast of that gust is off (standard deviation, mph) 0 to 5 days ahead, measured in fall 2026. The chance is averaged over
// that spread, so it moves toward the middle for days further out.
const OFF = [1.2, 1.7, 2.6, 3.6, 5, 6.7], SPREAD = [[-1.6, 0.112], [-0.8, 0.236], [0, 0.304], [0.8, 0.236], [1.6, 0.112]];
const holdChance = (id, steady, i, before) => {
  const c = CHANCE[id]; if (!c || steady == null || !(i in OFF) || i > (c.days ?? 5) || (c.any.snow && before == null)) return null;
  const p = (mid, k, top, snow = 0) => 100 * SPREAD.reduce((s, [z, w]) => s + w * top / (1 + Math.exp(-k * (steady + z * OFF[i] - mid) - (snow && snow * Math.log1p(before)))), 0);
  return { any: p(c.any.mid, c.any.k, c.any.top, c.any.snow), lifts: Object.entries(c.lifts).map(([side, l]) => [side, Object.entries(l).filter(([name]) => i <= (c.last?.[name] ?? 5)).map(([name, mid]) => [name, p(mid, c.k, c.top, c.snow)])]) };
};
// The words for it. null = no chance worked out here, so the warning applies instead.
const holdWord = (id, steady, i, before) => { const c = holdChance(id, steady, i, before); return c && (c.any < 17.5 ? '' : `${percent(c.any)} chance ${CHANCE[id].closed ? 'that upper lifts stay closed' : CHANCE[id].any.snow ? 'of lift holds' : 'of lift wind holds'}`); };
const windWord = (g, u, hold, chance) => chance != null && g != null ? [`${g < 25 ? 'light wind' : g < 40 ? 'breezy' : g < 55 ? 'windy' : 'very windy'}${g < 40 && !chance ? '' : `, gusts ${u.wind(g)}`}`, chance].filter(Boolean).join(', ') : hold ? `${g < 40 ? 'breezy' : g < 55 ? 'windy' : 'very windy'}, gusts ${u.wind(g)}, lifts may go on hold` : g == null ? '' : g < 25 ? 'light wind' : g < 40 ? 'breezy' : g < 55 ? `windy, gusts ${u.wind(g)}` : `very windy, gusts ${u.wind(g)}, lifts may close`;
const US = { snow: v => (v < 1 ? v.toFixed(1) : String(Math.round(v))) + '″', wind: g => g + ' mph', temp: t => t + '°F' };
// id = the ski area, for its own wind limit. Without one, only very strong gusts mention the lifts.
const reason = (d, u = US, id) => [d.night >= 0.5 ? `${u.snow(d.night)} the night before${d.all >= 0.5 ? `, ${u.snow(d.all)} more that day and night` : ''}` : d.all >= 0.5 ? `${u.snow(d.all)} that day and night` : 'little or no new snow',
  windWord(d.gust, u, mayHold(id, d.even ?? d.gust, d.i), holdWord(id, d.steady, d.i, d.before)), d.rain ? 'rain possible' : `high ${u.temp(d.temp)}`, d.below ? 'rain at the base' : ''].filter(Boolean).join(', ');

// Each refresh keeps what the last one said, so the page can show what changed. Kept: full-day snow for 10 days,
// one copy at least every 5 hours, for up to 40 hours.
function snapshot(data) {
  const r = {};
  for (const x of data.resorts) r[x.id] = Object.fromEntries(ELEVS.map(e => [e, Array.from({ length: 10 }, (_, i) => {
    const a = x.average?.[e]?.[i * 2], b = x.average?.[e]?.[i * 2 + 1];
    return a == null || b == null ? null : +(a + b).toFixed(1);
  })]));
  return { made: data.made, start: data.start, r };
}
function keepPast(old, made) {
  if (!old?.resorts) return [];
  const past = [...old.past ?? []], last = past.at(-1);
  if (!last || Date.parse(old.made) - Date.parse(last.made) >= 5 * HOUR) past.push(snapshot(old));
  return past.filter(p => Date.parse(made) - Date.parse(p.made) <= 40 * HOUR);
}
// Mid-mountain snow in the 24 hours before 6 AM on days 0 to 5, for the lift hold chances that use it. Hours already over are gone from a
// forecast, so for yesterday and today it takes what the last copy made before that day said, or else the day's first copy.
function snowBefore(data, id) {
  const a = data.resorts.find(r => r.id === id)?.average?.mid ?? [], past = data.past ?? [];
  return Array.from({ length: 6 }, (_, i) => {
    const day = plus(data.start, i - 1), now = i && a[i * 2 - 2] != null && a[i * 2 - 1] != null ? a[i * 2 - 2] + a[i * 2 - 1] : null;
    if (i > 1) return now == null ? null : +now.toFixed(1);
    const p = past.filter(x => x.start < day).at(-1) ?? past.find(x => x.start === day), was = p?.r[id]?.mid?.[gap(p.start, day)];
    return was == null && now == null ? null : +Math.max(was ?? 0, now ?? 0).toFixed(1);
  });
}
// The saved forecast closest to a day old, at least 5 hours older than this one.
function earlier(data) {
  const age = p => (Date.parse(data.made) - Date.parse(p.made)) / HOUR;
  return (data.past ?? []).filter(p => age(p) >= 5).sort((a, b) => Math.abs(age(a) - 24) - Math.abs(age(b) - 24))[0];
}
// Compares the same dates, never today, which shrinks as it passes.
function change(data, id, elev, blend, from, to) {
  const p = earlier(data), was = p?.r[id]?.[elev];
  if (!was) return null;
  const off = gap(p.start, data.start), days = [];
  for (let i = Math.max(1, from); i < to; i++) {
    const a = was[i + off], x = blend[i * 2], y = blend[i * 2 + 1];
    if (a != null && x != null && y != null) days.push({ i, was: a, now: x + y });
  }
  if (!days.length) return null;
  const sum = k => days.reduce((s, d) => s + d[k], 0), before = sum('was'), now = sum('now');
  const big = (a, b) => Math.abs(b - a) >= 2 && Math.abs(b - a) >= 0.25 * Math.max(a, b);
  const moves = days.filter(d => big(d.was, d.now)).sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was)), day = moves[0];
  const hours = Math.round((Date.parse(data.made) - Date.parse(p.made)) / HOUR);
  return { before, now, moved: big(before, now) ? Math.sign(now - before) : 0, day, moves, since: hours >= 18 && hours <= 30 ? 'since yesterday' : `in the last ${hours} hours` };
}

// Chance of at least each amount over days from..to. The ensemble runs give the spread; they are scaled so that
// their middle matches the app's own total, because their 25 km grid smooths out the mountains.
// odds.areas[id][elev] = one list per run of daily snow in tenths of an inch, from odds.start.
function chances(odds, start, id, elev, from, to, total, limits = [1, 6, 12]) {
  const runs = odds?.areas?.[id]?.[elev];
  if (!runs || total == null) return null;
  const off = gap(odds.start, start);
  if (off < 0 || off > 2) return null;
  const sums = runs.map(m => m.slice(from + off, to + off)).filter(m => m.length === to - from && m.every(v => v != null)).map(m => m.reduce((a, v) => a + v, 0) / 10);
  if (sums.length < 20) return null;
  const mean = sums.reduce((a, v) => a + v, 0) / sums.length, k = mean > 0.05 ? Math.min(2.5, Math.max(0.5, total / mean)) : 1;
  return limits.map(t => Math.round(sums.filter(v => v * k >= t).length / sums.length * 100));
}
const percent = p => p == null ? '–' : p < 5 ? 'under 5%' : p > 95 ? 'over 95%' : Math.round(p / 5) * 5 + '%';

// Weather Service alerts, asked for by forecast zone. The refresh and the page both use this, so they read them the same way.
const alertZones = resorts => [...new Set(resorts.flatMap(r => (r.zones ?? []).filter(z => /^[A-Z]{2}Z\d{3}$/.test(z))))];
const alertsUrl = zones => 'https://api.weather.gov/alerts/active?zone=' + zones.join();
const readAlerts = j => j.features.map(({ properties: p }) => ({ event: p.event, area: p.areaDesc, text: p.description, action: p.instruction, ends: p.ends || p.expires, zones: p.geocode?.UGC }));
globalThis.Extras = { alertZones, alertsUrl, readAlerts, ELEVS, plus, gap, advance, norm, search, skiDays, reason, HOLDS, CHANCE, OWN_LIMITS, ownLimit, mayHold, holdChance, holdWord, snowBefore, snapshot, keepPast, earlier, change, chances, percent, CLOSE, NAMES, SHARED };
})();
