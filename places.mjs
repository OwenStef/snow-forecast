// Hard-coded ski areas: name, latitude, longitude (near mid-mountain), base and summit in feet.
// To add one, add a line. Everything else (stations, forecast offices, avalanche zones) is looked up.
const LIST = {
  'tahoe|Tahoe|America/Los_Angeles': `
Palisades Tahoe|39.191|-120.255|6200|9010
Alpine Meadows|39.170|-120.240|6835|8637
Northstar|39.256|-120.129|6330|8610
Heavenly|38.929|-119.907|6255|10067
Kirkwood|38.672|-120.072|7800|9800
Sierra-at-Tahoe|38.795|-120.085|6640|8852
Sugar Bowl|39.295|-120.345|6883|8383
Boreal|39.334|-120.350|7200|7700
Donner Ski Ranch|39.318|-120.331|7031|7781
Soda Springs|39.320|-120.380|6700|7352
Tahoe Donner|39.353|-120.265|6750|7350
Homewood|39.080|-120.175|6230|7880
Mt. Rose|39.320|-119.890|8260|9700
Diamond Peak|39.247|-119.910|6700|8540`,
  'california|Rest of California|America/Los_Angeles': `
Mammoth Mountain|37.640|-119.030|7953|11053
June Mountain|37.750|-119.075|7545|10090
Bear Valley|38.480|-120.045|6600|8500
Dodge Ridge|38.190|-119.955|6600|8200
China Peak|37.230|-119.155|7030|8709
Mt. Shasta Ski Park|41.320|-122.205|5500|7536
Big Bear Mountain|34.225|-116.862|7140|8805`,
  'idaho|Idaho|America/Boise': `
Bogus Basin|43.767|-116.100|5790|7582
Brundage|45.005|-116.155|5840|7803
Tamarack|44.670|-116.125|4900|7700
Sun Valley|43.665|-114.365|5750|9150
Soldier Mountain|43.485|-114.835|5752|7177
Pomerelle|42.318|-113.608|7762|8762
Schweitzer|48.372|-116.625|3960|6400
Silver Mountain|47.500|-116.120|4100|6300
Lookout Pass|47.455|-115.705|4500|6150`,
  'northwest|Oregon and Washington|America/Los_Angeles': `
Mt. Bachelor|43.990|-121.685|5700|9065
Mt. Hood Meadows|45.335|-121.672|4523|7300
Timberline|45.325|-121.710|4540|8540
Anthony Lakes|44.955|-118.235|7100|8000
Crystal Mountain|46.930|-121.490|4400|7012
Stevens Pass|47.742|-121.090|4061|5845
Snoqualmie|47.415|-121.420|3000|3865
Alpental|47.437|-121.440|3140|5420
Mt. Baker|48.855|-121.675|3500|5089
White Pass|46.630|-121.395|4500|6500
Mission Ridge|47.285|-120.405|4570|6820`,
  'utah|Utah|America/Denver': `
Alta|40.580|-111.635|8530|10550
Snowbird|40.568|-111.655|7760|11000
Brighton|40.592|-111.580|8755|10500
Solitude|40.612|-111.598|7988|10035
Park City|40.645|-111.530|6800|10000
Deer Valley|40.620|-111.488|6570|9570
Snowbasin|41.205|-111.870|6450|9350
Powder Mountain|41.375|-111.770|6900|9422
Brian Head|37.690|-112.835|9600|10970`,
  'colorado|Colorado|America/Denver': `
Vail|39.620|-106.365|8120|11570
Beaver Creek|39.580|-106.518|8100|11440
Breckenridge|39.475|-106.085|9600|12998
Keystone|39.585|-105.940|9280|12408
Copper Mountain|39.480|-106.160|9712|12313
Arapahoe Basin|39.635|-105.872|10520|13050
Loveland|39.680|-105.905|10800|13010
Winter Park|39.870|-105.775|9000|12060
Steamboat|40.460|-106.765|6900|10568
Aspen Snowmass|39.185|-106.955|8104|12510
Aspen Mountain|39.165|-106.820|7945|11212
Crested Butte|38.890|-106.945|9375|12162
Monarch|38.512|-106.340|10790|11952
Telluride|37.920|-107.835|8725|13150
Purgatory|37.625|-107.835|8793|10822
Wolf Creek|37.470|-106.795|10300|11904`,
  'rockies|Wyoming and Montana|America/Denver': `
Jackson Hole|43.595|-110.860|6311|10450
Grand Targhee|43.785|-110.935|7400|9920
Snow King|43.468|-110.760|6237|7808
Big Sky|45.280|-111.430|6800|11166
Bridger Bowl|45.815|-110.920|6100|8700
Whitefish|48.490|-114.355|4464|6817
Red Lodge|45.185|-109.345|7016|9416
Montana Snowbowl|47.030|-113.995|5000|7600`,
  'southwest|New Mexico and Arizona|America/Denver': `
Taos Ski Valley|36.580|-105.450|9207|12481
Ski Santa Fe|35.790|-105.790|10350|12075
Angel Fire|36.380|-105.255|8600|10677
Arizona Snowbowl|35.325|-111.700|9200|11500`,
  'east|Vermont, New Hampshire, Maine, New York|America/New_York': `
Stowe|44.535|-72.795|1559|4395
Jay Peak|44.930|-72.515|1815|3968
Killington|43.620|-72.805|1165|4241
Sugarbush|44.140|-72.895|1483|4083
Mad River Glen|44.190|-72.925|1637|3637
Stratton|43.108|-72.915|1872|3875
Okemo|43.405|-72.730|1144|3344
Bretton Woods|44.255|-71.450|1500|3100
Cannon|44.165|-71.705|1900|4080
Loon|44.045|-71.630|950|3050
Sunday River|44.465|-70.875|800|3140
Sugarloaf|45.045|-70.310|1417|4237
Whiteface|44.375|-73.885|1220|4650`,
  'canada-west|British Columbia and Alberta|America/Vancouver': `
Whistler Blackcomb|50.085|-122.930|2140|7494
Revelstoke|50.960|-118.145|1680|7300
Kicking Horse|51.295|-117.075|3900|8033
Fernie|49.460|-115.105|3450|7000
Red Mountain|49.105|-117.845|3887|6807
Big White|49.725|-118.930|4950|7606
Sun Peaks|50.900|-119.895|4117|6824
Whitewater|49.440|-117.150|5400|6700
Lake Louise|51.455|-116.125|5400|8650
Banff Sunshine|51.085|-115.775|5440|8954`,
};
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const REGIONS = Object.entries(LIST).map(([key, text]) => {
  const [id, name, tz] = key.split('|');
  return { id, name, tz, resorts: text.trim().split('\n').map(line => {
    const [n, ...v] = line.split('|'), [lat, lon, base, summit] = v.map(Number);
    return { id: slug(n), name: n, lat, lon, base, mid: Math.round((base + summit) / 2), summit };
  }) };
});

export const MODELS = [
  ['ecmwf_ifs025', 'ECMWF', 'European Centre'],
  ['ecmwf_aifs025_single', 'ECMWF AI', 'European Centre, AI model'],
  ['gfs_global', 'GFS', 'NOAA, US global'],
  ['ncep_nbm_conus', 'NBM', 'NOAA, blend of models'],
  ['gfs_hrrr', 'HRRR', 'NOAA, short range, 3 km'],
  ['icon_global', 'ICON', 'Germany'],
  ['gem_global', 'GEM', 'Canada'],
  ['ukmo_global_deterministic_10km', 'UK Met', 'United Kingdom'],
  ['meteofrance_arpege_world', 'ARPEGE', 'France'],
  ['jma_gsm', 'JMA', 'Japan'],
  ['cma_grapes_global', 'CMA', 'China'],
].map(([id, name, by]) => ({ id, name, by }));
