export interface FlybyTierStats {
  total: number;
  built: number;
  skipped: number;
}

export interface FlybyBuildStats {
  generatedAt: string;
  totalSuburbs: number;
  builtCount: number;
  skippedCount: number;
  skippedIds: string[];
  byTier: {
    high: FlybyTierStats;
    'above-average': FlybyTierStats;
    mixed: FlybyTierStats;
  };
  totalBuildings: number;
  totalTrees: number;
  totalRawBytes: number;
  totalGzipBytes: number;
}

export const AVAILABLE_3D_FLYBY_IDS: ReadonlySet<string> = new Set([
  "vasastan",
  "gamla-stan",
  "kungsholmen",
  "ostermalm",
  "hornstull",
  "gardet",
  "hjorthagen",
  "danderyd",
  "liljeholmen",
  "grondal",
  "aspudden",
  "midsommarkransen",
  "telefonplan",
  "hagerstensasen",
  "ornsberg",
  "malarhojden",
  "kristineberg",
  "fredhall",
  "alvik",
  "abrahamsberg",
  "brommaplan",
  "blackeberg",
  "hammarby-sjostad",
  "stadshagen",
  "rasunda",
  "duvbo",
  "bagarmossen",
  "nacka",
  "lidingo",
  "taby",
  "arstaberg",
  "alvsjo",
  "stuvsta",
  "tullinge",
  "ronninge",
  "helenelund",
  "spanga",
  "norrmalm",
  "sodermalm",
  "bergshamra",
  "vastertorp",
  "fruangen",
  "hammarbyhojden",
  "bjorkhagen",
  "karrtorp",
  "vastra-skogen",
  "huvudsta",
  "solna-centrum",
  "sundbyberg",
  "hallonbergen",
  "kista",
  "akalla",
  "satra",
  "vallingby",
  "hasselby",
  "skarpnack",
  "hogdalen",
  "sollentuna",
  "huddinge",
  "jarfalla",
  "haninge",
  "upplands-vasby",
  "tumba",
  "trangsund",
  "vasterhaninge",
  "nynashamn",
  "rotebro",
  "barkarby",
  "kungsangen",
  "bro",
  "hokarangen",
  "farsta",
  "rissne",
  "rinkeby",
  "tensta",
  "husby",
  "bredang",
  "skarholmen",
  "varberg",
  "alby",
  "norsborg",
  "hagsatra",
  "hjulsta",
  "sodertalje",
  "flemingsberg",
  "skogas",
  "jordbro",
  "marsta"
]);

export const FLYBY_BUILD_STATS: FlybyBuildStats = {
  "generatedAt": "2026-12-14T10:19:08.415Z",
  "totalSuburbs": 91,
  "builtCount": 88,
  "skippedCount": 3,
  "skippedIds": [
    "enskede",
    "tyreso",
    "vega"
  ],
  "byTier": {
    "high": {
      "total": 40,
      "built": 37,
      "skipped": 3
    },
    "above-average": {
      "total": 33,
      "built": 33,
      "skipped": 0
    },
    "mixed": {
      "total": 18,
      "built": 18,
      "skipped": 0
    }
  },
  "totalBuildings": 122501,
  "totalTrees": 11421,
  "totalRawBytes": 24630763,
  "totalGzipBytes": 4833922
};
