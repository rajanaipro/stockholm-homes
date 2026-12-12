import type { NeighborhoodExtra } from '../types';

export const NEIGHBORHOOD_EXTRAS: Record<string, NeighborhoodExtra> = {
  vasastan: {
    parksAndNature: ['Vasaparken (mini-golf, lawn & winter ice rink)', 'Observatorielunden hilltop park', 'Vanadislunden & Vanadisbadet'],
    annualEvents: ['Spring cherry blossoms & summer outdoor concerts in Vasaparken', 'Rörstrandsgatan summer pedestrian street (May–Sep)', 'Stockholm Literature & Library talks at Stadsbiblioteket'],
    localTips: ['Odenplan gives fast interchange between Green Line and Pendeltåg.', 'Rörstrandsgatan is lively in the evening, while Sibirien and Atlasområdet are quieter residential pockets.'],
  },
  kungsholmen: {
    parksAndNature: ['Rålambshovsparken (kayaking, beach & open lawn)', 'Norr Mälarstrand 4 km waterfront promenade', 'Kronobergsparken hilltop'],
    annualEvents: ['Stockholm Marathon finish-area atmosphere near City Hall', 'Open-air summer cinema nights in Rålambshovsparken', 'Nobel Week city-hall light installations (Dec)'],
    localTips: ['Flat bike paths circle the whole island (~10 km loop).', 'Västermalmsgallerian at Fridhemsplan lets you transfer and pick up groceries indoors in winter.'],
  },
  ostermalm: {
    parksAndNature: ['Humlegården (Royal Library park)', 'Djurgården bridges & trails just across Strandvägen', 'Karlaplan fountain plaza'],
    annualEvents: ['Seasonal harvest & Lucia markets at Östermalms Saluhall', 'Stockholm Pride & summer festivals nearby', 'Winter skating & lights around Nybroplan'],
    localTips: ['Karlaplan connects directly indoors to Fältöversten Mall.', 'Quiet inner courtyards around Valhallavägen sit steps from lively Stureplan.'],
  },
  sodermalm: {
    parksAndNature: ['Vita Bergen park & amphitheater', 'Monteliusvägen cliffside sunset path', 'Årstaviken waterfront jogging trail'],
    annualEvents: ['SoFo Night late-evening shopping & live music (monthly/seasonal)', 'Summer open-air theater in Vita Bergen', 'Stockholm Jazz & indie gigs around Slussen/Medborgarplatsen'],
    localTips: ['Medborgarplatsen and Skanstull give quick Green Line access; Mariatorget sits on the Red Line.', 'Many 1900–1930 apartments have tall windows and quiet courtyard blocks off Götgatan.'],
  },
  hornstull: {
    parksAndNature: ['Långholmen island beaches & forest loop', 'Tantolunden park, mini-golf & allotment gardens', 'Reimersholme waterside boardwalk'],
    annualEvents: ['Hornstulls Marknad weekend street market (Apr–Oct)', 'Bellman Day summer concerts on Långholmen', 'Midsummer celebrations in Tantolunden'],
    localTips: ['Hornstull station exits straight into Hornstull Galleria.', 'Buses 4, 54, 66, and 77 fan out across Södermalm, Kungsholmen, and Liljeholmen.'],
  },
  gardet: {
    parksAndNature: ['Gärdet open meadow & Royal National City Park', 'Kampementsbadet outdoor summer pool', 'Kaknästornet forest trails'],
    annualEvents: ['National Day celebrations on Gärdet meadow (6 June)', 'Cross-country ski tracks groomed on the meadow in snowy winters', 'Open-air summer kite & festival days'],
    localTips: ['Expect brisk wind across the open Gärdet fields in winter—living closer to Karlaplan/Tessinparken feels more sheltered.', 'Bus 1 runs frequently straight through Östermalm and City to Kungsholmen.'],
  },
  hjorthagen: {
    parksAndNature: ['Lill-Jansskogen forest trails', 'Stora Skuggan & Husarviken waterfront boardwalk', 'Norra Djurgårdsstaden ecological parks'],
    annualEvents: ['Djurgården autumn nature walks & winter birdwatching', 'Summer outdoor markets at Gasverket / Bobergstorget', 'Roslagsleden trailhead hikes'],
    localTips: ['Ropsten station links Red Line T13 with Lidingöbanan tram and SL Ferry 80 to Nybroplan.', 'Norra Djurgårdsstaden has modern eco-buildings with bike rooms and nearby supermarkets.'],
  },
  bergshamra: {
    parksAndNature: ['Brunnsviken lakefront & Ulriksdal Palace Park', 'Hagaparken across the water', 'Tivoli peninsula pine trails'],
    annualEvents: ['Ulriksdal Palace summer concerts & autumn harvest market', 'Winter ice skating on Brunnsviken (when frozen)', 'Stockholm University student events one stop south'],
    localTips: ['Uses Solna municipality services rather than Stockholms stad.', 'Great value for green space while staying 12 minutes from T-Centralen on T14.'],
  },
  danderyd: {
    parksAndNature: ['Rinkebyskogen nature reserve', 'Edsviken bay swimming piers', 'Djursholm coastal walking paths'],
    annualEvents: ['Mörby Centrum seasonal craft fairs', 'Summer regattas & bay swims along Edsviken', 'Local Midsummer gatherings at Danderydsgård'],
    localTips: ['Mörby Centrum T-bana entrance is right inside the mall for rain/snow-free commutes.', 'Roslagsbanan commuter rail also serves nearby Danderyd stations toward Stockholm Östra.'],
  },
  liljeholmen: {
    parksAndNature: ['Trekanten lake 2 km loop & swimming dock', 'Nybohovsberget hilltop views', 'Liljeholmskajen waterfront boardwalk'],
    annualEvents: ['Färgfabriken contemporary art exhibitions & design markets', 'Winter skating on Lake Trekanten (when plowed)', 'Summer lakeside food pop-ups along Kajen'],
    localTips: ['Liljeholmen is a major covered hub: Red Line T13/T14, Tvärbanan tram, and Arlanda Flygbussarna.', 'Take the Nybohov elevator up the cliff if visiting Nybohovsberget.'],
  },
  grondal: {
    parksAndNature: ['Gröndal waterfront piers & Mälaren bays', 'Trekanten lake (west shore)', 'Ekensberg rocky peninsula trails'],
    annualEvents: ['Midsummer & crayfish-season lakeside gatherings', 'Local archipelago boat stops nearby in summer', 'Autumn design & studio walks'],
    localTips: ['Tvärbanan tram reaches Liljeholmen in ~3 min or Alvik in ~9 min; you can also walk 10–12 min to Liljeholmen Red Line.', 'Waterfront paths get windy in winter—allow 2–3 extra minutes.'],
  },
  aspudden: {
    parksAndNature: ['Vinterviken bay, gardens & kayak club', 'Aspuddsparken petting zoo & playground', 'Trekanten south forest ridge'],
    annualEvents: ['Vinterviken Garden Cafe summer concerts & autumn markets', 'Aspuddsparken family weekend festivals', 'Outdoor cinema at Bio Aspen'],
    localTips: ['Underground Red Line T13 station keeps waits warm in winter.', 'Vinterviken is a 10-minute walk down through quiet residential streets.'],
  },
  midsommarkransen: {
    parksAndNature: ['Svandammsparken', 'Enbacken pine grove', 'Midsommarparken'],
    annualEvents: ['Kransen Loppis neighborhood flea markets (spring/autumn)', 'Indie film nights at Tellus Bio', 'Annual Midsummer gathering at Svandammsparken'],
    localTips: ['Known for classic 1910s–1940s brick apartments, specialty coffee shops, and sourdough bakeries.', 'Walkable to both Midsommarkransen and Telefonplan T-bana stops.'],
  },
  telefonplan: {
    parksAndNature: ['Svandammen & Telefonplan plaza', 'Västberga forest pocket', 'Midsommarparken nearby'],
    annualEvents: ['Konstfack Spring Exhibition (May, free public showcase)', 'Konstfack Christmas Craft Market (late Nov/Dec)', 'Klättercentret indoor bouldering competitions'],
    localTips: ['Note that Telefonplan platform is open-air, so bring a warm coat in winter.', 'Super convenient for Konstfack, SATS, and LM Ericsson-era loft apartments.'],
  },
  hagerstensasen: {
    parksAndNature: ['Hägerstensåsens Medborgarhus green hill', 'Personnebadet outdoor summer pool', 'Sparbanksparken'],
    annualEvents: ['Hägerstensåsens Medborgarhus community talks & concerts', 'Summer outdoor swimming season at Personnebadet', 'Neighborhood flea markets along Sparbanksvägen'],
    localTips: ['Elevated ridge gives great light and views, with steep walks up to the open-air station.', 'Short walk down to Telefonplan or Västertorp as well.'],
  },
  vastertorp: {
    parksAndNature: ['Västertorps Skulpturpark (20+ public sculptures)', 'Västertorpsbadet indoor pool & gym', 'Personnevägen greenbelt'],
    annualEvents: ['Guided sculpture walks through Västertorp', 'Indoor swimming & community sports events year-round', 'Seasonal market stalls on Västertorpsplan'],
    localTips: ['Very family-friendly 1950s architecture with wide sidewalks and calm courtyards.', 'Station is open-air, just 17 minutes on T14 to T-Centralen.'],
  },
  fruangen: {
    parksAndNature: ['Långbroparken Manor park & ponds', 'Västertorp green corridor', 'Älvsjöskogen nature reserve (nearby)'],
    annualEvents: ['Långbro Värdshus summer garden dining & Christmas julbord', 'Fruängstorget seasonal markets', 'Winter cross-country skiing in Älvsjöskogen'],
    localTips: ['End of Red Line T14—you almost always get a seat on morning trains to T-Centralen.', 'Fruängstorget has Hemköp, Coop, Systembolaget, and frequent buses in one spot.'],
  },
  ornsberg: {
    parksAndNature: ['Vinterviken waterfront & cliffside trails', 'Örnsbergs klippbad swimming rocks', 'Örnsbergs IP'],
    annualEvents: ['Summer cliff swimming & sunset picnics at Örnsbergs klippbad', 'Vinterviken sculpture & garden events', 'Local kayak & SUP meetups'],
    localTips: ['Open-air T13 station sits right next to Mälaren shoreline paths.', 'Quiet residential feel while staying 14 min on the train from Centralen.'],
  },
  malarhojden: {
    parksAndNature: ['Mälarhöjdsbadet sandy beach', 'Mälarhöjdens promenad waterfront trail', 'Sätraskogen nature reserve'],
    annualEvents: ['Summer beach days at Mälarhöjdsbadet', 'Mälarhöjdens Musikdagar & church concerts', 'Winter walks along frozen Mälaren coves'],
    localTips: ['Underground station makes winter platform waits comfortable, though hillside streets can be icy.', 'Mostly villas, townhouses, and small low-rise apartment buildings.'],
  },
  kristineberg: {
    parksAndNature: ['Kristinebergs Strandpark & waterfront piers', 'Hornsbergs Strand promenade', 'Kristinebergs Slottspark'],
    annualEvents: ['Summer waterfront dining & swimming along Hornsbergs Strand', 'Outdoor fitness & running clubs along Mälaren', 'Kungsholmen district local fairs'],
    localTips: ['Open-air Green Line station; inner blocks toward Lindhagen are more sheltered from waterfront wind.', 'ICA Maxi Lindhagen is a huge full-service supermarket a short walk away.'],
  },
  fredhall: {
    parksAndNature: ['Fredhällsklipporna (famous sunset swimming cliffs)', 'Rålambshovsparken (east)', 'Fredhällsparken'],
    annualEvents: ['Summer cliff-swimming & sunset picnics at Fredhällsklipporna', 'Open-air neighborhood gatherings in Fredhällsparken', 'Midsummer by the water'],
    localTips: ['Served by both Kristineberg and Thorildsplan open-air Green Line stops (5–8 min walk).', '1930s functionalist apartments often include balconies overlooking greenery or water.'],
  },
  alvik: {
    parksAndNature: ['Alviks strand waterfront boardwalk', 'Minneberg cove & Tranebergsparken', 'Äppelviken garden paths'],
    annualEvents: ['SALK Open international junior tennis events', 'Summer waterfront events at Alviks Strand', 'Bromma seasonal square markets'],
    localTips: ['Sheltered Alvik hub connects Green Line, Tvärbanan tram, and Nockebybanan tram.', '13 min on the Green Line to T-Centralen with ICA, SATS, and cafes right on the square.'],
  },
  abrahamsberg: {
    parksAndNature: ['Olovslundsparken & wading pool', 'Ålstensskogen forest trails', 'Lillsjön lake loop (nearby)'],
    annualEvents: ['Olovslundsparken summer family days', 'Nockeby & Ålsten local craft markets', 'Autumn forest walks in Ålstensskogen'],
    localTips: ['Classic 1940s yellow-brick apartments with short walks to the open-air T17/T19 station.', '16 min on the Green Line to T-Centralen.'],
  },
  brommaplan: {
    parksAndNature: ['Lillsjön lake & nature trail', 'Judarskogen nature reserve (west)', 'Kyrksjölöten reserve'],
    annualEvents: ['Drottningholm Palace Theatre summer opera season (short bus ride)', 'Bromma local sports & library programs', 'Winter ice-skating on Lillsjön'],
    localTips: ['Major bus hub for Ekerö and Drottningholm Palace.', 'Everything needed daily—ICA, Coop, Systembolaget, gyms, pharmacy—sits around the roundabout.'],
  },
  blackeberg: {
    parksAndNature: ['Grimsta nature reserve forest', 'Kanaanbadet sandy beach on Lake Mälaren', 'Blackebergsbacken'],
    annualEvents: ['Kanaanbadet summer swimming & cafe season', 'Grimsta trail runs & orienteering events', 'Blackebergsplan seasonal community markets'],
    localTips: ['Mixed/sheltered 1952 station right inside pedestrian Blackebergsplan.', 'Direct trail access to Mälaren beaches and forest while staying ~23 min from T-Centralen.'],
  },
  'hammarby-sjostad': {
    parksAndNature: ['Sickla Kanal boardwalks', 'Hammarbybacken ski hill & viewpoint', 'Nackareservatet forest trails (south)'],
    annualEvents: ['Hammarbybacken winter skiing & summer mountain-coaster/climbing', 'Summer canal ferry rides (M/S Emelie & Lotten)', 'Sjöstadsdagen local festival'],
    localTips: ['Crosses over via Tvärbanan tram to Gullmarsplan/Sickla or free SL Ferry 82 to Södermalm.', 'Modern apartments with wide elevators, bike storage, and waterside gyms.'],
  },
  enskede: {
    parksAndNature: ['Margaretaparken', 'Skogskyrkogården UNESCO woodland (nearby)', 'Enskede IP & riding club'],
    annualEvents: ['Enskede Christmas market & summer garden-town open days', 'Skogskyrkogården All Saints’ Eve candlelit evening (Nov)', 'Local jazz & theater at Enskedeparkens Bageri'],
    localTips: ['Served by Sandsborg, Skogskyrkogården, Sockenplan, and Enskede gård on Green Line T18/T19.', 'Beloved for 1910s–1920s cottages, bakeries, and quiet garden streets.'],
  },
  hammarbyhojden: {
    parksAndNature: ['Nackareservatet nature reserve (right on the doorstep)', 'Hammarbybacken hill', 'Sicklasjön lake'],
    annualEvents: ['Skiing & summer outdoor fitness at Hammarbybacken', 'Nackareservatet guided mushroom & winter ski outings', 'Finn Malmgrens plan neighborhood days'],
    localTips: ['Open-air T17 station sits 10 min from T-Centralen and steps from forest trails.', '1930s–1940s “house-in-park” brick apartments give lots of daylight and views.'],
  },
  bjorkhagen: {
    parksAndNature: ['Nackareservatet & Söderbysjön swimming lake', 'Dammtorpssjön forest trails', 'Björkhagens Golfklubb'],
    annualEvents: ['Markuskyrkan concerts & cultural talks', 'Summer lakeside swims at Söderbysjön', 'Winter cross-country skiing in Nackareservatet'],
    localTips: ['Open-air T17 station (~13 min to T-Centralen).', 'Direct forest trail access without needing a car.'],
  },
  karrtorp: {
    parksAndNature: ['Nackareservatet', 'Kärrtorps IP', 'Bagarmossenskogen trails'],
    annualEvents: ['Indie screenings & festivals at Bio Reflexen cinema', 'Kärrtorpsplan summer market & flea markets', 'Nackareservatet autumn trail runs'],
    localTips: ['Lively pedestrian square with ICA, Coop, cinema, and local cafes right beside the open-air station.', '15 min on Green Line T17 to T-Centralen.'],
  },
  hokarangen: {
    parksAndNature: ['Skönstaholm green parkways', 'Fagersjöskogen nature trails', 'Drevviken lake (nearby)'],
    annualEvents: ['Pepparvägen vintage & design street fairs', 'Hökarängens Dag neighborhood festival', 'Kulturhuset i Hökarängen exhibitions'],
    localTips: ['Famous for Sweden’s first pedestrian shopping street (Pepparvägen) with retro 1950s shop signs.', '20 min on Green Line T18 to T-Centralen.'],
  },
  farsta: {
    parksAndNature: ['Lake Magelungen beaches & Farsta strandbad', 'Farsta gård historic park', 'Ågesta outdoor recreation & ski tracks'],
    annualEvents: ['Farsta Centrum seasonal markets & winter lights', 'Summer beach & paddleboard season on Lake Magelungen', 'Ågesta winter cross-country ski events'],
    localTips: ['Farsta Centrum is one of southern Stockholm’s largest shopping centers (150+ stores).', 'Farsta strand (one stop south) connects Green Line T18 with Pendeltåg commuter rail.'],
  },
  stadshagen: {
    parksAndNature: ['Hornsbergs Strand waterfront park', 'Stadshagens IP', 'Karlbergskanalen walking path'],
    annualEvents: ['Summer outdoor workouts along Hornsbergs Strand', 'Kungsholmen waterfront food & craft weekends', 'Stockholm Marathon nearby route'],
    localTips: ['6 minutes on the Blue Line to T-Centralen, plus Bus 4 along Sankt Göransgatan.', 'ICA Maxi Lindhagen is one of the largest supermarkets in central Stockholm.'],
  },
  'vastra-skogen': {
    parksAndNature: ['Pampas Marina boardwalk', 'Karlberg Palace parklands', 'Huvudstastrand trail'],
    annualEvents: ['Summer boat & kayak days at Pampas Marina', 'Karlberg park summer runs', 'Solna waterfront autumn walks'],
    localTips: ['Both Blue Line branches (T10 & T11) stop here—trains run every 3–5 minutes at peak.', 'Uses Solna municipality services.'],
  },
  huvudsta: {
    parksAndNature: ['Huvudstastrand & Ulvsundasjön promenade', 'Huvudstabadet outdoor pool', 'Huvudsta Gård park'],
    annualEvents: ['Augustendal 4H farm family days', 'Summer swimming at Huvudstabadet', 'Midsummer celebrations at Huvudsta Gård'],
    localTips: ['Station opens directly inside Huvudsta Centrum for dry winter errands.', 'Scenic 25-min lakeside bike ride into Kungsholmen.'],
  },
  'solna-centrum': {
    parksAndNature: ['Skytteholmsparken', 'Hagaparken (east side of Solna)', 'Råstasjön bird lake'],
    annualEvents: ['Concerts & football matches at nearby Strawberry Arena', 'Solna Centrum seasonal craft markets', 'Spring cherry blossoms in Skytteholmsparken'],
    localTips: ['Combines Blue Line T11, Tvärbanan tram, and major Solna bus routes.', 'Direct indoor entry to Solna Centrum Mall.'],
  },
  rasunda: {
    parksAndNature: ['Råstasjön nature trail', 'Skytteholmsparken', 'Råsunda tree-lined boulevards'],
    annualEvents: ['Filmstaden Råsunda classic cinema screenings & heritage tours', 'Råsundavägen autumn street market', 'Winter birdwatching around Råstasjön'],
    localTips: ['Näckrosen T11 station has exits at both Råsundavägen and Storgatan.', 'Very popular for pre-war brick apartments and indie cafes.'],
  },
  sundbyberg: {
    parksAndNature: ['Marabouparken sculpture garden', 'Lötsjön & Golfängarna parks', 'Bällstaån river walk'],
    annualEvents: ['Marabouparken summer outdoor exhibitions & family workshops', 'Sundbyberg Spring & Christmas street markets', 'National Day celebrations at Golfängarna'],
    localTips: ['Triple rail interchange: Blue Line T10, Pendeltåg (8 min to Odenplan/Centralen), and Tvärbanan tram.', 'Very compact, walkable town center with many restaurants.'],
  },
  duvbo: {
    parksAndNature: ['Lötsjön lake trail', 'Tornparken hilltop viewpoint', 'Duvbo villa gardens'],
    annualEvents: ['Duvbo Heritage Day open gardens', 'Winter ice-skating & bird feeding by Lötsjön', 'Sundbyberg outdoor summer concerts nearby'],
    localTips: ['Quiet, leafy villa pocket just one stop from Sundbybergs centrum.', '15 min on Blue T10 to T-Centralen.'],
  },
  hallonbergen: {
    parksAndNature: ['Lötsjön & Golfängarna', 'Ursvik outdoor sports & ski trails', 'Råstasjön'],
    annualEvents: ['Ursvik winter cross-country ski races & autumn trail runs', 'Hallonbergen community art & cultural days', 'Summer lakeside picnics at Golfängarna'],
    localTips: ['New Umami Park area adds modern cafes and restaurants right by the older 1970s blocks.', '13 min on Blue T11 to T-Centralen.'],
  },
  rissne: {
    parksAndNature: ['Rissne meadow & walking paths', 'Ursvik forest trails', 'Rissne IP'],
    annualEvents: ['Rissne Gård seasonal gatherings', 'Local youth & sports tournaments at Rissne IP', 'Ursvik forest trail days'],
    localTips: ['Served by both Blue Line T10 and the Tvärbanan Kista tram branch.', 'Easy bus links to Bromma Blocks and Kista.'],
  },
  kista: {
    parksAndNature: ['Järvafältet nature reserve (west)', 'Grönlandsparken', 'Igelbäcken stream'],
    annualEvents: ['Kista Världsmusikfestival & cultural nights', 'Kista Science City tech & student hackathons', 'Summer outdoor runs on Järvafältet'],
    localTips: ['17 min on Blue T11 to T-Centralen; also connected by Pendeltåg nearby at Helenelund.', 'Kista Galleria stays open late daily including supermarkets and food court.'],
  },
  rinkeby: {
    parksAndNature: ['Järvafältet meadows & bike paths', 'Rinkeby Allé', 'Spånga IP nearby'],
    annualEvents: ['Nobel-in-Rinkeby annual youth literature ceremony', 'Rinkebystråket summer street markets', 'Järva cultural & sports week'],
    localTips: ['Direct 20-min Blue T10 ride to T-Centralen.', 'Check specific street surroundings when comparing rentals.'],
  },
  tensta: {
    parksAndNature: ['Järvafältet nature reserve (direct access)', 'Spånga By & meadows', 'Tensta greenbelt'],
    annualEvents: ['Tensta Konsthall contemporary art openings & talks', 'Tensta Market summer street days', 'Järvaveckan political & community festival (nearby)'],
    localTips: ['Underground Blue T10 station opens straight into Tensta Centrum.', 'Tensta Konsthall is a renowned free cultural venue right on the square.'],
  },
  husby: {
    parksAndNature: ['Järvafältet rune-stone trails', 'Husby Gård park', 'Igelbäcken reserve'],
    annualEvents: ['Husby Gård summer art exhibitions & crafts', 'Järvafältet outdoor family days', 'Winter skating at Husby Ishall'],
    localTips: ['Traffic-separated pedestrian bridges keep residential courtyards quiet.', '19 min on Blue T11 to T-Centralen; Kista Galleria is 1 stop away.'],
  },
  akalla: {
    parksAndNature: ['Akalla By open-air farm & meadows', 'Järvafältet nature reserve', 'Hansta nature reserve'],
    annualEvents: ['Akalla By Midsummer & harvest farm days', 'Christmas craft market at Akalla By', 'Spring & autumn trail runs across Järvafältet'],
    localTips: ['Terminus of Blue Line T11—always easy to get a seat in the morning.', 'Great access to nature and farm animals right next to the city.'],
  },
};
