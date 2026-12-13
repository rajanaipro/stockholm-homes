import type { NeighborhoodExtra } from '../types';

export const NEIGHBORHOOD_EXTRAS: Record<string, NeighborhoodExtra> = {
  vasastan: {
    parksAndNature: ['Vasaparken (mini-golf, lawn & winter ice rink)', 'Observatorielunden hilltop park', 'Vanadislunden & Vanadisbadet'],
    annualEvents: ['Spring cherry blossoms & summer outdoor concerts in Vasaparken', 'Rörstrandsgatan summer pedestrian street (May–Sep)', 'Stockholm Literature & Library talks at Stadsbiblioteket'],
    localTips: ['Odenplan gives fast interchange between Green Line and Pendeltåg.', 'Rörstrandsgatan is lively in the evening, while Sibirien and Atlasområdet are quieter residential pockets.'],
  },
  norrmalm: {
    parksAndNature: ['Kungsträdgården cherry blossom avenue & winter ice rink', 'Strömkajen & Nybroviken waterfront walks', 'Berzelii Park'],
    annualEvents: ['Kungsträdgården cherry blossom festival (Apr)', 'Stockholm Culture Festival & Taste of Stockholm (summer)', 'Nobel Week concerts at Konserthuset (Dec)'],
    localTips: ['Walk underground between T-Centralen, Sergels Torg, and Gallerian to stay warm in winter.', 'Klara and Blasieholmen offer quieter residential corners right beside the city core.'],
  },
  'gamla-stan': {
    parksAndNature: ['Evert Taubes Terrass waterfront sunset deck on Riddarholmen', 'Skeppsbron harbour promenade', 'Brända Tomten & Köpmantorget pocket squares'],
    annualEvents: ['Stortorgets Julmarknad traditional Christmas market (Nov–Dec)', 'Stockholm Early Music Festival at Storkyrkan', 'Changing of the Guard at the Royal Palace'],
    localTips: ['Side alleys like Prästgatan and Kindstugatan are peaceful even during peak tourist hours.', 'Gamla stan station connects directly to both Red and Green metro lines in one stop to T-Centralen.'],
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
  bredang: {
    parksAndNature: ['Sätraskogens nature reserve', 'Mälarhöjdsbadet beach & cliffs', 'Bredängsparken'],
    annualEvents: ['Midsummer & summer concerts at Jakobsbergs Gård', 'Mälaren summer swimming days', 'Bredäng Centrum seasonal markets'],
    localTips: ['Red T13 reaches T-Centralen in 18 min.', 'Short walk down to Lake Mälaren trails and beaches.'],
  },
  satra: {
    parksAndNature: ['Sätraskogens Naturreservat', 'Sätra waterfront & marina', 'Sätra IP'],
    annualEvents: ['Indoor athletics meets at Sätra Idrottshall', 'Spring wildflower walks in Sätraskogen', 'Local flea markets at Sätra Centrum'],
    localTips: ['Quiet forest-edge blocks 20 min from T-Centralen on Red T13.', 'Kungens Kurva retail is just a short bus ride away.'],
  },
  skarholmen: {
    parksAndNature: ['Sätraskogens nature reserve', 'Skärholmens Gård park', 'Vårbergstoppen (nearby)'],
    annualEvents: ['Stadsteatern Skärholmen youth premieres', 'SKHLM weekend family events', 'Summer outdoor cinema at Heron City'],
    localTips: ['Metro opens straight into SKHLM mall—very handy in winter.', '22 min direct on Red T13 to T-Centralen.'],
  },
  varberg: {
    parksAndNature: ['Vårbergstoppen landscape park', 'Johannesdalsbadet waterfront', 'Mälaren shoreline trail'],
    annualEvents: ['Vårbergstoppen summer amphitheatre events', 'Botkyrka/Skärholmen spring clean-up days', 'Local square markets'],
    localTips: ['Underground Red T13 station stays warm in winter.', 'Panoramic sunset views over Mälaren from Vårbergstoppen.'],
  },
  alby: {
    parksAndNature: ['Albysjön lakeside trail', 'Hågelbyparken (nearby)', 'Flottsbro ski & bike hill'],
    annualEvents: ['Subtopia circus & street art festivals', 'Flottsbro summer MTB & winter ski days', 'Alby Gård cultural gatherings'],
    localTips: ['Deep underground Red T13 station keeps winter commutes dry.', 'Subtopia creative campus hosts year-round performances.'],
  },
  norsborg: {
    parksAndNature: ['Bornsjön nature reserve', 'Slagsta shoreline', 'Botkyrka Golfklubb greens'],
    annualEvents: ['Slagsta Marina summer boat days', 'Botkyrka harvest & manor events', 'Hågelbyparken family festivals'],
    localTips: ['Red T13 southern terminus guarantees a seat into central Stockholm.', 'Slagsta ferry connects cars and bikes to Ekerö.'],
  },
  vallingby: {
    parksAndNature: ['Grimsta nature reserve', 'Kanaanbadet Mälaren beach', 'Johannelundstoppen'],
    annualEvents: ['Fontänen classic cinema retrospectives', 'Vällingby City summer street festivals', 'Grimsta autumn trail runs'],
    localTips: ['27 min on Green Line directly into T-Centralen.', '1950s Vällingby City has 100+ shops right above the metro.'],
  },
  hasselby: {
    parksAndNature: ['Maltesholmsbadet & Lövsta beach', 'Riddersvik waterfront park', 'Grimsta forest trails'],
    annualEvents: ['Hässelby Slott garden concerts', 'Mälaren summer swimming & kayaking', 'Hässelby Christmas markets'],
    localTips: ['Green T19 terminus at Hässelby Strand guarantees morning seats.', 'Quiet villa and lakeside walks minutes from the station.'],
  },
  bagarmossen: {
    parksAndNature: ['Nackareservatet forest & lakes', 'Söderbysjön swimming & skating', 'Lill-Bagis greenbelt'],
    annualEvents: ['Bagarmossens Folkets Hus film & music nights', 'Bagis street flea markets', 'Nackareservatet winter ski days'],
    localTips: ['Underground Green T17 reaches T-Centralen in 17 min.', 'Loved for independent bakeries and immediate forest access.'],
  },
  skarpnack: {
    parksAndNature: ['Flatens Naturreservat', 'Flatenbadet beach & cliffs', 'Nackareservatet south'],
    annualEvents: ['Skarpnäcks Kulturhus theatre & craft fairs', 'Summer lake days at Flatenbadet', 'Autumn mushroom & forest walks'],
    localTips: ['Green T17 terminus gives a warm underground wait and guaranteed seat.', 'Distinctive red-brick car-free courtyards.'],
  },
  hogdalen: {
    parksAndNature: ['Högdalstoppen view hill', 'Bandängen park farm', 'Rågsveds nature reserve'],
    annualEvents: ['Highvalley Skateworld competitions', 'Bandängen animal & family days', 'Högdalen Centrum seasonal markets'],
    localTips: ['18 min on Green T19 to T-Centralen.', 'Strong everyday grocery choice with ICA, Coop, and Lidl on the square.'],
  },
  hagsatra: {
    parksAndNature: ['Älvsjöskogen nature reserve', 'Ormkärr woods', 'Hagsätraskogen'],
    annualEvents: ['Hagsätra IP youth sports tournaments', 'Älvsjöskogen orienteering days', 'Local square summer markets'],
    localTips: ['Green T19 terminus guarantees a seat into the city (22 min).', 'Quick bus links to Älvsjö Pendeltåg station.'],
  },
  hjulsta: {
    parksAndNature: ['Spångaån wetlands', 'Järvafältet nature reserve', 'Hjulsta koloniområde gardens'],
    annualEvents: ['Järvafältet spring nature walks', 'Barkarby seasonal outlet events', 'Spånga cultural days'],
    localTips: ['Blue T10 terminus guarantees a warm underground wait and seat.', 'Minutes from Barkarby Outlet and IKEA.'],
  },
  nacka: {
    parksAndNature: ['Nackareservatet', 'Nyckelviken nature reserve', 'Sicklasjön & Järlasjön'],
    annualEvents: ['Dieselverkstaden concerts & exhibitions', 'Hammarbybacken ski & summer events', 'Nyckelviken heritage farm days'],
    localTips: ['Motorway buses reach Slussen in ~12 min; SL 80 ferry serves Nacka Strand.', 'Major retail at Nacka Forum and Sickla Köpkvarter.'],
  },
  lidingo: {
    parksAndNature: ['Lidingöloppet forest tracks', 'Sticklinge & Elfvik trails', 'Kottlasjön lake'],
    annualEvents: ['Lidingöloppet world’s largest cross-country race', 'Millesgården seasonal exhibitions', 'Lidingö Runt sailing regatta'],
    localTips: ['Lidingöbanan + Red T13 at Ropsten takes ~22 min to T-Centralen.', 'Island living with quick access to Östermalm.'],
  },
  taby: {
    parksAndNature: ['Rönningesjön & Skavlöten reserve', 'Vallentunasjön trails', 'Ensta Krog forest'],
    annualEvents: ['Täby Centrum fashion & food festivals', 'Rönninge By Midsummer & harvest days', 'Täby Galopp / urban park events'],
    localTips: ['Roslagsbanan reaches Stockholm Östra in ~15–20 min.', 'Täby Centrum is one of Sweden’s largest indoor malls.'],
  },
  sollentuna: {
    parksAndNature: ['Edsviken bay promenade', 'Järvafältet & Bögs Gård', 'Rösjön reserve'],
    annualEvents: ['Edsbergs Slott summer chamber concerts', 'Bögs Gård open farm weekends', 'Edsviken winter ice skating'],
    localTips: ['Pendeltåg reaches Stockholm City (T-Centralen) in 16 min.', 'Ideal mix of fast rail and waterfront/farm trails.'],
  },
  huddinge: {
    parksAndNature: ['Paradiset nature reserve', 'Gömmaren lake reserve', 'Sjödalsparken'],
    annualEvents: ['Huddinge Jazz & Blues festival', 'Fullersta Gård art openings', 'Summer lakeside events at Gömmaren'],
    localTips: ['Pendeltåg from Huddinge station reaches Stockholm City in 15 min.', 'Close to Karolinska University Hospital Huddinge & Södertörn University.'],
  },
  jarfalla: {
    parksAndNature: ['Görvälns nature reserve', 'Mälaren waterfront & Bruket', 'Järvafältet west'],
    annualEvents: ['Görvälns Slott garden & food events', 'Barkarby Outlet seasonal sales', 'Järfälla cultural week'],
    localTips: ['Pendeltåg from Jakobsberg/Barkarby reaches Stockholm City in 18 min.', 'Blue Line extension to Barkarby is under construction.'],
  },
  tyreso: {
    parksAndNature: ['Tyresta National Park', 'Alby Friluftsgård & Albysjön', 'Tyresö Slott parklands'],
    annualEvents: ['Tyresö Festival at Stadsparken', 'Tyresta National Park guided hikes', 'Christmas market at Tyresö Slott'],
    localTips: ['Express buses 873/875 connect Tyresö Centrum to Gullmarsplan & Cityterminalen.', 'Unmatched access to old-growth forest in Tyresta.'],
  },
  haninge: {
    parksAndNature: ['Rudan Friluftsområde', 'Tyresta National Park (south)', 'Dalarö & Årsta Havsbad coast'],
    annualEvents: ['Haningedagen community festival', 'Rudan winter cross-country skiing', 'Archipelago summer boat days'],
    localTips: ['Pendeltåg from Handen reaches Stockholm City in ~24 min.', 'Large shopping hubs at Haninge Centrum and Port 73.'],
  },
  'upplands-vasby': {
    parksAndNature: ['Runby forest trails', 'Mälaren & Kairobadet beach', 'Fysingen bird lake'],
    annualEvents: ['Gunnes Gård Viking market', 'Väsby Melodifestival & summer concerts', 'Runriket heritage walks'],
    localTips: ['Pendeltåg reaches Stockholm City in 28 min and Arlanda Airport in ~10 min.', 'Great base for frequent flyers.'],
  },
  tumba: {
    parksAndNature: ['Hågelbyparken', 'Tumba forest trails', 'Uttran lake'],
    annualEvents: ['Hågelbyparken summer concerts & Midsummer', 'Tumba Bruksmuseum heritage days', 'Botkyrka autumn markets'],
    localTips: ['Pendeltåg connects Tumba to Stockholm City in 26 min.', 'Quiet small-town feel with historic paper-mill heritage.'],
  },
  sodertalje: {
    parksAndNature: ['Torekällberget open-air hill', 'Södertälje Canal & Mälaren', 'Eklundsnäs beach'],
    annualEvents: ['Tom Tits science weeks', 'Södertälje Canal boat festival', 'Torekällberget traditional Christmas market'],
    localTips: ['SJ/Mälartåg regional trains reach Stockholm Central in ~20 min; Pendeltåg ~43 min.', 'Major life-science & engineering employers nearby.'],
  },
  arstaberg: {
    parksAndNature: ['Årstaskogen forest trails', 'Årstafältet parklands', 'Årstaviken water paths'],
    annualEvents: ['Årstafältet summer festivals', 'Liljeholmen waterfront markets'],
    localTips: ['6-minute Pendeltåg to Stockholm City plus direct Tvärbanan tram to Liljeholmen and Sickla.', 'Quiet modern blocks tucked just above Årstaskogen.'],
  },
  alvsjo: {
    parksAndNature: ['Älvsjöskogen nature reserve', 'Långbro Park', 'Älvsjöbadet outdoor pool'],
    annualEvents: ['Stockholmsmässan fairs (Nordic Gardens, Furniture Fair, Comic Con)', 'Långbro Park summer concerts'],
    localTips: ['9 minutes on Pendeltåg to Stockholm City with both Södertälje and Nynäshamn trains stopping.', 'Långbro Värdshus is a top neighborhood dining spot.'],
  },
  stuvsta: {
    parksAndNature: ['Kräppladalen trails', 'Rågsveds friområde', 'Gömmaren reserve nearby'],
    annualEvents: ['Huddinge summer park days', 'Stuvsta local spring market'],
    localTips: ['12-minute Pendeltåg hop to Stockholm City from a calm garden-villa station.', 'Great middle ground between Stockholm city and Huddinge.'],
  },
  flemingsberg: {
    parksAndNature: ['Flemingsbergsskogen nature reserve', 'Flottsbro ski hill & lake beach', 'Orlången trails'],
    annualEvents: ['Södertörn University academic & cultural weeks', 'Flottsbro winter ski season'],
    localTips: ['18 minutes to Stockholm City by Pendeltåg and 12 min by SJ/Mälartåg regional train.', 'Major hub for Karolinska Hospital and Södertörn University.'],
  },
  tullinge: {
    parksAndNature: ['Lida Friluftsgård & Lake Getaren', 'Tullingesjön shoreline', 'Pålamalm forest reserve'],
    annualEvents: ['Lida summer trail runs & MTB races', 'Tullinge local harvest market'],
    localTips: ['22 minutes by Pendeltåg to Stockholm City with forested trails starting right behind the villas.', 'Lida outdoor center offers skating, skiing, and lakeside saunas.'],
  },
  ronninge: {
    parksAndNature: ['Lake Uttran & Lake Flaten', 'Garnuddens badplats', 'Sörmlandsleden trails'],
    annualEvents: ['Rönninge summer lakeside concerts', 'Salem cultural week'],
    localTips: ['30 minutes by Pendeltåg to Stockholm City from a picturesque wooden-villa village.', 'Lake Uttran is popular for summer swims and winter ice skating.'],
  },
  trangsund: {
    parksAndNature: ['Lake Drevviken shorelines', 'Nytorps Mosse', 'Skogås-Trångsund paths'],
    annualEvents: ['Drevviken winter skating weekend', 'Trångsund summer waterfront days'],
    localTips: ['18 minutes on Pendeltåg 42X/43 directly to Stockholm City.', 'Quiet residential pockets right along Lake Drevviken.'],
  },
  skogas: {
    parksAndNature: ['Drevviken Lyckebybadsplatsen', 'Länna nature trails', 'Skogås pine hills'],
    annualEvents: ['Skogås Centrum seasonal markets', 'Drevviken midsummer'],
    localTips: ['20 minutes to Stockholm City by Pendeltåg; Länna retail park is a quick bus ride south.', 'Indoor shopping right beside the covered station bridge.'],
  },
  vega: {
    parksAndNature: ['Rudan nature reserve', 'Drevviken northern trails', 'Vega pocket parks'],
    annualEvents: ['Vega Vardagstorget neighborhood festivals', 'Rudan outdoor runs'],
    localTips: ['22 minutes by Pendeltåg from a modern 2019 station with heated bridge.', 'One of southern Stockholm’s newest urban districts with new apartments and cafes.'],
  },
  jordbro: {
    parksAndNature: ['Gullringskärret nature reserve', 'Jordbromalm pine forest', 'Rudan trails nearby'],
    annualEvents: ['Jordbro Kulturhus community festivals', 'Haninge sports weekends'],
    localTips: ['27 minutes by Pendeltåg to Stockholm City.', 'Very accessible rents close to large Haninge forest reserves.'],
  },
  vasterhaninge: {
    parksAndNature: ['Årsta havsbad beaches', 'Haninge golf & forest trails', 'Southern archipelago ferries'],
    annualEvents: ['Årsta havsbad summer market', 'Västerhaninge autumn fair'],
    localTips: ['31 minutes by Pendeltåg to Stockholm City; Bus 846 links to Utö archipelago ferries.', 'Quiet small-town feel with fast direct rail.'],
  },
  nynashamn: {
    parksAndNature: ['Strandvägen sea cliffs (Ringvägen)', 'Nickstabadet beach', 'Landsort & Nåttarö islands'],
    annualEvents: ['Nynäshamn Harbor Festival', 'Baltic Sea sailing regattas'],
    localTips: ['59 minutes direct on Pendeltåg 43 to Stockholm City with a guaranteed seat.', 'Ideal if you want coastal archipelago living with single-seat rail access.'],
  },
  helenelund: {
    parksAndNature: ['Edsviken waterfront', 'Tegelhagen nature reserve', 'Silverdal parks'],
    annualEvents: ['Edsvik summer art exhibitions', 'Sollentuna winter skating on Edsviken'],
    localTips: ['13 minutes to Stockholm City by Pendeltåg and a short walk across the bridge to Kista.', 'Popular quiet villa pocket for tech and city commuters alike.'],
  },
  rotebro: {
    parksAndNature: ['Lake Rösjön & Törnskogen', 'Järvafältet northern trails', 'Norrviken northern shore'],
    annualEvents: ['Rösjön summer swimming & paddling', 'Sollentuna outdoor orienteering'],
    localTips: ['23 minutes by Pendeltåg to Stockholm City.', 'Easy access to both Willys/Coop retail and Törnskogen forests.'],
  },
  marsta: {
    parksAndNature: ['Steninge Slott park', 'Lake Mälaren Sigtuna shore', 'Märsta forest trails'],
    annualEvents: ['Steninge Christmas & summer markets', 'Sigtuna medieval festival nearby'],
    localTips: ['38 minutes by Pendeltåg to Stockholm City and 15 min by Bus 583 to Arlanda Airport.', 'Convenient base for frequent flyers and airport staff.'],
  },
  spanga: {
    parksAndNature: ['Järvafältet meadows', 'Solhem villa gardens', 'Spånga IP parklands'],
    annualEvents: ['Spånga Torg Christmas market', 'Bromsten & Solhem local fairs'],
    localTips: ['12 minutes by Pendeltåg straight to Stockholm City via Sundbyberg.', 'Spånga Konditori on the square is famous across Stockholm for pastries.'],
  },
  barkarby: {
    parksAndNature: ['Järvafältet nature reserve', 'Barkarby nature trails', 'Säbysjön lake'],
    annualEvents: ['Barkarbystaden street food & markets', 'Järfälla cycling days'],
    localTips: ['15 minutes by Pendeltåg to Stockholm City; Blue Line metro extension arriving soon.', 'Walkable modern blocks right beside IKEA and Stockholm Quality Outlet.'],
  },
  kungsangen: {
    parksAndNature: ['Lake Mälaren bays & beaches', 'Lillsjön nature reserve', 'Almare-Stäket trails'],
    annualEvents: ['Kungsängen summer harbor day', 'Upplands-Bro cultural week'],
    localTips: ['29 minutes by Pendeltåg 43 directly to Stockholm City.', 'Scenic Mälaren views and family-friendly rents.'],
  },
  bro: {
    parksAndNature: ['Lejondalssjön lake & forest', 'Assursjön nature reserve', 'Bro Hof coastal paths'],
    annualEvents: ['Bro Hof golf tournaments', 'Upplands-Bro autumn harvest fair'],
    localTips: ['35 minutes by Pendeltåg 43 directly to Stockholm City.', 'Spacious countryside feel with direct single-train access to T-Centralen.'],
  },
};
