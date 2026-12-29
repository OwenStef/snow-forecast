// Ski areas with daily trail records in the western US and Canada: record name | lat | lon | base ft | top ft | winter UTC offset | IANA zone (from places.mjs)
export const AREAS = `palisades|39.191|-120.255|6200|9010|-8
northstar|39.256|-120.129|6330|8610|-8
heavenly|38.929|-119.907|6255|10067|-8
kirkwood|38.672|-120.072|7800|9800|-8
mammoth|37.640|-119.030|7953|11053|-8
junemountain|37.750|-119.075|7545|10090|-8
crystal|46.930|-121.490|4400|7012|-8
stevenspass|47.742|-121.090|4061|5845|-8
snowbird|40.568|-111.655|7760|11000|-7
solitude|40.612|-111.598|7988|10035|-7
parkcity|40.645|-111.530|6800|10000|-7
deervalley|40.620|-111.488|6570|9570|-7
beavercreek|39.580|-106.518|8100|11440|-7
breckenridge|39.475|-106.085|9600|12998|-7
keystone|39.585|-105.940|9280|12408|-7
copper|39.480|-106.160|9712|12313|-7
vail|39.605|-106.355|8120|11570|-7
steamboat|40.460|-106.765|6900|10568|-7
aspenmountain|39.165|-106.820|7945|11212|-7
aspenhighlands|39.165|-106.860|8040|11675|-7
crestedbutte|38.890|-106.945|9375|12162|-7
telluride|37.920|-107.835|8725|13150|-7
jacksonhole|43.595|-110.860|6311|10450|-7
bigsky|45.280|-111.430|6800|11166|-7
whistlerblackcomb|50.085|-122.930|2140|7494|-8
cypressmountain|49.400|-123.210|2700|4720|-8
lakelouise|51.455|-116.125|5400|8650|-7
banff|51.085|-115.775|5440|8954|-7
norquay|51.205|-115.605|5350|7000|-7`.split('\n').map(l => { const [id, lat, lon, base, top, tz] = l.split('|'); return { id, lat: +lat, lon: +lon, base: +base, top: +top, tz: +tz, elev: Math.round((+base + .7 * (top - base)) * .3048) }; });
