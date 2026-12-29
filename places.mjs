// Hard-coded ski areas: name, latitude, longitude (near mid-mountain), base and summit in feet.
// To add one, add a line. Everything else (stations, forecast offices, avalanche zones) is looked up.
const LIST = {
  'tahoe|Tahoe|America/Los_Angeles|West coast': `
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
Royal Gorge|39.314|-120.388|6772|7559
Truckee|39.328|-120.183|5817|5817
Homewood|39.080|-120.175|6230|7880
Mt. Rose|39.320|-119.890|8260|9700
Diamond Peak|39.247|-119.910|6700|8540`,
  'california|Rest of California|America/Los_Angeles|West coast': `
Mammoth Mountain|37.640|-119.030|7953|11053
June Mountain|37.750|-119.075|7545|10090
Bear Valley|38.480|-120.045|6600|8500
Dodge Ridge|38.190|-119.955|6600|8200
China Peak|37.230|-119.155|7030|8709
Mt. Shasta Ski Park|41.320|-122.205|5500|7536
Big Bear Mountain|34.225|-116.862|7140|8805
Snow Valley|34.222|-117.035|6800|7841
Mountain High|34.372|-117.690|6600|8200`,
  'northwest|Oregon and Washington|America/Los_Angeles|West coast': `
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
Mission Ridge|47.285|-120.405|4570|6820
Hoodoo|44.405|-121.870|4668|5703
Willamette Pass|43.600|-122.035|5120|6683
Mt. Ashland|42.080|-122.710|6383|7533
Mt. Hood Skibowl|45.295|-121.770|3500|5027
Mt. Spokane|47.920|-117.105|4200|5889
49 Degrees North|48.305|-117.565|3932|5774
Bluewood|46.080|-117.845|4545|5670`,
  'alaska|Alaska|America/Anchorage|West coast': `
Alyeska|60.965|-149.080|250|2750
Eaglecrest|58.265|-134.530|1130|2750
Arctic Valley|61.250|-149.525|2500|4000`,
  'idaho|Idaho|America/Boise|Rockies and Southwest': `
Bogus Basin|43.767|-116.100|5790|7582
Brundage|45.005|-116.155|5840|7803
Tamarack|44.670|-116.125|4900|7700
Sun Valley|43.665|-114.365|5750|9150
Soldier Mountain|43.485|-114.835|5752|7177
Pomerelle|42.318|-113.608|7762|8762
Schweitzer|48.372|-116.625|3960|6400
Silver Mountain|47.500|-116.120|4100|6300
Lookout Pass|47.455|-115.705|4500|6150
Pebble Creek|42.775|-112.160|6360|8560
Kelly Canyon|43.640|-111.625|5600|6600
Magic Mountain|42.185|-114.285|6500|7240`,
  'utah|Utah|America/Denver|Rockies and Southwest': `
Alta|40.580|-111.635|8530|10550
Snowbird|40.568|-111.655|7760|11000
Brighton|40.592|-111.580|8755|10500
Solitude|40.612|-111.598|7988|10035
Park City|40.645|-111.530|6800|10000
Deer Valley|40.620|-111.488|6570|9570
Snowbasin|41.205|-111.870|6450|9350
Powder Mountain|41.375|-111.770|6900|9422
Brian Head|37.690|-112.835|9600|10970
Sundance|40.385|-111.585|6100|8250
Beaver Mountain|41.965|-111.545|7200|8860
Nordic Valley|41.310|-111.865|5440|6400
Eagle Point|38.320|-112.385|9100|10600`,
  'colorado|Colorado|America/Denver|Rockies and Southwest': `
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
Wolf Creek|37.470|-106.795|10300|11904
Aspen Highlands|39.165|-106.860|8040|11675
Eldora|39.935|-105.590|9200|10600
Ski Cooper|39.362|-106.302|10500|11700
Sunlight|39.390|-107.345|7885|9895
Powderhorn|39.060|-108.155|8200|9850
Silverton Mountain|37.890|-107.665|10400|12300`,
  'rockies|Wyoming and Montana|America/Denver|Rockies and Southwest': `
Jackson Hole|43.595|-110.860|6311|10450
Grand Targhee|43.785|-110.935|7400|9920
Snow King|43.468|-110.760|6237|7808
Big Sky|45.280|-111.430|6800|11166
Bridger Bowl|45.815|-110.920|6100|8700
Whitefish|48.490|-114.355|4464|6817
Red Lodge|45.185|-109.345|7016|9416
Montana Snowbowl|47.030|-113.995|5000|7600
Discovery|46.255|-113.245|6480|8150
Lost Trail|45.690|-113.950|6400|8200
Showdown|46.835|-110.705|6800|8200
Great Divide|46.750|-112.315|5750|7330
Blacktail Mountain|48.010|-114.365|5236|6780
Snowy Range|41.345|-106.185|8798|9663`,
  'southwest|New Mexico and Arizona|America/Denver|Rockies and Southwest': `
Taos Ski Valley|36.580|-105.450|9207|12481
Ski Santa Fe|35.790|-105.790|10350|12075
Angel Fire|36.380|-105.255|8600|10677
Arizona Snowbowl|35.325|-111.700|9200|11500
Red River|36.700|-105.415|8750|10350
Sipapu|36.150|-105.555|8200|9255
Ski Apache|33.400|-105.790|9600|11500
Sunrise Park|33.965|-109.565|9200|11100
Lee Canyon|36.305|-115.680|8510|9370`,
  'midwest|Midwest|America/Chicago|Midwest and East': `
Lutsen|47.665|-90.725|650|1688
Spirit Mountain|46.720|-92.215|610|1310
Afton Alps|44.855|-92.785|690|1060
Welch Village|44.565|-92.735|690|1060
Granite Peak|44.935|-89.685|1242|1942
Cascade Mountain|43.500|-89.515|820|1280
Whitecap Mountains|46.400|-90.395|1295|1750
Big Powderhorn|46.505|-90.100|1200|1822
Mount Bohemia|47.390|-88.015|600|1500
Marquette Mountain|46.510|-87.420|760|1360
Boyne Mountain|45.165|-84.930|620|1150
The Highlands|45.468|-84.925|740|1290
Nub's Nob|45.472|-84.900|900|1338
Crystal Mountain (MI)|44.520|-85.990|757|1132
Terry Peak|44.325|-103.835|5900|7100
Perfect North Slopes|39.150|-84.885|400|800`,
  'vermont|Vermont|America/New_York|Midwest and East': `
Stowe|44.535|-72.795|1559|4395
Jay Peak|44.930|-72.515|1815|3968
Killington|43.620|-72.805|1165|4241
Sugarbush|44.140|-72.895|1483|4083
Mad River Glen|44.190|-72.925|1637|3637
Stratton|43.108|-72.915|1872|3875
Okemo|43.405|-72.730|1144|3344
Smugglers' Notch|44.570|-72.785|1030|3640
Mount Snow|42.970|-72.905|1900|3600
Bolton Valley|44.415|-72.850|2100|3150
Burke Mountain|44.580|-71.905|1210|3267
Pico|43.660|-72.835|2000|3967
Bromley|43.220|-72.935|1950|3284
Magic Mountain (VT)|43.195|-72.775|1350|2850
Middlebury Snowbowl|43.940|-72.960|1720|2720`,
  'new-england|New Hampshire, Maine, Massachusetts|America/New_York|Midwest and East': `
Bretton Woods|44.255|-71.450|1500|3100
Cannon|44.165|-71.705|1900|4080
Loon|44.045|-71.630|950|3050
Sunday River|44.465|-70.875|800|3140
Sugarloaf|45.045|-70.310|1417|4237
Wildcat|44.260|-71.225|1950|4062
Attitash|44.075|-71.235|600|2350
Waterville Valley|43.960|-71.540|1984|4004
Mount Sunapee|43.320|-72.070|1233|2743
Gunstock|43.535|-71.375|920|2267
Saddleback|44.945|-70.520|2120|4120
Wachusett|42.495|-71.888|1006|2006
Jiminy Peak|42.548|-73.285|1230|2380
Berkshire East|42.620|-72.880|660|1840
Dartmouth Skiway|43.787|-72.434|975|1943`,
  'new-york|New York|America/New_York|Midwest and East': `
Whiteface|44.375|-73.885|1220|4650
Gore Mountain|43.680|-74.020|998|3600
Hunter Mountain|42.190|-74.225|1600|3200
Windham|42.290|-74.255|1500|3100
Belleayre|42.140|-74.510|2025|3429
Greek Peak|42.505|-76.150|1148|2100
Holiday Valley|42.262|-78.670|1500|2250
Bristol Mountain|42.745|-77.405|1000|2200`,
  'mid-atlantic|Pennsylvania to North Carolina|America/New_York|Midwest and East': `
Blue Mountain (PA)|40.815|-75.515|460|1600
Camelback|41.050|-75.355|1250|2100
Elk Mountain|41.720|-75.560|1693|2693
Seven Springs|40.020|-79.295|2240|2994
Mountain Creek|41.185|-74.510|440|1480
Wisp|39.555|-79.365|2415|3115
Snowshoe|38.405|-79.995|3348|4848
Timberline Mountain|39.040|-79.400|3268|4268
Massanutten|38.410|-78.754|1750|2925
Wintergreen|37.930|-78.940|2512|3515
Beech Mountain|36.190|-81.880|4675|5506
Sugar Mountain|36.125|-81.870|4100|5300
Cataloochee|35.560|-83.090|4660|5400`,
  'canada-bc|British Columbia|America/Vancouver|Canada': `
Whistler Blackcomb|50.085|-122.930|2140|7494
Revelstoke|50.960|-118.145|1680|7300
Kicking Horse|51.295|-117.075|3900|8033
Fernie|49.460|-115.105|3450|7000
Red Mountain|49.105|-117.845|3887|6807
Big White|49.725|-118.930|4950|7606
Sun Peaks|50.900|-119.895|4117|6824
Whitewater|49.440|-117.150|5400|6700
SilverStar|50.360|-119.060|3780|6280
Panorama|50.455|-116.245|3800|7800
Kimberley|49.685|-116.005|4035|6500
Cypress Mountain|49.400|-123.210|2700|4720
Mount Washington|49.745|-125.305|3600|5215
Apex Mountain|49.385|-119.905|5167|7187`,
  'canada-alberta|Alberta|America/Edmonton|Canada': `
Lake Louise|51.455|-116.125|5400|8650
Banff Sunshine|51.085|-115.775|5440|8954
Mt. Norquay|51.205|-115.605|5350|7000
Nakiska|50.940|-115.170|5003|7415
Marmot Basin|52.800|-118.090|5570|8570
Castle Mountain|49.320|-114.420|4630|7461`,
  'canada-east|Quebec and Ontario|America/Toronto|Canada': `
Mont Tremblant|46.215|-74.575|870|2871
Mont-Sainte-Anne|47.085|-70.930|575|2625
Le Massif|47.280|-70.605|118|2645
Stoneham|47.030|-71.385|695|2075
Mont Sutton|45.090|-72.560|1300|3150
Bromont|45.300|-72.650|590|1854
Owl's Head|45.065|-72.310|700|2480
Blue Mountain (ON)|44.500|-80.315|750|1483`,
  'hokkaido|Hokkaido, Japan|Asia/Tokyo|Japan': `
Niseko United|42.862|140.675|837|3898
Rusutsu|42.745|140.925|1312|3261
Kiroro|43.077|140.992|1706|3871
Furano|43.325|142.345|804|3524
Tomamu|43.065|142.610|1923|3842
Sahoro|43.165|142.790|1345|3379
Asahidake|43.655|142.820|3609|5249
Kamui Ski Links|43.695|142.200|492|2464
Sapporo Teine|43.080|141.195|1115|3356
Sapporo Kokusai|43.080|141.080|2067|3609`,
  'honshu|Honshu, Japan|Asia/Tokyo|Japan': `
Happo-one|36.700|137.820|2493|6007
Hakuba Goryu and 47|36.665|137.830|2520|5394
Tsugaike Kogen|36.760|137.870|2625|5591
Hakuba Cortina|36.787|137.880|2861|4600
Nozawa Onsen|36.915|138.455|1854|5413
Shiga Kogen|36.720|138.495|4396|7569
Madarao|36.855|138.285|2625|4396
Myoko Akakura|36.885|138.165|2254|4892
Lotte Arai|36.985|138.160|1079|4199
Naeba|36.790|138.775|2953|5869
Kagura|36.855|138.760|2034|6053
Gala Yuzawa|36.945|138.790|840|3875
Tanigawadake Tenjindaira|36.825|138.945|2461|4921
Zao Onsen|38.165|140.405|2559|5449
Alts Bandai|37.625|140.040|2405|4206
Geto Kogen|39.210|140.900|2100|3510
Appi Kogen|40.005|140.965|2034|4357
Hakkoda|40.675|140.860|2159|4344`,
  'france|France|Europe/Paris|Europe': `
Chamonix|45.955|6.935|3396|9072
Val Thorens|45.290|6.575|5906|10597
Courchevel|45.395|6.635|3609|8983
Méribel|45.385|6.560|4593|9685
Val d'Isère|45.440|6.960|5856|10827
Tignes|45.455|6.895|5085|11339
Les Arcs|45.565|6.815|3937|10584
La Plagne|45.505|6.690|3960|10390
Alpe d'Huez|45.105|6.085|3691|10925
Les Deux Alpes|45.005|6.145|4199|11558
La Grave|45.025|6.285|4823|11594
Serre Chevalier|44.920|6.550|3937|9186
Avoriaz|46.185|6.770|3609|7395
Flaine|46.000|6.690|5249|8136
Megève|45.850|6.640|2789|7720
La Clusaz|45.890|6.450|3445|8153`,
  'switzerland|Switzerland|Europe/Zurich|Europe': `
Zermatt|45.995|7.755|5125|12792
Verbier|46.090|7.255|4429|10925
St. Moritz|46.505|9.815|5814|10030
Davos Klosters|46.825|9.815|2657|9331
Laax|46.840|9.225|3609|9902
Andermatt|46.610|8.610|4738|9715
Engelberg|46.785|8.405|3291|9908
Saas-Fee|46.090|7.910|5906|11722
Grindelwald and Wengen|46.590|7.965|3097|7874
Mürren|46.560|7.860|2612|9744
Arosa Lenzerheide|46.780|9.630|4032|9400
Crans-Montana|46.330|7.480|4954|9603`,
  'austria|Austria and Germany|Europe/Vienna|Europe': `
St. Anton|47.145|10.245|4278|9222
Lech Zürs|47.200|10.155|4757|8038
Ischgl|46.985|10.320|4462|9423
Sölden|46.965|10.970|4429|10958
Obergurgl|46.865|11.020|5906|10105
Stubai Glacier|46.985|11.120|5561|10531
Mayrhofen|47.165|11.815|2067|8202
Hintertux|47.075|11.670|4921|10663
Kitzbühel|47.420|12.360|2493|6562
Saalbach|47.385|12.640|2723|6877
Kitzsteinhorn|47.205|12.685|2520|9938
Bad Gastein|47.115|13.100|2822|7546
Obertauern|47.250|13.555|5348|7589
Schladming|47.375|13.715|2388|6611
Garmisch-Classic|47.455|11.070|2428|6726
Zugspitze|47.412|10.980|6562|8924`,
  'italy|Italy|Europe/Rome|Europe': `
Cortina d'Ampezzo|46.540|12.095|3993|9278
Val Gardena|46.550|11.765|4055|8261
Alta Badia|46.550|11.880|4344|9114
Kronplatz|46.745|11.950|3192|7464
Arabba|46.480|11.880|4744|10725
Madonna di Campiglio|46.235|10.850|2795|8215
Livigno|46.550|10.120|5958|9177
Bormio|46.440|10.385|3937|9898
Cervinia|45.935|7.655|5000|11417
Courmayeur|45.785|6.935|3953|9039
La Thuile|45.700|6.930|4728|8661
Monterosa|45.875|7.810|3976|10745
Sestriere|44.945|6.875|5046|9150`,
  'spain|Spain and Andorra|Europe/Madrid|Europe': `
Grandvalira|42.565|1.665|5610|8661
Pal Arinsal|42.560|1.470|5085|8323
Ordino Arcalís|42.635|1.490|6365|8612
Baqueira Beret|42.695|0.960|4921|8563
Formigal|42.785|-0.400|4925|7431
Cerler|42.570|0.550|4921|8629
Sierra Nevada|37.080|-3.385|6890|10827`,
  'scandinavia|Norway and Sweden|Europe/Stockholm|Europe': `
Åre|63.420|13.080|1247|4327
Sälen|61.170|13.000|1877|2861
Riksgränsen|68.420|18.110|1706|2982
Trysil|61.308|12.200|1296|3609
Hemsedal|60.845|8.505|2034|4757
Hafjell|61.240|10.480|640|3474
Voss|60.645|6.380|932|3163
Narvik|68.430|17.460|427|3301`,
  // Backcountry touring spots: trailhead and the top of the usual terrain. Keep these last, and keep commas out of
  // the names, because the widgets look places up by name in this order and split lists at commas.
  'bc-california|California and Nevada backcountry|America/Los_Angeles|Backcountry': `
Donner Pass|39.310|-120.325|7050|8250
Castle Peak|39.362|-120.350|7200|9100
Tamarack Peak|39.317|-119.920|8600|9900
Mount Tallac|38.906|-120.099|6400|9735
Carson Pass|38.690|-119.985|8570|9580
Ebbetts Pass|38.545|-119.811|7100|9000
Sonora Pass|38.320|-119.600|8500|11400
Matterhorn Peak|38.110|-119.385|7100|12200
Tioga Pass|37.930|-119.230|9000|12000
Mammoth Lakes Basin|37.590|-119.000|8900|11600
Rock Creek|37.445|-118.745|8900|12500
Bishop Creek|37.180|-118.560|8500|12500
Mount Shasta Avalanche Gulch|41.370|-122.215|6950|10400
Lassen Peak|40.480|-121.505|6700|10400
Jakes Peak|38.975|-120.120|6300|9180
Echo Peak|38.850|-120.070|7000|8900
Virginia Lakes|38.045|-119.270|9300|12000
Lamoille Canyon|40.600|-115.375|7400|10800
Convict Lake|37.575|-118.856|7620|12241
June Lake|37.758|-119.107|7545|10909
Waterhouse Peak|38.782|-119.955|7740|9497
Onion Valley|36.760|-118.351|9200|13589
Mount Baldy|34.277|-117.639|6000|10064`,
  'bc-northwest|Oregon and Washington backcountry|America/Los_Angeles|Backcountry': `
Artist Point|48.850|-121.692|4200|5500
Washington Pass|48.525|-120.650|5000|7500
Skyline Lake|47.755|-121.090|4060|5500
Commonwealth Basin|47.440|-121.405|3000|5900
Blewett Pass|47.335|-120.578|4100|6000
Mount Rainier Paradise|46.800|-121.730|5400|10000
Mount St. Helens|46.180|-122.190|2700|8300
Hurricane Ridge|47.970|-123.500|5200|5750
Mount Hood South Side|45.355|-121.710|5900|9300
Tumalo Mountain|44.022|-121.665|6350|7775
Crater Lake Rim|42.910|-122.145|7100|8000
McCully Basin|45.255|-117.140|5600|9000
Broken Top|44.080|-121.700|6300|9000
Mount Bailey|43.155|-122.220|5300|8300
Mount Adams South Climb|46.165|-121.497|5600|11500
Bullion Basin|46.935|-121.465|4400|6479
Tilly Jane|45.407|-121.625|3819|5700
Anthony Lakes Backcountry|44.953|-118.232|7100|8646
Santiam Pass|44.434|-121.844|4817|7844
Mount Thielsen|43.150|-122.096|5300|9182
Chinook Pass|46.870|-121.512|5430|6452
Alpental Valley|47.445|-121.423|3100|4400`,
  'bc-idaho|Idaho backcountry|America/Boise|Backcountry': `
Mores Creek Summit|43.932|-115.666|6100|8100
Banner Summit|44.305|-115.235|7050|8700
Redfish Lake|44.110|-114.960|6550|10000
Galena Summit|43.871|-114.713|8000|10000
Smoky Mountains|43.760|-114.570|6800|9500
Lick Creek Summit|45.030|-115.930|6000|8500
Saint Regis Basin|47.435|-115.720|4700|6300
Roman Nose|48.630|-116.590|4000|7200`,
  'bc-utah|Utah backcountry|America/Denver|Backcountry': `
Tony Grove|41.895|-111.645|6300|9900
Ben Lomond|41.363|-111.955|6000|9700
Butler Fork|40.650|-111.660|7100|9800
Cardiff Pass|40.597|-111.652|8600|10400
White Pine Canyon|40.550|-111.685|7700|11000
Timpanogos|40.395|-111.625|6900|11000
Wolf Creek Pass (UT)|40.485|-111.035|8500|9900
Trial Lake|40.680|-110.950|8900|11000
Fairview Canyon|39.670|-111.320|8700|9900
La Sal Mountains|38.455|-109.255|9600|12000
Franklin Basin|41.940|-111.590|6700|9000
Grizzly Gulch|40.598|-111.620|8700|10500
Days Fork|40.620|-111.635|7400|10400
Abajo Mountains|37.840|-109.465|8500|11300
Mill Creek Canyon|40.686|-111.698|6161|10246`,
  'bc-colorado|Colorado and Southwest backcountry|America/Denver|Backcountry': `
Cameron Pass|40.520|-105.893|10280|12500
Buffalo Pass|40.545|-106.685|8600|10500
Rabbit Ears Pass|40.385|-106.610|9400|10500
Hidden Valley (CO)|40.395|-105.655|9400|12000
Brainard Lake|40.080|-105.580|10000|12500
Berthoud Pass|39.798|-105.777|11300|12500
Loveland Pass|39.664|-105.879|11000|12900
Vail Pass|39.530|-106.215|10600|12000
Hoosier Pass|39.360|-106.065|10900|13300
Ashcroft|39.050|-106.800|9500|13000
Marble|39.090|-107.190|8000|11500
Washington Gulch|38.950|-107.020|9500|12300
Red Mountain Pass|37.899|-107.712|11000|13000
Coal Bank Pass|37.700|-107.778|10600|12500
Lizard Head Pass|37.810|-107.910|10200|12500
Williams Lake (Taos)|36.565|-105.430|10200|12500
Jones Pass|39.775|-105.880|10400|12700
Kebler Pass|38.850|-107.100|9000|11500
Mayflower Gulch|39.425|-106.160|10950|12500
Saint Marys Glacier|39.835|-105.645|10400|11700
Molas Pass|37.740|-107.698|10900|12500
San Francisco Peaks|35.335|-111.670|9300|12300
Wolf Creek Pass (CO)|37.491|-106.810|10857|11820
Monarch Pass|38.496|-106.322|11312|11898
Bear Lake|40.311|-105.669|9450|12324
East Portal|39.877|-105.667|9200|13294
Quandary Peak|39.392|-106.084|10884|14271
Santa Fe Baldy|35.814|-105.780|10350|12622
Tennessee Pass|39.365|-106.363|10424|13209
Buffalo Mountain|39.618|-106.127|9720|12781
Ophir|37.857|-107.831|9725|12421
Grand Mesa|39.069|-108.090|9497|10500
Guanella Pass|39.596|-105.693|10867|14060
Independence Pass|39.094|-106.571|12095|13198
Snodgrass Mountain|38.929|-106.979|9491|11145`,
  'bc-rockies|Wyoming and Montana backcountry|America/Denver|Backcountry': `
Teton Pass|43.497|-110.955|7700|10000
Grand Teton National Park|43.690|-110.790|6700|10500
Togwotee Pass|43.752|-110.069|9000|11000
Snowy Range Pass|41.345|-106.300|9800|11800
Cooke City|45.025|-109.930|7600|10500
Bacon Rind|44.965|-111.110|7000|9500
Lionhead|44.730|-111.320|7000|9800
Beehive Basin|45.335|-111.390|7900|10700
Hyalite Canyon|45.440|-110.960|7000|10000
Marias Pass|48.300|-113.400|5200|7500
Jewel Basin|48.160|-113.950|4500|7400
Lolo Pass|46.635|-114.580|5200|6500
Battle Pass|41.155|-106.975|9000|10500
Powder River Pass|44.150|-107.080|9000|10400
Ross Peak Meadows|45.852|-110.929|6244|9004
Mount Ellis|45.592|-110.939|5480|8331
Teton Canyon|43.751|-110.882|7000|11106
Lost Trail Pass|45.706|-113.966|7014|8460
Gash Point|46.424|-114.296|5796|8886`,
  'bc-alaska|Alaska backcountry|America/Anchorage|Backcountry': `
Turnagain Pass|60.780|-149.210|1000|3500
Hatcher Pass|61.775|-149.300|3000|4900
Thompson Pass|61.135|-145.730|2600|5000
Summit Lake (AK)|60.630|-149.500|1300|4000
Arctic Valley Backcountry|61.250|-149.525|2500|4101`,
  'bc-new-england|Northeast backcountry|America/New_York|Backcountry': `
Tuckerman Ravine|44.262|-71.297|2030|5100
Gulf of Slides|44.245|-71.285|2030|4900
Baldface Glade|44.236|-71.055|500|3000
Maple Villa Glade|44.105|-71.118|500|2200
West Side Glade|44.085|-71.205|600|1200
Cooley-Jericho Glade|44.168|-71.813|1200|2600
Crescent Ridge Glade|44.400|-71.298|1800|3200
Ski Tow Glade|44.453|-71.573|1300|2050
The Pike Glades|44.005|-71.973|700|2050
Black and White Glade|44.580|-70.637|700|2300
Oquossoc Glade|44.944|-70.778|1500|2440
Doublehead|44.168|-71.131|1500|3050
Mount Cardigan|43.650|-71.914|1400|3150
Mount Moosilauke|44.024|-71.831|2450|4800
Katahdin Chimney Pond|45.915|-68.905|1500|4500
Brandon Gap|43.835|-72.960|1800|3300
Braintree Mountain|43.952|-72.775|1290|3030
Dutch Hill|42.812|-73.004|1940|2600
Willoughby State Forest|44.713|-72.060|1300|2650
Camels Hump|44.320|-72.886|1500|4080
Thunderbolt Trail|42.638|-73.158|1200|3490
Mount Marcy|44.113|-73.924|2180|5340
Wright Peak|44.152|-73.980|2180|4580
Bolton Valley Backcountry|44.433|-72.855|2100|3690
Mount Mansfield West Side|44.537|-72.824|2246|4393
Ammonoosuc Ravine|44.263|-71.340|2492|5000`,
};
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/'/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const WEST = ['tahoe', 'california', 'northwest', 'idaho', 'utah', 'colorado', 'rockies', 'southwest'];
// In Alaska every model runs too wet, so rain and snow are cut to 70% there. Fitted to 21 stations near Alyeska,
// Arctic Valley and Eaglecrest from Sept 23 to Dec 24, 2026. Tested on weeks and areas left out of the fit, it cut the
// miss on days 1 to 3 by 16% to 20%, but days when over an inch of water fell came out 2% to 13% worse.
export const SCALE = { alaska: 0.7, 'bc-alaska': 0.7 };
// Where snow near freezing is counted as wetter: none falls above 2 C instead of 2.5 C, and it is less fluffy from -3 C up (snowShare and
// snowRatio in engine.mjs). Our totals ran 22% high there, nearly all of it near freezing. Fitted at 450 people who measure new snow, on
// winter 2024-25. On November 2023 to January 2024, which nothing here had used, the average miss was 13% smaller and 11% smaller on days of
// 4 inches or more. Last winter it was 6% and 3% smaller. The West ran only a few percent high near freezing, so it keeps the older rule.
// Eastern Canada got the same rule unfitted: 9% smaller at 57 stations over three winters, and 5% smaller on days of 4 inches or more. British
// Columbia did not clearly gain on big days, big days got worse in Alaska, and Alberta had too few stations to tell.
const THAW = ['canada-east', 'vermont', 'new-england', 'new-york', 'bc-new-england', 'mid-atlantic', 'midwest'];
// How much each model counts toward the average, on day 1 and on days 2 to 4. From day 5, on days with no number here, and
// in regions with no list here, every model counts the same.
// west: fitted to SNOTEL precipitation from Sept 23 to Dec 24, 2026. Checked since on two full winters of the models' first
// hours (2024-25 and 2025-26): it missed by 5% less than an equal average, and by less in all 12 months.
// canada-bc: fitted to about 120 gauges, on winter 2024-25 and fall 2026 before Nov 22. On winter 2025-26 and on the storms after
// Nov 22 it missed by 13% to 15% less. At snow stations just south of the border it won in winter and tied in fall. Days 2 to 4
// lost there, so they stay equal. alaska: the western day 1 numbers missed by 3% to 4% less there.
const WESTERN = {
  ecmwf_ifs025: [0.7, 0.5], ecmwf_aifs025_single: [1, 1.8], gfs_global: [0.8, 0.7], ncep_nbm_conus: [2.5, 2],
  gfs_hrrr: [1.7, 1], icon_global: [1, 1.1], gem_global: [0.7, 0.8], ukmo_global_deterministic_10km: [1.7, 1.8],
  meteofrance_arpege_world: [0.6, 0.5], jma_gsm: [0.4, 0.2], cma_grapes_global: [0.1, 0.4],
};
export const WEIGHTS = {
  west: WESTERN,
  'canada-bc': {
    ecmwf_ifs025: [0.3], ecmwf_aifs025_single: [0.3], gfs_global: [0.7], ncep_nbm_conus: [3.6], gfs_hrrr: [2], icon_global: [0.5],
    gem_global: [0.4], ukmo_global_deterministic_10km: [1], meteofrance_arpege_world: [1.3], jma_gsm: [0.4], cma_grapes_global: [0.5],
  },
  alaska: Object.fromEntries(Object.entries(WESTERN).map(([id, [first]]) => [id, [first]])),
};
// How much each model counts toward the gust. The ones left out give no gusts. Fitted to western station gusts from Sept 26 to
// Nov 20, 2026, then checked once on winter 2024-25, which no gust test had used: it missed by 4.8% less than an equal average (3.1% less
// within 12 miles of a ski area) and told more days of 45 mph right. Days 2 and 3 were checked on Nov 21 to Dec 26, 2026, and missed by
// 4.0% and 3.5% less. The lift warnings and chances were set on the equal average, so they keep it: see `even` and `steady` in engine.mjs.
export const GUSTS = {
  ecmwf_ifs025: 0.8, gfs_global: 0.5, ncep_nbm_conus: 2.7, gfs_hrrr: 1.4, icon_global: 0.6, gem_global: 0.5,
  ukmo_global_deterministic_10km: 1.1, meteofrance_arpege_world: 0.5, cma_grapes_global: 0.8,
};
// How much each model counts toward the low temperature. Fitted to 840 SNOTEL stations on winter 2024-25. Checked on winter 2025-26 it
// missed by 16% less than an equal average, and on real forecasts from fall 2026 by 10% less on day 1, 9% on day 2 and 3% on day 7. The UK Met
// and CMA models run far too cold at night. At 602 airport, road and fire weather stations it was 6% to 17% closer too.
export const LOWS = {
  ecmwf_ifs025: 1, ecmwf_aifs025_single: 0.5, gfs_global: 0.5, ncep_nbm_conus: 5, gfs_hrrr: 0.5, icon_global: 0.6, gem_global: 0.5,
  ukmo_global_deterministic_10km: 0.8, meteofrance_arpege_world: 0.7, jma_gsm: 0.5, cma_grapes_global: 0.5,
};
// The same for the high of the day. The models run about 2 F too cold there, so ADD is put on top, in F. Weights alone did not hold up in fall.
// Together they missed by 15% less on winter 2025-26 and 6% to 8% less this fall at SNOTEL stations, and by 14% to 27% less at the other 602.
export const HIGHS = {
  ecmwf_ifs025: 1, ecmwf_aifs025_single: 0.5, gfs_global: 0.5, ncep_nbm_conus: 3.6, gfs_hrrr: 0.5, icon_global: 1.7, gem_global: 0.5,
  ukmo_global_deterministic_10km: 0.5, meteofrance_arpege_world: 0.6, jma_gsm: 0.5, cma_grapes_global: 1,
};
export const ADD = 1.6;
// In the West what is added follows the gap between the day's high and low, in F, because the models run coldest on sunny, dry days: about 1 F on
// a cloudy day and 2.5 F on a clear one. Fitted on winter 2024-25. On February to April 2024, which nothing here had used, highs missed by 4%
// less than with ADD at 822 SNOTEL and 560 other stations. This fall it was 1% to 2% closer through day 4 and no better by day 6.
export const SWING = { start: -0.13, share: 0.11 };
// Where those three lists are used, and through which day. Outside the West nothing was fitted: the same numbers were checked at 217 airport
// stations near ski areas on winter 2025-26 and fall 2026, and kept where both seasons were at least 2% closer. Highs were 17% to 32% closer in
// the East and Midwest, and lows 3% to 9%. What is missing here did not pass, such as gusts in the East and highs in British Columbia.
export const AIR = {
  west: { gust: 3, low: 7, high: 7, swing: 5 }, northeast: { low: 5, high: 5 }, 'mid-atlantic': { low: 3, high: 5 }, midwest: { low: 3, high: 5 },
  'canada-bc': { low: 5 }, 'canada-alberta': { gust: 3, low: 5 }, alaska: { gust: 3, high: 5 },
};
const NORTHEAST = ['vermont', 'new-england', 'new-york', 'bc-new-england'];
// Who looks after a backcountry spot, for its parking and access rules. These are links only: their maps and words are their own.
const GBA = 'Granite Backcountry Alliance', gba = 'https://granitebackcountryalliance.org/', CTA = 'Catamount Trail Association', cta = 'https://catamounttrail.org/bc-zones/bc-zones/';
export const GUIDES = {
  'tuckerman-ravine': ['Mount Washington Avalanche Center', 'https://www.mountwashingtonavalanchecenter.org/'], 'gulf-of-slides': ['Mount Washington Avalanche Center', 'https://www.mountwashingtonavalanchecenter.org/'],
  'baldface-glade': [GBA, gba + 'baldface'], 'maple-villa-glade': [GBA, gba + 'bartlett-mountain'], 'west-side-glade': [GBA, gba + 'westsideglade'], 'cooley-jericho-glade': [GBA, gba + 'cooleyjericho-glade'],
  'crescent-ridge-glade': ['Trail Finder', 'https://www.trailfinder.info/trails/trail/crescent-ridge-glade'], 'ski-tow-glade': [GBA, gba + 'ski-tow-glade'], 'the-pike-glades': [GBA, gba + 'the-pike-glades'], 'black-and-white-glade': [GBA, gba + 'black-white-glade'],
  'oquossoc-glade': ['High Peaks Alliance', 'https://highpeaksalliance.org/blog/oquossoc-glade-is-ready-for-snow/'], 'brandon-gap': [CTA, cta + 'brandon-gap-rasta/'], 'braintree-mountain': [CTA, cta + 'braintree-mountain-forest-rasta/'],
  'dutch-hill': [CTA, cta + 'dutch-hill-recreation-area-dhash/'], 'willoughby-state-forest': [CTA, cta + 'willoughby-state-forest-nekbc/'],
};
// every = hours between refreshes. Open-Meteo's free limit is 10,000 calls a day, so the western US comes first:
// one place costs 4.57 calls in the US and Canada and 3.77 abroad (CALLS). That is 113 places x 8 a day, 98 others in North
// America x 4, and 100 abroad and 153 backcountry spots x 2: about 8,080, plus an estimated 1,400 for storm odds. That leaves room for 2 more. Check this
// sum before adding places or refreshing more often.
export const REGIONS = Object.entries(LIST).map(([key, text]) => {
  const [id, name, tz, area] = key.split('|');
  const abroad = area === 'Japan' || area === 'Europe', touring = area === 'Backcountry';
  const west = WEST.includes(id) || (touring && !['bc-alaska', 'bc-new-england'].includes(id));
  // weights = which list in WEIGHTS its snow average uses, or null for an equal one. air = its line in AIR, for gusts, highs and lows, or null.
  const air = west ? 'west' : id === 'bc-alaska' ? 'alaska' : NORTHEAST.includes(id) ? 'northeast' : AIR[id] ? id : null;
  return { id, name, tz, area, abroad, touring, scale: SCALE[id] ?? 1, thaw: THAW.includes(id), west, weights: west ? 'west' : id === 'bc-alaska' ? 'alaska' : WEIGHTS[id] ? id : null, air, every: WEST.includes(id) ? 3 : abroad || touring ? 12 : 6, resorts: text.trim().split('\n').map(line => {
    const [n, ...v] = line.split('|'), [lat, lon, base, summit] = v.map(Number);
    return { id: slug(n), name: n, lat, lon, base, mid: Math.round((base + summit) / 2), summit };
  }) };
});

// Other words people type for a region: its states, its best-known towns, and its postal codes. The search and
// both widgets read them from data/regions.json.
export const ALSO = {
  tahoe: ['Lake Tahoe', 'Nevada', 'Reno', 'South Lake Tahoe'], california: ['California', 'CA', 'Southern California', 'Los Angeles'],
  northwest: ['Oregon', 'Washington', 'OR', 'WA', 'Pacific Northwest', 'PNW', 'Seattle', 'Portland', 'Bend'], alaska: ['AK', 'Anchorage'], idaho: ['ID', 'Boise'],
  utah: ['UT', 'Salt Lake City', 'Salt Lake'], colorado: ['CO', 'Denver'], rockies: ['Wyoming', 'Montana', 'WY', 'MT', 'Bozeman'],
  southwest: ['New Mexico', 'Arizona', 'NM', 'AZ', 'Nevada', 'Las Vegas', 'Flagstaff'], midwest: ['Minnesota', 'Wisconsin', 'Michigan', 'MN', 'WI', 'MI', 'South Dakota', 'Indiana'], vermont: ['VT'],
  'new-england': ['New England', 'New Hampshire', 'Maine', 'Massachusetts', 'NH', 'ME', 'MA', 'Boston'], 'new-york': ['NY', 'Lake Placid'],
  'bc-new-england': ['New England backcountry', 'New York backcountry', 'New Hampshire', 'Vermont', 'Maine', 'Adirondacks', 'White Mountains', 'NH', 'VT', 'ME'],
  'mid-atlantic': ['Mid-Atlantic', 'Pennsylvania', 'North Carolina', 'West Virginia', 'Maryland', 'New Jersey', 'Virginia', 'PA', 'NC', 'WV', 'MD', 'NJ', 'VA', 'Poconos'],
  'canada-bc': ['BC', 'Vancouver'], 'canada-alberta': ['AB', 'Calgary'], 'canada-east': ['Quebec', 'Ontario', 'QC', 'ON', 'Montreal', 'Toronto'],
  hokkaido: ['Japan', 'Sapporo'], honshu: ['Japan', 'Nagano', 'Niigata', 'Tokyo'], france: ['French Alps', 'Alps'], switzerland: ['Swiss Alps', 'Alps'],
  austria: ['Germany', 'Tyrol', 'Innsbruck', 'Alps'], italy: ['Dolomites', 'Alps'], spain: ['Pyrenees', 'Barcelona'], scandinavia: ['Scandinavia'],
};

// Models that reach past 14 days. Open-Meteo charges variables x models / 10 for up to 14 days and more beyond, so only
// these are asked for all 16. The others stop sooner anyway, and lose nothing.
export const LONG = ['ecmwf_ifs025', 'ecmwf_aifs025_single', 'gfs_global'];
// Models that cover only North America, so they are not asked for abroad.
export const NEAR = ['ncep_nbm_conus', 'gfs_hrrr'];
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
// Open-Meteo calls for one place, by the formula its X-RateLimit headers confirmed on 2026-12-27.
export const CALLS = abroad => { const n = MODELS.length - (abroad ? NEAR.length : 0) - LONG.length, vars = 4; return vars * LONG.length / 10 * 16 / 14 + vars * n / 10; };
