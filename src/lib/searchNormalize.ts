import { METRO_STATIONS } from '../data/metro';
import type { Neighborhood } from '../types';

/**
 * Folds Swedish and European diacritics (å/ä->a, ö/ø->o, é->e, æ->ae, ß->ss),
 * normalizes "S:t" -> "st", and collapses punctuation/hyphens into single spaces.
 */
export function foldDiacritics(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bs:ta\b/g, 'sta')
    .replace(/\bs:t\b/g, 'st')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Expands a query into diacritic-folded plus ASCII digraph-folded variants
 * (ae->a, oe->o, aa->a) so e.g. "Soedermalm", "Oestermalm", "Taeby", "Lidingoe"
 * match alongside "Sodermalm" and "Södermalm".
 */
export function expandQueryVariants(raw: string): string[] {
  const base = foldDiacritics(raw);
  if (!base) return [];
  const variants = new Set<string>([base]);
  const digraphFolded = base
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/aa/g, 'a');
  if (digraphFolded !== base) {
    variants.add(digraphFolded);
  }
  return Array.from(variants);
}

export const SUBURB_ALIASES: Array<{ keyword: string; hoodId: string }> = [
  // Inner City
  { keyword: 'norrmalm', hoodId: 'norrmalm' },
  { keyword: 'centralen', hoodId: 'norrmalm' },
  { keyword: 't centralen', hoodId: 'norrmalm' },
  { keyword: 'tcentralen', hoodId: 'norrmalm' },
  { keyword: 'centralstationen', hoodId: 'norrmalm' },
  { keyword: 'hotorget', hoodId: 'norrmalm' },
  { keyword: 'sergels torg', hoodId: 'norrmalm' },
  { keyword: 'city', hoodId: 'norrmalm' },
  { keyword: 'klara', hoodId: 'norrmalm' },
  { keyword: 'hagastaden', hoodId: 'vasastan' },
  { keyword: 'birkastan', hoodId: 'vasastan' },
  { keyword: 'st eriksplan', hoodId: 'vasastan' },
  { keyword: 'sankt eriksplan', hoodId: 'vasastan' },
  { keyword: 'odenplan', hoodId: 'vasastan' },
  { keyword: 'kungsan', hoodId: 'norrmalm' },
  { keyword: 'kungstradgarden', hoodId: 'norrmalm' },
  { keyword: 'gamla stan', hoodId: 'gamla-stan' },
  { keyword: 'gamlastan', hoodId: 'gamla-stan' },
  { keyword: 'old town', hoodId: 'gamla-stan' },
  { keyword: 'stadsholmen', hoodId: 'gamla-stan' },
  { keyword: 'riddarholmen', hoodId: 'gamla-stan' },
  { keyword: 'stortorget', hoodId: 'gamla-stan' },
  { keyword: 'slussen', hoodId: 'sodermalm' },
  { keyword: 'sofo', hoodId: 'sodermalm' },
  { keyword: 'soder', hoodId: 'sodermalm' },
  { keyword: 'medis', hoodId: 'sodermalm' },
  { keyword: 'medborgarplatsen', hoodId: 'sodermalm' },
  { keyword: 'skanstull', hoodId: 'sodermalm' },
  { keyword: 'mariatorget', hoodId: 'sodermalm' },
  { keyword: 'tanto', hoodId: 'hornstull' },
  { keyword: 'hornsberg', hoodId: 'kristineberg' },
  { keyword: 'fridhemsplan', hoodId: 'kungsholmen' },
  { keyword: 'fridhem', hoodId: 'kungsholmen' },
  { keyword: 'lindhagen', hoodId: 'stadshagen' },
  { keyword: 'essingen', hoodId: 'fredhall' },
  { keyword: 'djurgarden', hoodId: 'ostermalm' },
  { keyword: 'karlaplan', hoodId: 'ostermalm' },
  { keyword: 'stureplan', hoodId: 'ostermalm' },
  { keyword: 'ostermalmstorg', hoodId: 'ostermalm' },
  { keyword: 'kth', hoodId: 'ostermalm' },
  { keyword: 'frihamnen', hoodId: 'gardet' },
  { keyword: 'norra djurgardsstaden', hoodId: 'hjorthagen' },
  { keyword: 'ropsten', hoodId: 'hjorthagen' },

  // Red North & North
  { keyword: 'stocksund', hoodId: 'danderyd' },
  { keyword: 'djursholm', hoodId: 'danderyd' },
  { keyword: 'morby', hoodId: 'danderyd' },
  { keyword: 'enebyberg', hoodId: 'danderyd' },
  { keyword: 'frescati', hoodId: 'bergshamra' },
  { keyword: 'universitetet', hoodId: 'bergshamra' },
  { keyword: 'su', hoodId: 'bergshamra' },
  { keyword: 'ulriksdal', hoodId: 'sollentuna' },
  { keyword: 'hagaparken', hoodId: 'bergshamra' },
  { keyword: 'roslags nasby', hoodId: 'taby' },
  { keyword: 'nasbypark', hoodId: 'taby' },
  { keyword: 'arninge', hoodId: 'taby' },
  { keyword: 'roslagsbanan', hoodId: 'taby' },
  { keyword: 'helenelund', hoodId: 'helenelund' },
  { keyword: 'haggvik', hoodId: 'sollentuna' },
  { keyword: 'edsberg', hoodId: 'sollentuna' },
  { keyword: 'rotebro', hoodId: 'rotebro' },
  { keyword: 'norrviken', hoodId: 'sollentuna' },
  { keyword: 'tureberg', hoodId: 'sollentuna' },
  { keyword: 'vasby', hoodId: 'upplands-vasby' },
  { keyword: 'runby', hoodId: 'upplands-vasby' },
  { keyword: 'arlanda', hoodId: 'marsta' },
  { keyword: 'marsta', hoodId: 'marsta' },
  { keyword: 'rosersberg', hoodId: 'marsta' },
  { keyword: 'arlanda express', hoodId: 'norrmalm' },

  // Red South & Southwest
  { keyword: 'liljeholmskajen', hoodId: 'liljeholmen' },
  { keyword: 'marievik', hoodId: 'liljeholmen' },
  { keyword: 'arstadal', hoodId: 'liljeholmen' },
  { keyword: 'ekensberg', hoodId: 'grondal' },
  { keyword: 'vinterviken', hoodId: 'aspudden' },
  { keyword: 'kransen', hoodId: 'midsommarkransen' },
  { keyword: 'konstfack', hoodId: 'telefonplan' },
  { keyword: 'hagersten', hoodId: 'hagerstensasen' },
  { keyword: 'axelsberg', hoodId: 'ornsberg' },
  { keyword: 'langbro', hoodId: 'fruangen' },
  { keyword: 'segeltorp', hoodId: 'fruangen' },
  { keyword: 'kungens kurva', hoodId: 'skarholmen' },
  { keyword: 'heron city', hoodId: 'skarholmen' },
  { keyword: 'skhlm', hoodId: 'skarholmen' },
  { keyword: 'varby', hoodId: 'varberg' },
  { keyword: 'masmo', hoodId: 'varberg' },
  { keyword: 'fittja', hoodId: 'alby' },
  { keyword: 'hallunda', hoodId: 'norsborg' },
  { keyword: 'slagsta', hoodId: 'norsborg' },
  { keyword: 'subtopia', hoodId: 'alby' },
  { keyword: 'flemingsberg', hoodId: 'huddinge' },
  { keyword: 'stuvsta', hoodId: 'huddinge' },
  { keyword: 'trangsund', hoodId: 'huddinge' },
  { keyword: 'skogas', hoodId: 'huddinge' },
  { keyword: 'tullinge', hoodId: 'tumba' },
  { keyword: 'uttran', hoodId: 'tumba' },
  { keyword: 'hagelby', hoodId: 'tumba' },
  { keyword: 'tom tits', hoodId: 'sodertalje' },
  { keyword: 'ostertalje', hoodId: 'sodertalje' },

  // Green West & Northwest
  { keyword: 'bromma', hoodId: 'brommaplan' },
  { keyword: 'bromma blocks', hoodId: 'brommaplan' },
  { keyword: 'ulvsunda', hoodId: 'alvik' },
  { keyword: 'akeshov', hoodId: 'brommaplan' },
  { keyword: 'angby', hoodId: 'blackeberg' },
  { keyword: 'stora mossen', hoodId: 'abrahamsberg' },
  { keyword: 'islandstorget', hoodId: 'blackeberg' },
  { keyword: 'nockeby', hoodId: 'alvik' },
  { keyword: 'nockebybanan', hoodId: 'alvik' },
  { keyword: 'appelviken', hoodId: 'alvik' },
  { keyword: 'alsten', hoodId: 'alvik' },
  { keyword: 'traneberg', hoodId: 'alvik' },
  { keyword: 'minneberg', hoodId: 'alvik' },
  { keyword: 'mariehall', hoodId: 'sundbyberg' },
  { keyword: 'annendal', hoodId: 'sundbyberg' },
  { keyword: 'grimsta', hoodId: 'vallingby' },
  { keyword: 'racksta', hoodId: 'vallingby' },
  { keyword: 'johannelund', hoodId: 'vallingby' },
  { keyword: 'hasselby gard', hoodId: 'hasselby' },
  { keyword: 'hasselby strand', hoodId: 'hasselby' },
  { keyword: 'lovsta', hoodId: 'hasselby' },
  { keyword: 'riddersvik', hoodId: 'hasselby' },
  { keyword: 'barkarby', hoodId: 'jarfalla' },
  { keyword: 'jakobsberg', hoodId: 'jarfalla' },
  { keyword: 'kallhall', hoodId: 'jarfalla' },
  { keyword: 'veddesta', hoodId: 'jarfalla' },
  { keyword: 'gorvaln', hoodId: 'jarfalla' },

  // Green South & Southeast
  { keyword: 'sjostad', hoodId: 'hammarby-sjostad' },
  { keyword: 'hammarby', hoodId: 'hammarby-sjostad' },
  { keyword: 'luma', hoodId: 'hammarby-sjostad' },
  { keyword: 'henriksdal', hoodId: 'hammarby-sjostad' },
  { keyword: 'hammarbybacken', hoodId: 'hammarby-sjostad' },
  { keyword: 'arsta', hoodId: 'enskede' },
  { keyword: 'globen', hoodId: 'enskede' },
  { keyword: 'avicii arena', hoodId: 'enskede' },
  { keyword: 'tele2', hoodId: 'enskede' },
  { keyword: 'gullmarsplan', hoodId: 'enskede' },
  { keyword: 'gullmars', hoodId: 'enskede' },
  { keyword: 'johanneshov', hoodId: 'enskede' },
  { keyword: 'stureby', hoodId: 'enskede' },
  { keyword: 'svedmyra', hoodId: 'enskede' },
  { keyword: 'blasut', hoodId: 'hammarbyhojden' },
  { keyword: 'sandsborg', hoodId: 'enskede' },
  { keyword: 'tallkrogen', hoodId: 'hokarangen' },
  { keyword: 'skogskyrkogarden', hoodId: 'karrtorp' },
  { keyword: 'gubbangen', hoodId: 'hokarangen' },
  { keyword: 'bagis', hoodId: 'bagarmossen' },
  { keyword: 'nackareservatet', hoodId: 'bagarmossen' },
  { keyword: 'flaten', hoodId: 'skarpnack' },
  { keyword: 'farsta strand', hoodId: 'farsta' },
  { keyword: 'fagersjo', hoodId: 'farsta' },
  { keyword: 'bandhagen', hoodId: 'hogdalen' },
  { keyword: 'ragsved', hoodId: 'hagsatra' },
  { keyword: 'alvsjo', hoodId: 'alvsjo' },
  { keyword: 'arstaberg', hoodId: 'arstaberg' },
  { keyword: 'ormkarr', hoodId: 'hagsatra' },
  { keyword: 'solberga', hoodId: 'telefonplan' },

  // Blue Line
  { keyword: 'solna', hoodId: 'solna-centrum' },
  { keyword: 'solna strand', hoodId: 'huvudsta' },
  { keyword: 'arenastaden', hoodId: 'solna-centrum' },
  { keyword: 'strawberry arena', hoodId: 'solna-centrum' },
  { keyword: 'mall of scandinavia', hoodId: 'solna-centrum' },
  { keyword: 'mos', hoodId: 'solna-centrum' },
  { keyword: 'frosunda', hoodId: 'solna-centrum' },
  { keyword: 'hagalund', hoodId: 'solna-centrum' },
  { keyword: 'vastra', hoodId: 'vastra-skogen' },
  { keyword: 'sumpan', hoodId: 'sundbyberg' },
  { keyword: 'ursvik', hoodId: 'rissne' },
  { keyword: 'spanga', hoodId: 'spanga' },
  { keyword: 'jarva', hoodId: 'kista' },
  { keyword: 'kista galleria', hoodId: 'kista' },
  { keyword: 'akalla by', hoodId: 'akalla' },

  // East & Southeast Greater Stockholm
  { keyword: 'sickla', hoodId: 'nacka' },
  { keyword: 'nacka strand', hoodId: 'nacka' },
  { keyword: 'nacka forum', hoodId: 'nacka' },
  { keyword: 'finnboda', hoodId: 'nacka' },
  { keyword: 'kvarnholmen', hoodId: 'nacka' },
  { keyword: 'saltsjobaden', hoodId: 'nacka' },
  { keyword: 'saltsjobanan', hoodId: 'nacka' },
  { keyword: 'orminge', hoodId: 'nacka' },
  { keyword: 'alta', hoodId: 'tyreso' },
  { keyword: 'fisksatra', hoodId: 'nacka' },
  { keyword: 'torsvik', hoodId: 'lidingo' },
  { keyword: 'larsberg', hoodId: 'lidingo' },
  { keyword: 'dalenum', hoodId: 'lidingo' },
  { keyword: 'gashaga', hoodId: 'lidingo' },
  { keyword: 'millesgarden', hoodId: 'lidingo' },
  { keyword: 'lidingobanan', hoodId: 'lidingo' },
  { keyword: 'sticklinge', hoodId: 'lidingo' },
  { keyword: 'bollmora', hoodId: 'tyreso' },
  { keyword: 'tyresta', hoodId: 'tyreso' },
  { keyword: 'trollbacken', hoodId: 'tyreso' },
  { keyword: 'handen', hoodId: 'haninge' },
  { keyword: 'vega', hoodId: 'vega' },
  { keyword: 'brandbergen', hoodId: 'haninge' },
  { keyword: 'jordbro', hoodId: 'jordbro' },
  { keyword: 'vasterhaninge', hoodId: 'vasterhaninge' },
  { keyword: 'nynashamn', hoodId: 'nynashamn' },
  { keyword: 'osmo', hoodId: 'nynashamn' },
  { keyword: 'trangsund', hoodId: 'trangsund' },
  { keyword: 'skogas', hoodId: 'skogas' },
  { keyword: 'stuvsta', hoodId: 'stuvsta' },
  { keyword: 'flemingsberg', hoodId: 'flemingsberg' },
  { keyword: 'tullinge', hoodId: 'tullinge' },
  { keyword: 'ronninge', hoodId: 'ronninge' },
  { keyword: 'barkarby', hoodId: 'barkarby' },
  { keyword: 'kungsangen', hoodId: 'kungsangen' },
  { keyword: 'bro', hoodId: 'bro' },
  { keyword: 'vendelso', hoodId: 'haninge' },
  { keyword: 'dalaro', hoodId: 'haninge' },
  { keyword: 'port 73', hoodId: 'haninge' },
];

export const STATION_SYNONYMS: Array<{ keyword: string; stationId: string }> = [
  { keyword: 't centralen', stationId: 't-centralen' },
  { keyword: 'tcentralen', stationId: 't-centralen' },
  { keyword: 'centralen', stationId: 't-centralen' },
  { keyword: 'centralstationen', stationId: 't-centralen' },
  { keyword: 'stockholm central', stationId: 't-centralen' },
  { keyword: 'stockholm city', stationId: 't-centralen' },
  { keyword: 'old town', stationId: 'gamla-stan' },
  { keyword: 'kungsan', stationId: 'kungstradgarden' },
  { keyword: 'st eriksplan', stationId: 'st-eriksplan' },
  { keyword: 'sankt eriksplan', stationId: 'st-eriksplan' },
  { keyword: 'kth', stationId: 'tekniska-hogskolan' },
  { keyword: 'tekniska', stationId: 'tekniska-hogskolan' },
  { keyword: 'su', stationId: 'universitetet' },
  { keyword: 'medis', stationId: 'medborgarplatsen' },
  { keyword: 'gullmars', stationId: 'gullmarsplan' },
  { keyword: 'fridhem', stationId: 'fridhemsplan' },
  { keyword: 'ostermalm', stationId: 'ostermalmstorg' },
  { keyword: 'sumpan', stationId: 'sundbybergs-centrum' },
  { keyword: 'sundbyberg', stationId: 'sundbybergs-centrum' },
  { keyword: 'morby', stationId: 'morby-centrum' },
  { keyword: 'solna c', stationId: 'solna-centrum' },
  { keyword: 'skhlm', stationId: 'skarholmen' },
  { keyword: 'malarhojden', stationId: 'malartorp' },
];

const STATION_NAME_BY_ID = new Map(METRO_STATIONS.map((s) => [s.id, foldDiacritics(s.name)]));

/**
 * Checks whether a neighborhood matches a user search query ignoring diacritics,
 * supporting ASCII digraphs (ae/oe/aa), transit station names, and common aliases.
 */
export function matchesSuburbSearch(
  hood: Neighborhood,
  rawQuery: string,
  corridorSv?: string
): boolean {
  const variants = expandQueryVariants(rawQuery);
  if (variants.length === 0) return true;

  const haystackParts = [
    hood.name,
    hood.id,
    hood.municipality,
    hood.corridor,
    corridorSv ?? '',
    hood.vibe,
    hood.shopping,
    ...hood.servingStations,
  ].map(foldDiacritics);

  const servingStationFolded = new Set(hood.servingStations.map(foldDiacritics));

  for (const q of variants) {
    if (haystackParts.some((part) => part.includes(q))) {
      return true;
    }

    for (const alias of SUBURB_ALIASES) {
      if (alias.hoodId === hood.id && (alias.keyword.includes(q) || q.includes(alias.keyword))) {
        return true;
      }
    }

    for (const syn of STATION_SYNONYMS) {
      const stationName = STATION_NAME_BY_ID.get(syn.stationId);
      if (
        stationName &&
        servingStationFolded.has(stationName) &&
        (syn.keyword.includes(q) || (q.length >= 3 && q.includes(syn.keyword)))
      ) {
        return true;
      }
    }
  }

  return false;
}
