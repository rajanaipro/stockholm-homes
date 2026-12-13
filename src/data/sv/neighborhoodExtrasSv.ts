import type { NeighborhoodExtra } from '../../types';

export const NEIGHBORHOOD_EXTRAS_SV: Record<string, NeighborhoodExtra> = {
  vasastan: {
    parksAndNature: ['Vasaparken (minigolf, gräsmatta & skridskobana)', 'Observatorielundens park', 'Vanadislunden & Vanadisbadet'],
    annualEvents: ['Körsbärsblom på våren & sommarkonserter i Vasaparken', 'Rörstrandsgatans sommargågata (maj–sep)', 'Författarsamtal på Stadsbiblioteket'],
    localTips: ['Odenplan ger snabbt byte mellan gröna linjen och pendeltåg.', 'Rörstrandsgatan är livlig på kvällen medan Sibirien och Atlasområdet är lugnare kvarter.'],
  },
  norrmalm: {
    parksAndNature: ['Kungsträdgårdens körsbärsträd & vinterisbana', 'Kajpromenader längs Strömkajen & Nybroviken', 'Berzelii park'],
    annualEvents: ['Körsbärsblomningen i Kungsträdgården (april)', 'Stockholms Kulturfestival & Smaka på Stockholm (sommar)', 'Nobelkonserter i Konserthuset (december)'],
    localTips: ['Gå inomhus mellan T-Centralen, Sergels torg och Gallerian för att slippa kylan på vintern.', 'Klara och Blasieholmen har lugnare bostadskvarter alldeles intill citypulsen.'],
  },
  'gamla-stan': {
    parksAndNature: ['Evert Taubes terrass vid vattnet på Riddarholmen', 'Skeppsbrons kajpromenad', 'Brända Tomten & Köpmantorget'],
    annualEvents: ['Stortorgets julmarknad (nov–dec)', 'Stockholm Early Music Festival i Storkyrkan', 'Vaktavlösningen vid Kungliga Slottet'],
    localTips: ['Sidogränderna Prästgatan och Kindstugatan är lugna även under högsäsong.', 'Gamla stans station tar dig en hållplats till T-Centralen på både röd och grön linje.'],
  },
  kungsholmen: {
    parksAndNature: ['Rålambshovsparken (kajak, strand & gräsmatta)', 'Norr Mälarstrands 4 km strandpromenad', 'Kronobergsparken'],
    annualEvents: ['Stockholm Marathons målgångsstämning nära Stadshuset', 'Utomhusbio på sommaren i Rålambshovsparken', 'Nobelveckans ljusinstallationer vid Stadshuset (dec)'],
    localTips: ['Plana cykelbanor går runt hela ön (~10 km).', 'Västermalmsgallerian vid Fridhemsplan låter dig byta tåg och handla mat inomhus på vintern.'],
  },
  ostermalm: {
    parksAndNature: ['Humlegården (Kungliga bibliotekets park)', 'Djurgårdens broar och stigar tvärs över Strandvägen', 'Karlaplans fontänpark'],
    annualEvents: ['Skörde- och luciamarknader i Östermalms Saluhall', 'Stockholm Pride och sommarfestivaler i närheten', 'Vinterskridskor och ljus kring Nybroplan'],
    localTips: ['Karlaplan har direkt inomhusgång till Fältöversten.', 'Lugna innergårdar kring Valhallavägen ligger bara några steg från livliga Stureplan.'],
  },
  sodermalm: {
    parksAndNature: ['Vita Bergen med parkteater', 'Monteliusvägens utsiktsstråk i solnedgången', 'Årstavikens löpspår längs vattnet'],
    annualEvents: ['SoFo Night kvällsöppen shopping & livemusik', 'Sommarens Parkteatern i Vita Bergen', 'Stockholm Jazz & indiespelningar kring Slussen/Medborgarplatsen'],
    localTips: ['Medborgarplatsen och Skanstull ger snabb grön linje; Mariatorget ligger på röda linjen.', 'Många hus från 1900–1930 har höga fönster och lugna gårdar nära Götgatan.'],
  },
  hornstull: {
    parksAndNature: ['Långholmens badstränder och skogsslinga', 'Tantolunden med minigolf & kolonilotter', 'Reimersholmes strandpromenad'],
    annualEvents: ['Hornstulls Marknad helgmarknad (apr–okt)', 'Bellmandagen med sommarkonserter på Långholmen', 'Midsommarfirande i Tantolunden'],
    localTips: ['Hornstulls station går rakt ut i Hornstull Galleria.', 'Bussarna 4, 54, 66 och 77 knyter ihop Södermalm, Kungsholmen och Liljeholmen.'],
  },
  gardet: {
    parksAndNature: ['Gärdets öppna äng & Kungliga nationalstadsparken', 'Kampementsbadets utomhuspool', 'Skogsstigar kring Kaknästornet'],
    annualEvents: ['Nationaldagsfirande på Gärdet (6 juni)', 'Preparerade längdskidspår på fältet snöiga vintrar', 'Sommarens drakflygardagar och festivaler'],
    localTips: ['Räkna med frisk vind över Gärdet vintertid — kvarteren mot Karlaplan/Tessinparken ligger mer i lä.', 'Buss 1 går ofta rakt genom Östermalm och City till Kungsholmen.'],
  },
  hjorthagen: {
    parksAndNature: ['Lill-Jansskogens skogsstigar', 'Stora Skuggan & Husarvikens strandbryggor', 'Norra Djurgårdsstadens ekoparker'],
    annualEvents: ['Höstvandringar & vinterfågelskådning på Djurgården', 'Sommarmarknader vid Gasverket / Bobergstorget', 'Vandringar längs Roslagsleden'],
    localTips: ['Ropstens station kopplar ihop röda T13 med Lidingöbanan och SL-båt 80 till Nybroplan.', 'Norra Djurgårdsstaden har moderna ekohus med cykelrum och nära till matbutik.'],
  },
  bergshamra: {
    parksAndNature: ['Brunnsvikens strand & Ulriksdals slottspark', 'Hagaparken på andra sidan vattnet', 'Tivoliuddens tallstigar'],
    annualEvents: ['Sommarkonserter & höstmarknad vid Ulriksdals slott', 'Långfärdsskridskor på Brunnsviken vintertid', 'Studentliv vid Stockholms universitet en station söderut'],
    localTips: ['Tillhör Solna kommun snarare än Stockholms stad.', 'Mycket grönska för pengarna bara 12 minuter från T-Centralen på T14.'],
  },
  danderyd: {
    parksAndNature: ['Rinkebyskogens naturreservat', 'Badbryggor längs Edsviken', 'Strandstigar i Djursholm'],
    annualEvents: ['Säsongsmarknader i Mörby Centrum', 'Sommarregattor & bad längs Edsviken', 'Lokalt midsommarfirande vid Danderydsgård'],
    localTips: ['Mörby Centrums T-baneuppgång ligger inne i gallerian för torr pendling.', 'Roslagsbanan trafikerar närliggande stationer mot Stockholms östra.'],
  },
  liljeholmen: {
    parksAndNature: ['Sjön Trekanten (2 km slinga & badbrygga)', 'Utsikten från Nybohovsberget', 'Liljeholmskajens strandpromenad'],
    annualEvents: ['Utställningar & designmarknader på Färgfabriken', 'Plogad skridskobana på Trekanten vintertid', 'Sommarens matpopups längs kajen'],
    localTips: ['Liljeholmen är ett stort väderskyddat nav: röda T13/T14, Tvärbanan och Flygbussarna.', 'Ta Nybohovshissen upp för klippan om du ska till Nybohovsberget.'],
  },
  grondal: {
    parksAndNature: ['Gröndals bryggor & Mälarvikar', 'Sjön Trekanten (västra stranden)', 'Ekensbergs klippstigar'],
    annualEvents: ['Midsommar- och kräftskivetraditioner vid vattnet', 'Skärgårdsbåtar i närheten sommartid', 'Höstens ateljé- och designrundor'],
    localTips: ['Tvärbanan når Liljeholmen på ~3 min eller Alvik på ~9 min; 10–12 min promenad till röda linjen.', 'Strandstråken kan bli blåsiga vintertid — lägg till 2–3 minuter.'],
  },
  aspudden: {
    parksAndNature: ['Vintervikens vik, trädgård & kajakklubb', 'Aspuddsparkens djur & lekplats', 'Trekantens södra skogsås'],
    annualEvents: ['Sommarkonserter & höstmarknad på Vintervikens Trädgårdskafé', 'Familjedagar i Aspuddsparken', 'Utomhusbio vid Bio Aspen'],
    localTips: ['Underjordisk station på röda T13 håller väntan varm.', '10 minuters lugn promenad ner till Vinterviken.'],
  },
  midsommarkransen: {
    parksAndNature: ['Svandammsparken', 'Enbackens talldunge', 'Midsommarparken'],
    annualEvents: ['Kransen Loppis kvartersloppisar vår och höst', 'Indiefilm på Tellus Bio', 'Årligt midsommarfirande i Svandammsparken'],
    localTips: ['Känd för tegelhus från 1910–1940-talet, specialkaffe och surdegsbagerier.', 'Gångavstånd till både Midsommarkransen och Telefonplan.'],
  },
  telefonplan: {
    parksAndNature: ['Svandammen & Telefonplans torg', 'Västbergaskogen', 'Midsommarparken i närheten'],
    annualEvents: ['Konstfacks vårutställning (maj, fri entré)', 'Konstfacks julmarknad (nov/dec)', 'Klättertävlingar på Klättercentret'],
    localTips: ['Tänk på att Telefonplans perrong ligger utomhus — ta varm jacka på vintern.', 'Perfekt för Konstfack, SATS och loftlägenheter i gamla LM Ericsson.'],
  },
  hagerstensasen: {
    parksAndNature: ['Grönområdet kring Medborgarhuset', 'Personnebadets utomhuspool', 'Sparbanksparken'],
    annualEvents: ['Samtal & konserter på Hägerstensåsens Medborgarhus', 'Sommarsimning på Personnebadet', 'Kvartersloppisar längs Sparbanksvägen'],
    localTips: ['Höjdläget ger fint ljus och utsikt med backiga vägar upp till utomhusstationen.', 'Kort promenad ner till Telefonplan eller Västertorp.'],
  },
  vastertorp: {
    parksAndNature: ['Västertorps Skulpturpark (20+ verk)', 'Västertorpsbadet med gym & simhall', 'Grönstråket vid Personnevägen'],
    annualEvents: ['Guidade skulpturvandringar genom Västertorp', 'Simning och föreningssport året runt', 'Säsongsmarknad på Västertorpsplan'],
    localTips: ['Mycket barnvänlig 1950-talsarkitektur med breda trottoarer och lugna gårdar.', 'Utomhusstation, bara 17 min med T14 till T-Centralen.'],
  },
  fruangen: {
    parksAndNature: ['Långbroparkens herrgårdspark & dammar', 'Västertorps grönstråk', 'Älvsjöskogens naturreservat'],
    annualEvents: ['Sommarservering och julbord på Långbro Värdshus', 'Säsongsmarknader på Fruängstorget', 'Längdskidåkning i Älvsjöskogen'],
    localTips: ['Ändstation på röda T14 — du får nästan alltid sittplats in mot stan.', 'Fruängstorget samlar Hemköp, Coop, Systembolaget och bussar på samma plats.'],
  },
  ornsberg: {
    parksAndNature: ['Vintervikens strand- och klippstigar', 'Örnsbergs klippbad', 'Örnsbergs IP'],
    annualEvents: ['Klippbad och solnedgångar vid Örnsberg på sommaren', 'Skulptur- och trädgårdsevent i Vinterviken', 'Lokala kajak- och SUP-träffar'],
    localTips: ['Utomhusstation på T13 precis vid Mälarstranden.', 'Lugn kvarterskänsla bara 14 min från Centralen.'],
  },
  malarhojden: {
    parksAndNature: ['Mälarhöjdsbadets sandstrand', 'Mälarhöjdens strandpromenad', 'Sätraskogens naturreservat'],
    annualEvents: ['Sommardagar vid Mälarhöjdsbadet', 'Mälarhöjdens Musikdagar & kyrkokonserter', 'Vinterpromenader längs frusna Mälarvikar'],
    localTips: ['Underjordisk station ger bekväm väntan, men backiga villagator kan bli hala.', 'Framför allt villor, radhus och lägre flerbostadshus.'],
  },
  kristineberg: {
    parksAndNature: ['Kristinebergs Strandpark & bryggor', 'Hornsbergs Strands promenad', 'Kristinebergs Slottspark'],
    annualEvents: ['Sommarservering och bad längs Hornsbergs Strand', 'Löpargrupper längs Mälaren', 'Lokala dagar på Kungsholmen'],
    localTips: ['Utomhusstation på gröna linjen; kvarteren mot Lindhagen ligger mer i lä.', 'ICA Maxi Lindhagen ligger en kort promenad bort.'],
  },
  fredhall: {
    parksAndNature: ['Fredhällsklipporna (populära badklippor)', 'Rålambshovsparken (österut)', 'Fredhällsparken'],
    annualEvents: ['Klippbad och picknick i solnedgången vid Fredhällsklipporna', 'Grannskapsträffar i Fredhällsparken', 'Midsommar vid vattnet'],
    localTips: ['Nås via både Kristineberg och Thorildsplan (5–8 min promenad).', '1930-talsfunkis med balkonger mot grönska eller vatten.'],
  },
  alvik: {
    parksAndNature: ['Alviks strands bryggstråk', 'Minnebergs vik & Tranebergsparken', 'Äppelvikens trädgårdsstigar'],
    annualEvents: ['Internationella tennisturneringen SALK Open', 'Sommarevent vid Alviks Strand', 'Säsongsmarknader i Bromma'],
    localTips: ['Skyddat nav som knyter ihop gröna linjen, Tvärbanan och Nockebybanan.', '13 min med gröna linjen till T-Centralen med ICA, SATS och kaféer på torget.'],
  },
  abrahamsberg: {
    parksAndNature: ['Olovslundsparken & plaskdamm', 'Ålstensskogens skogsstigar', 'Slingan runt Lillsjön'],
    annualEvents: ['Familjedagar i Olovslundsparken', 'Lokala hantverksmarknader i Nockeby & Ålsten', 'Höstpromenader i Ålstensskogen'],
    localTips: ['Klassiska gulputsade smalhus från 1940-talet nära T17/T19.', '16 min med gröna linjen till T-Centralen.'],
  },
  brommaplan: {
    parksAndNature: ['Lillsjöns naturstig', 'Judarskogens naturreservat', 'Kyrksjölötens reservat'],
    annualEvents: ['Sommaropera på Drottningholms slottsteater (kort bussresa)', 'Biblioteks- och idrottsprogram i Bromma', 'Skridskoåkning på Lillsjön vintertid'],
    localTips: ['Stort bussnav ut mot Ekerö och Drottningholm.', 'All vardagsservice — ICA, Coop, Systembolaget, gym och apotek — finns runt rondellen.'],
  },
  blackeberg: {
    parksAndNature: ['Grimstaskogens naturreservat', 'Kanaanbadets sandstrand vid Mälaren', 'Blackebergsbacken'],
    annualEvents: ['Badsäsong & kafé vid Kanaanbadet', 'Orientering och terränglopp i Grimsta', 'Lokala marknader på Blackebergsplan'],
    localTips: ['Halvtäckt 1950-talsstation rakt vid bilfria Blackebergsplan.', 'Direkt tillgång till Mälarbad och skog ~23 min från T-Centralen.'],
  },
  'hammarby-sjostad': {
    parksAndNature: ['Bryggstråk längs Sickla Kanal', 'Hammarbybacken med utsiktspunkt', 'Nackareservatet (söderut)'],
    annualEvents: ['Skidåkning vintertid och sommaraktiviteter i Hammarbybacken', 'Kanalfärjor på sommaren (M/S Emelie & Lotten)', 'Lokalfesten Sjöstadsdagen'],
    localTips: ['Smidigt med Tvärbanan till Gullmarsplan/Sickla eller gratis SL-båt 82 till Södermalm.', 'Moderna hus med rymliga hissar, cykelförråd och vattennära gym.'],
  },
  enskede: {
    parksAndNature: ['Margaretaparken', 'Världsarvet Skogskyrkogården', 'Enskede IP & ridklubb'],
    annualEvents: ['Enskede julmarknad & öppna trädgårdar', 'Allhelgonakväll med ljus på Skogskyrkogården (nov)', 'Jazz & teater vid Enskedeparkens Bageri'],
    localTips: ['Trafikeras av Sandsborg, Skogskyrkogården, Sockenplan och Enskede gård.', 'Älskat för sina 1910–1920-talshus, bagerier och lugna villagator.'],
  },
  hammarbyhojden: {
    parksAndNature: ['Nackareservatet direkt utanför dörren', 'Hammarbybacken', 'Sicklasjön'],
    annualEvents: ['Skidåkning & utomhusträning vid Hammarbybacken', 'Svamp- och skidutflykter i Nackareservatet', 'Grannskapsdagar vid Finn Malmgrens plan'],
    localTips: ['Utomhusstation på T17 10 min från Centralen och några steg från skogen.', '1930–40-talets smalhus ger mycket dagsljus och grönska.'],
  },
  bjorkhagen: {
    parksAndNature: ['Nackareservatet & badsjön Söderbysjön', 'Skogsstigar vid Dammtorpssjön', 'Björkhagens Golfklubb'],
    annualEvents: ['Konserter & kulturkvällar i Markuskyrkan', 'Sommarbad i Söderbysjön', 'Längdskidor i Nackareservatet'],
    localTips: ['Utomhusstation på T17 (~13 min till T-Centralen).', 'Direkt utgång i skogen utan bil.'],
  },
  karrtorp: {
    parksAndNature: ['Nackareservatet', 'Kärrtorps IP', 'Stigar i Bagarmossenskogen'],
    annualEvents: ['Indiefilm & festivaler på Bio Reflexen', 'Sommarmarknader & loppisar på Kärrtorpsplan', 'Terränglopp i Nackareservatet'],
    localTips: ['Livligt torg med ICA, Coop, biograf och kaféer precis vid stationen.', '15 min med gröna T17 till T-Centralen.'],
  },
  hokarangen: {
    parksAndNature: ['Skönstaholms grönstråk', 'Fagersjöskogens naturstigar', 'Sjön Drevviken i närheten'],
    annualEvents: ['Vintage- och designmarknader på Pepparvägen', 'Kvartersfestivalen Hökarängens Dag', 'Utställningar på Konsthall C'],
    localTips: ['Känd för Sveriges första gågata (Pepparvägen) med retroskyltar från 1950-talet.', '20 min med gröna T18 till T-Centralen.'],
  },
  farsta: {
    parksAndNature: ['Stränder vid sjön Magelungen & Farsta strandbad', 'Farsta gårds historiska park', 'Ågesta friluftsområde & skidspår'],
    annualEvents: ['Säsongsmarknader & vinterbelysning i Farsta Centrum', 'Bad och SUP på Magelungen sommartid', 'Längdskidåkning i Ågesta'],
    localTips: ['Farsta Centrum är ett av södra Stockholms största köpcentrum (150+ butiker).', 'Farsta strand (en station söderut) knyter ihop T18 med pendeltåg.'],
  },
  stadshagen: {
    parksAndNature: ['Hornsbergs Strands strandpark', 'Stadshagens IP', 'Gångstråket längs Karlbergskanalen'],
    annualEvents: ['Utomhusträning längs Hornsbergs Strand sommartid', 'Mat- och hantverkshelger på Kungsholmen', 'Stockholm Marathons sträckning i närheten'],
    localTips: ['6 min med blå linjen till T-Centralen samt buss 4 längs Sankt Göransgatan.', 'ICA Maxi Lindhagen är en av innerstadens största matbutiker.'],
  },
  'vastra-skogen': {
    parksAndNature: ['Bryggstråk vid Pampas Marina', 'Karlbergs slottspark', 'Huvudstastrand'],
    annualEvents: ['Båt- och kajakdagar vid Pampas Marina', 'Sommarlöpning i Karlbergsparken', 'Höstpromenader längs Solnas strand'],
    localTips: ['Båda grenarna på blå linjen (T10 & T11) stannar här — tåg var 3–5 minut i rusning.', 'Tillhör Solna kommun.'],
  },
  huvudsta: {
    parksAndNature: ['Huvudstastrand & promenad vid Ulvsundasjön', 'Huvudstabadets utomhuspool', 'Huvudsta Gårds park'],
    annualEvents: ['Familjedagar på Augustendals 4H-gård', 'Sommarbad på Huvudstabadet', 'Midsommarfirande vid Huvudsta Gård'],
    localTips: ['Stationen öppnar rakt inne i Huvudsta Centrum för torra ärenden.', 'Fin 25 min cykelväg längs vattnet in till Kungsholmen.'],
  },
  'solna-centrum': {
    parksAndNature: ['Skytteholmsparken', 'Hagaparken (östra Solna)', 'Fågelsjön Råstasjön'],
    annualEvents: ['Konserter & fotboll på Strawberry Arena i närheten', 'Hantverksmarknader i Solna Centrum', 'Körsbärsblom på våren i Skytteholmsparken'],
    localTips: ['Samlar blå T11, Tvärbanan och många busslinjer.', 'Direkt inomhusentré till Solna Centrum.'],
  },
  rasunda: {
    parksAndNature: ['Naturstigen runt Råstasjön', 'Skytteholmsparken', 'Råsundas trädalléer'],
    annualEvents: ['Klassiska filmvisningar & guidningar i Filmstaden Råsunda', 'Höstmarknad på Råsundavägen', 'Fågelskådning runt Råstasjön'],
    localTips: ['Näckrosen (T11) har utgångar mot både Råsundavägen och Storgatan.', 'Mycket populärt för 1920–30-talshus och kvarterskaféer.'],
  },
  sundbyberg: {
    parksAndNature: ['Marabouparkens skulpturpark', 'Lötsjön & Golfängarna', 'Promenad längs Bällstaån'],
    annualEvents: ['Sommarutställningar & familjeverkstad i Marabouparken', 'Vår- och julmarknad i Sundbyberg', 'Nationaldagsfirande i Golfängarna'],
    localTips: ['Trippel spårknutpunkt: blå T10, pendeltåg (8 min till Odenplan/Centralen) och Tvärbanan.', 'Kompakt stadskärna med tätt mellan restaurangerna.'],
  },
  duvbo: {
    parksAndNature: ['Promenadslingan runt Lötsjön', 'Tornparkens utsiktsplats', 'Duvbos villaträdgårdar'],
    annualEvents: ['Duvbo Kulturdag med öppna trädgårdar', 'Skridsko & fågelmatning vid Lötsjön vintertid', 'Sommarkonserter i Sundbyberg intill'],
    localTips: ['Lugn villaoas bara en station från Sundbybergs centrum.', '15 min med blå T10 till T-Centralen.'],
  },
  hallonbergen: {
    parksAndNature: ['Lötsjön & Golfängarna', 'Ursviks motions- och skidspår', 'Råstasjön'],
    annualEvents: ['Skidlopp & terränglopp i Ursvik', 'Konst- och kulturdagar i Hallonbergen', 'Sommarpicknick i Golfängarna'],
    localTips: ['Nya Umami Park tillför moderna kaféer och krogar intill 1970-talskvarteren.', '13 min med blå T11 till T-Centralen.'],
  },
  rissne: {
    parksAndNature: ['Rissneängarna & gångstråk', 'Ursviks skogsstigar', 'Rissne IP'],
    annualEvents: ['Säsongsträffar vid Rissne Gård', 'Ungdomsturneringar på Rissne IP', 'Skogsdagar i Ursvik'],
    localTips: ['Trafikeras av både blå T10 och Tvärbanans Kistagren.', 'Smidiga bussar till Bromma Blocks och Kista.'],
  },
  kista: {
    parksAndNature: ['Järvafältets naturreservat', 'Grönlandsparken', 'Igelbäcken'],
    annualEvents: ['Kista Världsmusikfestival & kulturkvällar', 'Tech- och studenthackathon i Kista Science City', 'Sommarlopp på Järvafältet'],
    localTips: ['17 min med blå T11 till T-Centralen; även pendeltåg nära vid Helenelund.', 'Kista Galleria har generösa öppettider alla dagar i veckan.'],
  },
  rinkeby: {
    parksAndNature: ['Järvafältets ängar & cykelvägar', 'Rinkeby Allé', 'Spånga IP i närheten'],
    annualEvents: ['Årliga Nobel i Rinkeby-ceremonin', 'Sommarmarknader på Rinkebystråket', 'Järvas kultur- och idrottsvecka'],
    localTips: ['Direkt 20 min med blå T10 till T-Centralen.', 'Jämför alltid närmaste gatumiljö vid bostadssök.'],
  },
  tensta: {
    parksAndNature: ['Järvafältets naturreservat (direkt anslutning)', 'Spånga By & ängar', 'Tenstas grönstråk'],
    annualEvents: ['Vernissager & samtal på Tensta Konsthall', 'Sommardagar på Tensta Marknad', 'Järvaveckan i närheten'],
    localTips: ['Underjordisk blå T10 mynnar rakt in i Tensta Centrum.', 'Tensta Konsthall är en välkänd fri konstscen precis vid torget.'],
  },
  husby: {
    parksAndNature: ['Järvafältets runstensstigar', 'Husby Gårds park', 'Igelbäckens reservat'],
    annualEvents: ['Sommarutställningar & hantverk på Husby Gård', 'Familjedagar på Järvafältet', 'Skridskoåkning i Husby Ishall'],
    localTips: ['Bilfria gångbroar håller bostadsgårdarna lugna.', '19 min med blå T11 till T-Centralen; Kista Galleria ligger 1 station bort.'],
  },
  akalla: {
    parksAndNature: ['Akalla By friluftsgård & ängar', 'Järvafältets naturreservat', 'Hansta naturreservat'],
    annualEvents: ['Midsommar & skördefest på Akalla By', 'Julmarknad på Akalla By', 'Terränglopp över Järvafältet vår och höst'],
    localTips: ['Ändstation på blå T11 — lätt att få sittplats på morgonen.', 'Fin närhet till natur och djur precis i kanten av staden.'],
  },
  bredang: {
    parksAndNature: ['Sätraskogens naturreservat', 'Mälarhöjdsbadets strand & klippor', 'Bredängsparken'],
    annualEvents: ['Midsommar & konserter vid Jakobsbergs Gård', 'Sommardagar vid Mälaren', 'Säsongsmarknader i Bredäng Centrum'],
    localTips: ['Röda T13 når T-Centralen på 18 min.', 'Kort promenad ner till Mälarens bad och strandstigar.'],
  },
  satra: {
    parksAndNature: ['Sätraskogens naturreservat', 'Sätra strand & båtklubb', 'Sätra IP'],
    annualEvents: ['Inomhustävlingar i friidrott i Sätra Idrottshall', 'Vårvandringar i Sätraskogen', 'Loppisar i Sätra Centrum'],
    localTips: ['Lugna skogsnära kvarter 20 min från T-Centralen på röda T13.', 'Kungens Kurva ligger en kort bussresa bort.'],
  },
  skarholmen: {
    parksAndNature: ['Sätraskogens naturreservat', 'Skärholmens Gårds park', 'Vårbergstoppen i närheten'],
    annualEvents: ['Premiärer på Stadsteatern Skärholmen', 'Familjeevent i SKHLM på helgerna', 'Utomhusbio vid Heron City sommartid'],
    localTips: ['Tunnelbanan går rakt in i SKHLM-gallerian — smidigt på vintern.', '22 min direkt med röda T13 till T-Centralen.'],
  },
  varberg: {
    parksAndNature: ['Landskapsparken Vårbergstoppen', 'Johannesdalsbadets strand', 'Strandstigen längs Mälaren'],
    annualEvents: ['Sommarevent i Vårbergstoppens amfiteater', 'Vårdagar i Skärholmen/Botkyrka', 'Lokala torgmarknader'],
    localTips: ['Underjordisk station på röda T13 håller väntan varm.', 'Vidsträckt solnedgångsutsikt över Mälaren från Vårbergstoppen.'],
  },
  alby: {
    parksAndNature: ['Strandstigen längs Albysjön', 'Hågelbyparken i närheten', 'Flottsbro skid- och cykelbacke'],
    annualEvents: ['Cirkus- och gatukonstfestivaler på Subtopia', 'MTB sommartid & skidåkning vintertid i Flottsbro', 'Kulturträffar på Alby Gård'],
    localTips: ['Djup underjordisk station på röda T13 ger torr vinterpendling.', 'Subtopia bjuder på scenkonst året runt.'],
  },
  norsborg: {
    parksAndNature: ['Bornsjöns naturreservat', 'Slagsta strand', 'Botkyrka Golfklubb'],
    annualEvents: ['Sommardagar vid Slagsta Marina', 'Skörde- och herrgårdsevent i Botkyrka', 'Familjefestivaler i Hågelbyparken'],
    localTips: ['Södra ändhållplatsen på röda T13 garanterar sittplats in mot stan.', 'Slagstafärjan tar bilar och cyklister över till Ekerö.'],
  },
  vallingby: {
    parksAndNature: ['Grimstaskogens naturreservat', 'Kanaanbadet vid Mälaren', 'Johannelundstoppen'],
    annualEvents: ['Klassikervisningar på biografen Fontänen', 'Sommarfestivaler i Vällingby City', 'Höstlopp i Grimsta'],
    localTips: ['27 min direkt med gröna linjen till T-Centralen.', '1950-talets Vällingby City har 100+ butiker rakt ovanför tunnelbanan.'],
  },
  hasselby: {
    parksAndNature: ['Maltesholmsbadet & Lövstabadet', 'Riddersviks strandpark', 'Grimstaskogens stigar'],
    annualEvents: ['Trädgårdskonserter vid Hässelby Slott', 'Bad och paddling i Mälaren sommartid', 'Julmarknader i Hässelby'],
    localTips: ['Gröna T19:s ändstation vid Hässelby Strand ger alltid sittplats.', 'Lugna villa- och strandpromenader bara minuter från tåget.'],
  },
  bagarmossen: {
    parksAndNature: ['Nackareservatets skog och sjöar', 'Bad & skridsko på Söderbysjön', 'Lill-Bagis grönstråk'],
    annualEvents: ['Film- och musikkvällar på Bagarmossens Folkets Hus', 'Kvartersloppisar i Bagis', 'Vinterdagar på skidor i Nackareservatet'],
    localTips: ['Underjordisk grön T17 når T-Centralen på 17 min.', 'Omtyckt för fristående bagerier och direkt skogskontakt.'],
  },
  skarpnack: {
    parksAndNature: ['Flatens naturreservat', 'Flatenbadets strand & klippor', 'Södra Nackareservatet'],
    annualEvents: ['Teater & hantverk på Skarpnäcks Kulturhus', 'Sommardagar vid Flatenbadet', 'Svamp- och skogsvandringar på hösten'],
    localTips: ['Ändstation på gröna T17 ger varm väntan under jord och sittplatsgaranti.', 'Bilfria gårdar i karaktäristiskt rött tegel.'],
  },
  hogdalen: {
    parksAndNature: ['Utsiktskullen Högdalstoppen', 'Bandängens parklek', 'Rågsveds naturreservat'],
    annualEvents: ['Tävlingar i Highvalley Skateworld', 'Djur- och familjedagar på Bandängen', 'Säsongsmarknader i Högdalen Centrum'],
    localTips: ['18 min med gröna T19 till T-Centralen.', 'Starkt matutbud med ICA, Coop och Lidl samlade vid torget.'],
  },
  hagsatra: {
    parksAndNature: ['Älvsjöskogens naturreservat', 'Ormkärrsskogen', 'Hagsätraskogen'],
    annualEvents: ['Ungdomscuper på Hagsätra IP', 'Orienteringsdagar i Älvsjöskogen', 'Sommarmarknader på torget'],
    localTips: ['Ändstation på gröna T19 ger sittplats in till stan (22 min).', 'Snabba bussar till Älvsjö pendeltågsstation.'],
  },
  hjulsta: {
    parksAndNature: ['Spångaåns våtmarker', 'Järvafältets naturreservat', 'Hjulsta koloniområde'],
    annualEvents: ['Vårvandringar på Järvafältet', 'Säsongsreor i Barkarby', 'Kulturdagar i Spånga'],
    localTips: ['Ändstation på blå T10 ger varm väntan under jord och sittplats.', 'Bara några minuter från Barkarby Outlet och IKEA.'],
  },
  nacka: {
    parksAndNature: ['Nackareservatet', 'Nyckelvikens naturreservat', 'Sicklasjön & Järlasjön'],
    annualEvents: ['Konserter & utställningar på Dieselverkstaden', 'Skid- och sommarevent i Hammarbybacken', 'Gårdsdagar på Nyckelviken'],
    localTips: ['Motorvägsbussar når Slussen på ~12 min; SL-båt 80 trafikerar Nacka Strand.', 'Stort handelsutbud i Nacka Forum och Sickla Köpkvarter.'],
  },
  lidingo: {
    parksAndNature: ['Lidingöloppets skogsspår', 'Stigar vid Sticklinge & Elfvik', 'Kottlasjön'],
    annualEvents: ['Världens största terränglopp Lidingöloppet', 'Säsongsutställningar på Millesgården', 'Segeltävlingen Lidingö Runt'],
    localTips: ['Lidingöbanan + röda T13 vid Ropsten tar ~22 min till T-Centralen.', 'Ökänsla med nära läge till Östermalm.'],
  },
  taby: {
    parksAndNature: ['Rönningesjön & Skavlöten', 'Stigar runt Vallentunasjön', 'Ensta Krog-skogen'],
    annualEvents: ['Mode- och matfestivaler i Täby Centrum', 'Midsommar & skördedagar på Rönninge By', 'Event i Täby Park'],
    localTips: ['Roslagsbanan når Stockholms östra på ~15–20 min.', 'Täby Centrum är ett av Sveriges största inomhuscentrum.'],
  },
  sollentuna: {
    parksAndNature: ['Strandpromenaden längs Edsviken', 'Järvafältet & Bögs Gård', 'Rösjöns naturreservat'],
    annualEvents: ['Kammarkonserter på Edsbergs Slott sommartid', 'Öppna gårdshelger på Bögs Gård', 'Skridskor på Edsviken vintertid'],
    localTips: ['Pendeltåget når Stockholm City (T-Centralen) på 16 min.', 'Fin kombination av snabb spårtrafik och sjönära natur.'],
  },
  huddinge: {
    parksAndNature: ['Paradisets naturreservat', 'Gömmarens naturreservat', 'Sjödalsparken'],
    annualEvents: ['Huddinge Jazz & Blues', 'Vernissager på Fullersta Gård', 'Sommaraktiviteter vid Gömmaren'],
    localTips: ['Pendeltåg från Huddinge når Stockholm City på 15 min.', 'Nära Karolinska universitetssjukhuset Huddinge och Södertörns högskola.'],
  },
  jarfalla: {
    parksAndNature: ['Görvälns naturreservat', 'Mälarstranden & Bruket', 'Västra Järvafältet'],
    annualEvents: ['Trädgårds- och matevent på Görvälns Slott', 'Säsongskampanjer på Barkarby Outlet', 'Järfälla kulturvecka'],
    localTips: ['Pendeltåg från Jakobsberg/Barkarby når Stockholm City på 18 min.', 'Utbyggnad av blå linjen till Barkarby pågår.'],
  },
  tyreso: {
    parksAndNature: ['Tyresta nationalpark', 'Alby Friluftsgård & Albysjön', 'Tyresö Slottspark'],
    annualEvents: ['Tyresöfestivalen i Stadsparken', 'Guidade vandringar i Tyresta nationalpark', 'Julmarknad på Tyresö Slott'],
    localTips: ['Direktbussar 873/875 kopplar Tyresö Centrum till Gullmarsplan & Cityterminalen.', 'Oslagbar närhet till urskogen i Tyresta.'],
  },
  haninge: {
    parksAndNature: ['Rudan Friluftsområde', 'Tyresta nationalpark (södra delen)', 'Dalarö & Årsta Havsbads kust'],
    annualEvents: ['Folkfesten Haningedagen', 'Längdskidåkning i Rudan vintertid', 'Skärgårdsdagar med båt sommartid'],
    localTips: ['Pendeltåg från Handen når Stockholm City på ~24 min.', 'Stora handelsområden vid Haninge Centrum och Port 73.'],
  },
  'upplands-vasby': {
    parksAndNature: ['Runbyskogens stigar', 'Mälaren & Kairobadet', 'Fågelsjön Fysingen'],
    annualEvents: ['Vikingamarknad på Gunnes Gård', 'Väsby Melodifestival & sommarkonserter', 'Kulturvandringar längs Runriket'],
    localTips: ['Pendeltåget når Stockholm City på 28 min och Arlanda på ~10 min.', 'Perfekt läge för dig som flyger ofta.'],
  },
  tumba: {
    parksAndNature: ['Hågelbyparken', 'Skogsstigar kring Tumba', 'Sjön Uttran'],
    annualEvents: ['Sommarkonserter & midsommar i Hågelbyparken', 'Kulturarvsdagar på Tumba Bruksmuseum', 'Höstmarknader i Botkyrka'],
    localTips: ['Pendeltåget tar dig från Tumba till Stockholm City på 26 min.', 'Lugn småstadskänsla med historisk bruksmiljö.'],
  },
  sodertalje: {
    parksAndNature: ['Friluftsmuseet Torekällberget', 'Södertälje kanal & Mälaren', 'Eklundsnäs badplats'],
    annualEvents: ['Vetenskapsveckor på Tom Tits Experiment', 'Kanalfestivalen i Södertälje', 'Traditionell julmarknad på Torekällberget'],
    localTips: ['SJ/Mälartåg når Stockholm C på ~20 min; pendeltåg tar ~43 min.', 'Stora arbetsgivare inom life science och industri i närheten.'],
  },
  arstaberg: {
    parksAndNature: ['Årstaskogens stigar', 'Årstafältets parkstråk', 'Årstavikens promenadvägar'],
    annualEvents: ['Sommarfestivaler på Årstafältet', 'Marknader vid Liljeholmskajen'],
    localTips: ['6 minuters pendeltåg till Stockholm City samt Tvärbanan till Liljeholmen och Sickla.', 'Moderna kvarter alldeles ovanför Årstaskogen.'],
  },
  alvsjo: {
    parksAndNature: ['Älvsjöskogens naturreservat', 'Långbroparken', 'Älvsjöbadet'],
    annualEvents: ['Stockholmsmässan (Nordiska Trädgårdar, Möbelfestivalen, Comic Con)', 'Sommarkonserter i Långbroparken'],
    localTips: ['9 minuter med pendeltåg till Stockholm City med täta tåg från båda södra grenarna.', 'Långbro Värdshus är en klassisk restaurang i området.'],
  },
  stuvsta: {
    parksAndNature: ['Kräppladalens stigar', 'Rågsveds friområde', 'Gömmaren i närheten'],
    annualEvents: ['Huddinges sommarkvällar', 'Stuvsta vårmarknad'],
    localTips: ['12 minuters pendeltåg till Stockholm City från en lugn villastation.', 'Fin balans mellan citynärhet och Huddinges natur.'],
  },
  flemingsberg: {
    parksAndNature: ['Flemingsbergsskogens naturreservat', 'Flottsbro skidbacke och bad', 'Orlångens spår'],
    annualEvents: ['Södertörns högskolas kulturveckor', 'Vintersäsongen i Flottsbro'],
    localTips: ['18 minuter till Stockholm City med pendeltåg och 12 min med regionaltåg.', 'Stort nav för Karolinska sjukhuset och Södertörns högskola.'],
  },
  tullinge: {
    parksAndNature: ['Lida friluftsgård och sjön Getaren', 'Tullingesjöns strand', 'Pålamalms naturreservat'],
    annualEvents: ['Lida traillopp och MTB', 'Tullinge höstmarknad'],
    localTips: ['22 minuter med pendeltåg till Stockholm City med skogsstigar direkt bakom villorna.', 'Lida erbjuder skridskor, skidspår och sjöbastu.'],
  },
  ronninge: {
    parksAndNature: ['Sjöarna Uttran och Flaten', 'Garnuddens badplats', 'Sörmlandsleden'],
    annualEvents: ['Sommarkonserter vid Uttran', 'Salems kulturvecka'],
    localTips: ['30 minuter med pendeltåg till Stockholm City i ett pittoreskt villasamhälle.', 'Sjön Uttran bjuder på bad sommartid och skridskoåkning på vintern.'],
  },
  trangsund: {
    parksAndNature: ['Drevvikens stränder', 'Nytorps Mosse', 'Skogås-Trångsunds stigar'],
    annualEvents: ['Skridskodagar på Drevviken', 'Trångsunds sommardag'],
    localTips: ['18 minuter med pendeltåg 42X/43 direkt till Stockholm City.', 'Lugna bostadskvarter alldeles vid Drevviken.'],
  },
  skogas: {
    parksAndNature: ['Lyckebybadsplatsen vid Drevviken', 'Lännas skogsspår', 'Skogås tallhöjder'],
    annualEvents: ['Skogås Centrums marknader', 'Midsommar vid Drevviken'],
    localTips: ['20 minuter till Stockholm City med pendeltåg; Länna handelsplats ligger en kort bussresa bort.', 'Inomhuscentrum direkt vid stationsbron.'],
  },
  vega: {
    parksAndNature: ['Rudans naturreservat', 'Norra Drevvikens spår', 'Vegas kvartersparker'],
    annualEvents: ['Kvartersfester på Vardagstorget', 'Rudans löplopp'],
    localTips: ['22 minuter med pendeltåg från en modern station från 2019 med uppvärmd bro.', 'En av södra Stockholms nyaste stadsdelar med nya lägenheter och kaféer.'],
  },
  jordbro: {
    parksAndNature: ['Gullringskärrets naturreservat', 'Jordbromalms tallskog', 'Rudans spår'],
    annualEvents: ['Jordbro kulturhus festivaler', 'Idrottshelger i Haninge'],
    localTips: ['27 minuter med pendeltåg till Stockholm City.', 'Prisvärt boende nära stora skogsreservat i Haninge.'],
  },
  vasterhaninge: {
    parksAndNature: ['Årsta havsbads stränder', 'Haninge golf och skogsspår', 'Södra skärgårdsfärjorna'],
    annualEvents: ['Årsta havsbads sommarmarknad', 'Västerhaninge höstmarknad'],
    localTips: ['31 minuter med pendeltåg till Stockholm City; buss 846 går till Utö-färjorna.', 'Lugn småstadskänsla med direkt tågförbindelse.'],
  },
  nynashamn: {
    parksAndNature: ['Strandvägens klippor (Ringvägen)', 'Nickstabadet', 'Landsort och Nåttarö'],
    annualEvents: ['Nynäshamns hamnfest', 'Seglingsregattor i skärgården'],
    localTips: ['59 minuter direkt med pendeltåg 43 till Stockholm City med garanterad sittplats.', 'Perfekt för dig som vill bo vid skärgårdshamn med direkttåg till city.'],
  },
  helenelund: {
    parksAndNature: ['Edsvikens vatten', 'Tegelhagens naturreservat', 'Silverdals parker'],
    annualEvents: ['Sommarutställningar vid Edsvik', 'Vinterskridsko på Edsviken'],
    localTips: ['13 minuter till Stockholm City med pendeltåg och gångavstånd över bron till Kista.', 'Omtyckt villaområde för både city- och Kistapendlare.'],
  },
  rotebro: {
    parksAndNature: ['Sjön Rösjön och Törnskogen', 'Norra Järvafältet', 'Norra Norrviken'],
    annualEvents: ['Sommarbad och paddling i Rösjön', 'Orientering i Sollentuna'],
    localTips: ['23 minuter med pendeltåg till Stockholm City.', 'Nära både storhandel vid Rotebro handelsplats och Törnskogens skogar.'],
  },
  marsta: {
    parksAndNature: ['Steninge slottspark', 'Mälarens strand i Sigtuna', 'Märstas skogsspår'],
    annualEvents: ['Steninge jul- och sommarmarknad', 'Medeltidsdagar i Sigtuna'],
    localTips: ['38 minuter med pendeltåg till Stockholm City och 15 min med buss 583 till Arlanda.', 'Smidig knutpunkt för flygresenärer och Arlandaanställda.'],
  },
  spanga: {
    parksAndNature: ['Järvafältets ängar', 'Solhems villaträdgårdar', 'Spånga IP'],
    annualEvents: ['Spånga torgs julmarknad', 'Lokala marknader i Solhem och Bromsten'],
    localTips: ['12 minuter med pendeltåg rakt till Stockholm City via Sundbyberg.', 'Spånga Konditori vid torget är känt i hela Stockholm.'],
  },
  barkarby: {
    parksAndNature: ['Järvafältets naturreservat', 'Barkarbys naturstigar', 'Säbysjön'],
    annualEvents: ['Matmarknader i Barkarbystaden', 'Cykeldagar på Järvafältet'],
    localTips: ['15 minuter med pendeltåg till Stockholm City; blå linjen byggs ut hit.', 'Moderna kvarter intill IKEA och Stockholm Quality Outlet.'],
  },
  kungsangen: {
    parksAndNature: ['Mälarens badvikar', 'Lillsjöns naturreservat', 'Stigar vid Almare-Stäket'],
    annualEvents: ['Kungsängens sommardag', 'Upplands-Bros kulturvecka'],
    localTips: ['29 minuter med pendeltåg 43 direkt till Stockholm City.', 'Vacker Mälarvy och familjevänliga hyror.'],
  },
  bro: {
    parksAndNature: ['Lejondalssjön och skogar', 'Assursjöns naturreservat', 'Kuststigar vid Bro Hof'],
    annualEvents: ['Golftävlingar på Bro Hof', 'Höstmarknad i Upplands-Bro'],
    localTips: ['35 minuter med pendeltåg 43 direkt till Stockholm City.', 'Rymlig lantlig miljö med direkttåg till T-Centralen.'],
  },
};
