import type { MetroEdge, MetroStation, OfficeLocation } from '../types';

export const CENTRALEN_DESTINATION: OfficeLocation = {
  name: 'Centralen',
  address: 'T-Centralen, Centralplan 15, 111 20 Stockholm',
  lat: 59.331,
  lng: 18.0593,
  isDefault: true,
};

export const METRO_STATIONS: MetroStation[] = [
  // Shared central interchanges
  { id: 't-centralen', name: 'T-Centralen', lat: 59.331, lng: 18.0593, lines: ['red', 'green', 'blue'], branches: ['T10', 'T11', 'T13', 'T14', 'T17', 'T18', 'T19'], isInterchange: true },
  { id: 'gamla-stan', name: 'Gamla stan', lat: 59.3232, lng: 18.0675, lines: ['red', 'green'], branches: ['T13', 'T14', 'T17', 'T18', 'T19'], isInterchange: true },
  { id: 'slussen', name: 'Slussen', lat: 59.3194, lng: 18.0721, lines: ['red', 'green'], branches: ['T13', 'T14', 'T17', 'T18', 'T19'], isInterchange: true },

  // Red Line North — Trunk + T13 (Ropsten) & T14 (Mörby centrum)
  { id: 'ostermalmstorg', name: 'Östermalmstorg', lat: 59.3349, lng: 18.074, lines: ['red'], branches: ['T13', 'T14'] },
  { id: 'karlaplan', name: 'Karlaplan', lat: 59.3389, lng: 18.0908, lines: ['red'], branches: ['T13'] },
  { id: 'gardet', name: 'Gärdet', lat: 59.3472, lng: 18.0987, lines: ['red'], branches: ['T13'] },
  { id: 'ropsten', name: 'Ropsten', lat: 59.3574, lng: 18.1021, lines: ['red'], branches: ['T13'] },
  { id: 'stadion', name: 'Stadion', lat: 59.3429, lng: 18.0815, lines: ['red'], branches: ['T14'] },
  { id: 'tekniska-hogskolan', name: 'Tekniska högskolan', lat: 59.3457, lng: 18.0717, lines: ['red'], branches: ['T14'] },
  { id: 'universitetet', name: 'Universitetet', lat: 59.3656, lng: 18.0548, lines: ['red'], branches: ['T14'] },
  { id: 'bergshamra', name: 'Bergshamra', lat: 59.3814, lng: 18.0365, lines: ['red'], branches: ['T14'] },
  { id: 'danderyds-sjukhus', name: 'Danderyds sjukhus', lat: 59.3924, lng: 18.0414, lines: ['red'], branches: ['T14'] },
  { id: 'morby-centrum', name: 'Mörby centrum', lat: 59.3987, lng: 18.0363, lines: ['red'], branches: ['T14'] },

  // Red Line South — Trunk + T13 (Norsborg) & T14 (Fruängen)
  { id: 'mariatorget', name: 'Mariatorget', lat: 59.3169, lng: 18.0631, lines: ['red'], branches: ['T13', 'T14'] },
  { id: 'zinkensdamm', name: 'Zinkensdamm', lat: 59.3177, lng: 18.05, lines: ['red'], branches: ['T13', 'T14'] },
  { id: 'hornstull', name: 'Hornstull', lat: 59.3158, lng: 18.0341, lines: ['red'], branches: ['T13', 'T14'] },
  { id: 'liljeholmen', name: 'Liljeholmen', lat: 59.3108, lng: 18.023, lines: ['red'], branches: ['T13', 'T14'] },
  { id: 'midsommarkransen', name: 'Midsommarkransen', lat: 59.3019, lng: 18.012, lines: ['red'], branches: ['T14'] },
  { id: 'telefonplan', name: 'Telefonplan', lat: 59.2983, lng: 17.9972, lines: ['red'], branches: ['T14'] },
  { id: 'hagerstensasen', name: 'Hägerstensåsen', lat: 59.2954, lng: 17.979, lines: ['red'], branches: ['T14'] },
  { id: 'vastertorp', name: 'Västertorp', lat: 59.2911, lng: 17.9668, lines: ['red'], branches: ['T14'] },
  { id: 'fruangen', name: 'Fruängen', lat: 59.286, lng: 17.9647, lines: ['red'], branches: ['T14'] },
  { id: 'aspudden', name: 'Aspudden', lat: 59.3065, lng: 18.0014, lines: ['red'], branches: ['T13'] },
  { id: 'ornsberg', name: 'Örnsberg', lat: 59.3055, lng: 17.9892, lines: ['red'], branches: ['T13'] },
  { id: 'axelsberg', name: 'Axelsberg', lat: 59.3043, lng: 17.9748, lines: ['red'], branches: ['T13'] },
  { id: 'malartorp', name: 'Mälarhöjden', lat: 59.3009, lng: 17.9573, lines: ['red'], branches: ['T13'] },
  { id: 'bredang', name: 'Bredäng', lat: 59.2947, lng: 17.934, lines: ['red'], branches: ['T13'] },
  { id: 'satra', name: 'Sätra', lat: 59.2852, lng: 17.921, lines: ['red'], branches: ['T13'] },
  { id: 'skarholmen', name: 'Skärholmen', lat: 59.2771, lng: 17.907, lines: ['red'], branches: ['T13'] },
  { id: 'varberg', name: 'Vårberg', lat: 59.2758, lng: 17.8897, lines: ['red'], branches: ['T13'] },
  { id: 'varby-gard', name: 'Vårby gård', lat: 59.2647, lng: 17.8842, lines: ['red'], branches: ['T13'] },
  { id: 'masmo', name: 'Masmo', lat: 59.2496, lng: 17.8802, lines: ['red'], branches: ['T13'] },
  { id: 'fittja', name: 'Fittja', lat: 59.2475, lng: 17.861, lines: ['red'], branches: ['T13'] },
  { id: 'alby', name: 'Alby', lat: 59.2393, lng: 17.845, lines: ['red'], branches: ['T13'] },
  { id: 'hallunda', name: 'Hallunda', lat: 59.2432, lng: 17.8253, lines: ['red'], branches: ['T13'] },
  { id: 'norsborg', name: 'Norsborg', lat: 59.2437, lng: 17.8139, lines: ['red'], branches: ['T13'] },

  // Green Line West — T17, T18, T19
  { id: 'hotorget', name: 'Hötorget', lat: 59.3355, lng: 18.0634, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'radmansgatan', name: 'Rådmansgatan', lat: 59.3404, lng: 18.0587, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'odenplan', name: 'Odenplan', lat: 59.3429, lng: 18.0497, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'st-eriksplan', name: 'S:t Eriksplan', lat: 59.3397, lng: 18.037, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'fridhemsplan', name: 'Fridhemsplan', lat: 59.3322, lng: 18.0294, lines: ['green', 'blue'], branches: ['T10', 'T11', 'T17', 'T18', 'T19'], isInterchange: true },
  { id: 'thorildsplan', name: 'Thorildsplan', lat: 59.3315, lng: 18.0155, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'kristineberg', name: 'Kristineberg', lat: 59.3326, lng: 18.0033, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'alvik', name: 'Alvik', lat: 59.3335, lng: 17.9802, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'stora-mossen', name: 'Stora mossen', lat: 59.3345, lng: 17.9661, lines: ['green'], branches: ['T17', 'T19'] },
  { id: 'abrahamsberg', name: 'Abrahamsberg', lat: 59.3366, lng: 17.9532, lines: ['green'], branches: ['T17', 'T19'] },
  { id: 'brommaplan', name: 'Brommaplan', lat: 59.3384, lng: 17.9394, lines: ['green'], branches: ['T17', 'T19'] },
  { id: 'akeshov', name: 'Åkeshov', lat: 59.342, lng: 17.9248, lines: ['green'], branches: ['T17', 'T19'] },
  { id: 'angbyplan', name: 'Ängbyplan', lat: 59.342, lng: 17.9073, lines: ['green'], branches: ['T19'] },
  { id: 'islandstorget', name: 'Islandstorget', lat: 59.3458, lng: 17.8942, lines: ['green'], branches: ['T19'] },
  { id: 'blackeberg', name: 'Blackeberg', lat: 59.3484, lng: 17.8829, lines: ['green'], branches: ['T19'] },
  { id: 'racksta', name: 'Råcksta', lat: 59.3547, lng: 17.8818, lines: ['green'], branches: ['T19'] },
  { id: 'vallingby', name: 'Vällingby', lat: 59.3633, lng: 17.8721, lines: ['green'], branches: ['T19'] },
  { id: 'johannelund', name: 'Johannelund', lat: 59.3678, lng: 17.8576, lines: ['green'], branches: ['T19'] },
  { id: 'hasselby-gard', name: 'Hässelby gård', lat: 59.367, lng: 17.8439, lines: ['green'], branches: ['T19'] },
  { id: 'hasselby-strand', name: 'Hässelby strand', lat: 59.3613, lng: 17.8325, lines: ['green'], branches: ['T19'] },

  // Green Line South — Trunk + T17 (Skarpnäck), T18 (Farsta strand), T19 (Hagsätra)
  { id: 'medborgarplatsen', name: 'Medborgarplatsen', lat: 59.3143, lng: 18.0736, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'skanstull', name: 'Skanstull', lat: 59.3079, lng: 18.0762, lines: ['green'], branches: ['T17', 'T18', 'T19'] },
  { id: 'gullmarsplan', name: 'Gullmarsplan', lat: 59.2989, lng: 18.081, lines: ['green'], branches: ['T17', 'T18', 'T19'] },

  // T17 Skarpnäck
  { id: 'skarmarbrink', name: 'Skärmarbrink', lat: 59.2954, lng: 18.0906, lines: ['green'], branches: ['T17', 'T18'] },
  { id: 'hammarbyhojden', name: 'Hammarbyhöjden', lat: 59.2949, lng: 18.1045, lines: ['green'], branches: ['T17'] },
  { id: 'bjorkhagen', name: 'Björkhagen', lat: 59.2911, lng: 18.1155, lines: ['green'], branches: ['T17'] },
  { id: 'karrtorp', name: 'Kärrtorp', lat: 59.2845, lng: 18.1145, lines: ['green'], branches: ['T17'] },
  { id: 'bagarmossen', name: 'Bagarmossen', lat: 59.2762, lng: 18.1314, lines: ['green'], branches: ['T17'] },
  { id: 'skarpnack', name: 'Skarpnäck', lat: 59.2666, lng: 18.1333, lines: ['green'], branches: ['T17'] },

  // T18 Farsta strand
  { id: 'blasut', name: 'Blåsut', lat: 59.2903, lng: 18.0912, lines: ['green'], branches: ['T18'] },
  { id: 'sandsborg', name: 'Sandsborg', lat: 59.2848, lng: 18.0924, lines: ['green'], branches: ['T18'] },
  { id: 'skogskyrkogarden', name: 'Skogskyrkogården', lat: 59.2782, lng: 18.0956, lines: ['green'], branches: ['T18'] },
  { id: 'tallkrogen', name: 'Tallkrogen', lat: 59.2712, lng: 18.0858, lines: ['green'], branches: ['T18'] },
  { id: 'gubbangen', name: 'Gubbängen', lat: 59.2627, lng: 18.0823, lines: ['green'], branches: ['T18'] },
  { id: 'hokarangen', name: 'Hökarängen', lat: 59.2579, lng: 18.0825, lines: ['green'], branches: ['T18'] },
  { id: 'farsta', name: 'Farsta', lat: 59.2435, lng: 18.0933, lines: ['green'], branches: ['T18'] },
  { id: 'farsta-strand', name: 'Farsta strand', lat: 59.2352, lng: 18.1016, lines: ['green'], branches: ['T18'] },

  // T19 Hagsätra
  { id: 'globen', name: 'Globen', lat: 59.2941, lng: 18.0779, lines: ['green'], branches: ['T19'] },
  { id: 'enskede-gard', name: 'Enskede gård', lat: 59.2894, lng: 18.0702, lines: ['green'], branches: ['T19'] },
  { id: 'sockenplan', name: 'Sockenplan', lat: 59.2831, lng: 18.0704, lines: ['green'], branches: ['T19'] },
  { id: 'svedmyra', name: 'Svedmyra', lat: 59.2776, lng: 18.0672, lines: ['green'], branches: ['T19'] },
  { id: 'stureby', name: 'Stureby', lat: 59.2747, lng: 18.0556, lines: ['green'], branches: ['T19'] },
  { id: 'bandhagen', name: 'Bandhagen', lat: 59.2704, lng: 18.0495, lines: ['green'], branches: ['T19'] },
  { id: 'hogdalen', name: 'Högdalen', lat: 59.2633, lng: 18.0424, lines: ['green'], branches: ['T19'] },
  { id: 'ragsved', name: 'Rågsved', lat: 59.2564, lng: 18.0285, lines: ['green'], branches: ['T19'] },
  { id: 'hagsatra', name: 'Hagsätra', lat: 59.2627, lng: 18.0127, lines: ['green'], branches: ['T19'] },

  // Blue Line Trunk — T10 (Hjulsta) & T11 (Akalla)
  { id: 'kungstradgarden', name: 'Kungsträdgården', lat: 59.3307, lng: 18.0731, lines: ['blue'], branches: ['T10', 'T11'] },
  { id: 'radhuset', name: 'Rådhuset', lat: 59.3303, lng: 18.0419, lines: ['blue'], branches: ['T10', 'T11'] },
  { id: 'stadshagen', name: 'Stadshagen', lat: 59.3372, lng: 18.0174, lines: ['blue'], branches: ['T10', 'T11'] },
  { id: 'vastra-skogen', name: 'Västra skogen', lat: 59.3474, lng: 18.0038, lines: ['blue'], branches: ['T10', 'T11'], isInterchange: true },

  // Blue T10 Hjulsta
  { id: 'huvudsta', name: 'Huvudsta', lat: 59.3496, lng: 17.9856, lines: ['blue'], branches: ['T10'] },
  { id: 'solna-strand', name: 'Solna strand', lat: 59.3543, lng: 17.9739, lines: ['blue'], branches: ['T10'] },
  { id: 'sundbybergs-centrum', name: 'Sundbybergs centrum', lat: 59.3607, lng: 17.9718, lines: ['blue'], branches: ['T10'] },
  { id: 'duvbo', name: 'Duvbo', lat: 59.3676, lng: 17.9647, lines: ['blue'], branches: ['T10'] },
  { id: 'rissne', name: 'Rissne', lat: 59.3759, lng: 17.9398, lines: ['blue'], branches: ['T10'] },
  { id: 'rinkeby', name: 'Rinkeby', lat: 59.3881, lng: 17.9286, lines: ['blue'], branches: ['T10'] },
  { id: 'tensta', name: 'Tensta', lat: 59.3944, lng: 17.9012, lines: ['blue'], branches: ['T10'] },
  { id: 'hjulsta', name: 'Hjulsta', lat: 59.3965, lng: 17.8878, lines: ['blue'], branches: ['T10'] },

  // Blue T11 Akalla
  { id: 'solna-centrum', name: 'Solna centrum', lat: 59.3587, lng: 17.9989, lines: ['blue'], branches: ['T11'] },
  { id: 'nackrosen', name: 'Näckrosen', lat: 59.3665, lng: 17.9832, lines: ['blue'], branches: ['T11'] },
  { id: 'hallonbergen', name: 'Hallonbergen', lat: 59.3754, lng: 17.9693, lines: ['blue'], branches: ['T11'] },
  { id: 'kista', name: 'Kista', lat: 59.4029, lng: 17.9424, lines: ['blue'], branches: ['T11'] },
  { id: 'husby', name: 'Husby', lat: 59.4094, lng: 17.9268, lines: ['blue'], branches: ['T11'] },
  { id: 'akalla', name: 'Akalla', lat: 59.4148, lng: 17.9129, lines: ['blue'], branches: ['T11'] },
];

export const METRO_STATION_MAP: Record<string, MetroStation> = Object.fromEntries(
  METRO_STATIONS.map((s) => [s.id, s])
);

export const RED_LINE_BRANCHES: string[][] = [
  ['ropsten', 'gardet', 'karlaplan', 'ostermalmstorg', 't-centralen', 'gamla-stan', 'slussen', 'mariatorget', 'zinkensdamm', 'hornstull', 'liljeholmen'],
  ['morby-centrum', 'danderyds-sjukhus', 'bergshamra', 'universitetet', 'tekniska-hogskolan', 'stadion', 'ostermalmstorg'],
  ['liljeholmen', 'midsommarkransen', 'telefonplan', 'hagerstensasen', 'vastertorp', 'fruangen'],
  ['liljeholmen', 'aspudden', 'ornsberg', 'axelsberg', 'malartorp', 'bredang', 'satra', 'skarholmen', 'varberg', 'varby-gard', 'masmo', 'fittja', 'alby', 'hallunda', 'norsborg'],
];

export const GREEN_LINE_BRANCHES: string[][] = [
  ['hasselby-strand', 'hasselby-gard', 'johannelund', 'vallingby', 'racksta', 'blackeberg', 'islandstorget', 'angbyplan', 'akeshov', 'brommaplan', 'abrahamsberg', 'stora-mossen', 'alvik', 'kristineberg', 'thorildsplan', 'fridhemsplan', 'st-eriksplan', 'odenplan', 'radmansgatan', 'hotorget', 't-centralen', 'gamla-stan', 'slussen', 'medborgarplatsen', 'skanstull', 'gullmarsplan'],
  ['gullmarsplan', 'skarmarbrink', 'hammarbyhojden', 'bjorkhagen', 'karrtorp', 'bagarmossen', 'skarpnack'],
  ['skarmarbrink', 'blasut', 'sandsborg', 'skogskyrkogarden', 'tallkrogen', 'gubbangen', 'hokarangen', 'farsta', 'farsta-strand'],
  ['gullmarsplan', 'globen', 'enskede-gard', 'sockenplan', 'svedmyra', 'stureby', 'bandhagen', 'hogdalen', 'ragsved', 'hagsatra'],
];

export const BLUE_LINE_BRANCHES: string[][] = [
  ['kungstradgarden', 't-centralen', 'radhuset', 'fridhemsplan', 'stadshagen', 'vastra-skogen', 'huvudsta', 'solna-strand', 'sundbybergs-centrum', 'duvbo', 'rissne', 'rinkeby', 'tensta', 'hjulsta'],
  ['vastra-skogen', 'solna-centrum', 'nackrosen', 'hallonbergen', 'kista', 'husby', 'akalla'],
];

// Adjacent station ride times in minutes (derived from SL Tunnelbana timetables)
export const METRO_EDGES: MetroEdge[] = [
  // Red Line Trunk & North
  { from: 't-centralen', to: 'ostermalmstorg', line: 'red', minutes: 2 },
  { from: 'ostermalmstorg', to: 'karlaplan', line: 'red', minutes: 2 },
  { from: 'karlaplan', to: 'gardet', line: 'red', minutes: 2 },
  { from: 'gardet', to: 'ropsten', line: 'red', minutes: 2 },
  { from: 'ostermalmstorg', to: 'stadion', line: 'red', minutes: 2 },
  { from: 'stadion', to: 'tekniska-hogskolan', line: 'red', minutes: 2 },
  { from: 'tekniska-hogskolan', to: 'universitetet', line: 'red', minutes: 3 },
  { from: 'universitetet', to: 'bergshamra', line: 'red', minutes: 2 },
  { from: 'bergshamra', to: 'danderyds-sjukhus', line: 'red', minutes: 2 },
  { from: 'danderyds-sjukhus', to: 'morby-centrum', line: 'red', minutes: 2 },

  // Red Line Central & South
  { from: 't-centralen', to: 'gamla-stan', line: 'red', minutes: 2 },
  { from: 'gamla-stan', to: 'slussen', line: 'red', minutes: 1 },
  { from: 'slussen', to: 'mariatorget', line: 'red', minutes: 2 },
  { from: 'mariatorget', to: 'zinkensdamm', line: 'red', minutes: 1 },
  { from: 'zinkensdamm', to: 'hornstull', line: 'red', minutes: 2 },
  { from: 'hornstull', to: 'liljeholmen', line: 'red', minutes: 2 },

  // Red T14 Fruängen
  { from: 'liljeholmen', to: 'midsommarkransen', line: 'red', minutes: 2 },
  { from: 'midsommarkransen', to: 'telefonplan', line: 'red', minutes: 2 },
  { from: 'telefonplan', to: 'hagerstensasen', line: 'red', minutes: 2 },
  { from: 'hagerstensasen', to: 'vastertorp', line: 'red', minutes: 2 },
  { from: 'vastertorp', to: 'fruangen', line: 'red', minutes: 2 },

  // Red T13 Norsborg
  { from: 'liljeholmen', to: 'aspudden', line: 'red', minutes: 2 },
  { from: 'aspudden', to: 'ornsberg', line: 'red', minutes: 2 },
  { from: 'ornsberg', to: 'axelsberg', line: 'red', minutes: 2 },
  { from: 'axelsberg', to: 'malartorp', line: 'red', minutes: 2 },
  { from: 'malartorp', to: 'bredang', line: 'red', minutes: 2 },
  { from: 'bredang', to: 'satra', line: 'red', minutes: 2 },
  { from: 'satra', to: 'skarholmen', line: 'red', minutes: 2 },
  { from: 'skarholmen', to: 'varberg', line: 'red', minutes: 2 },
  { from: 'varberg', to: 'varby-gard', line: 'red', minutes: 2 },
  { from: 'varby-gard', to: 'masmo', line: 'red', minutes: 2 },
  { from: 'masmo', to: 'fittja', line: 'red', minutes: 2 },
  { from: 'fittja', to: 'alby', line: 'red', minutes: 2 },
  { from: 'alby', to: 'hallunda', line: 'red', minutes: 2 },
  { from: 'hallunda', to: 'norsborg', line: 'red', minutes: 2 },

  // Green Line West
  { from: 't-centralen', to: 'hotorget', line: 'green', minutes: 1 },
  { from: 'hotorget', to: 'radmansgatan', line: 'green', minutes: 2 },
  { from: 'radmansgatan', to: 'odenplan', line: 'green', minutes: 2 },
  { from: 'odenplan', to: 'st-eriksplan', line: 'green', minutes: 2 },
  { from: 'st-eriksplan', to: 'fridhemsplan', line: 'green', minutes: 2 },
  { from: 'fridhemsplan', to: 'thorildsplan', line: 'green', minutes: 2 },
  { from: 'thorildsplan', to: 'kristineberg', line: 'green', minutes: 1 },
  { from: 'kristineberg', to: 'alvik', line: 'green', minutes: 2 },
  { from: 'alvik', to: 'stora-mossen', line: 'green', minutes: 2 },
  { from: 'stora-mossen', to: 'abrahamsberg', line: 'green', minutes: 2 },
  { from: 'abrahamsberg', to: 'brommaplan', line: 'green', minutes: 2 },
  { from: 'brommaplan', to: 'akeshov', line: 'green', minutes: 2 },
  { from: 'akeshov', to: 'angbyplan', line: 'green', minutes: 2 },
  { from: 'angbyplan', to: 'islandstorget', line: 'green', minutes: 2 },
  { from: 'islandstorget', to: 'blackeberg', line: 'green', minutes: 2 },
  { from: 'blackeberg', to: 'racksta', line: 'green', minutes: 2 },
  { from: 'racksta', to: 'vallingby', line: 'green', minutes: 2 },
  { from: 'vallingby', to: 'johannelund', line: 'green', minutes: 2 },
  { from: 'johannelund', to: 'hasselby-gard', line: 'green', minutes: 2 },
  { from: 'hasselby-gard', to: 'hasselby-strand', line: 'green', minutes: 2 },

  // Green Line Central & South
  { from: 't-centralen', to: 'gamla-stan', line: 'green', minutes: 2 },
  { from: 'gamla-stan', to: 'slussen', line: 'green', minutes: 1 },
  { from: 'slussen', to: 'medborgarplatsen', line: 'green', minutes: 2 },
  { from: 'medborgarplatsen', to: 'skanstull', line: 'green', minutes: 2 },
  { from: 'skanstull', to: 'gullmarsplan', line: 'green', minutes: 2 },

  // Green T17 Skarpnäck
  { from: 'gullmarsplan', to: 'skarmarbrink', line: 'green', minutes: 2 },
  { from: 'skarmarbrink', to: 'hammarbyhojden', line: 'green', minutes: 2 },
  { from: 'hammarbyhojden', to: 'bjorkhagen', line: 'green', minutes: 2 },
  { from: 'bjorkhagen', to: 'karrtorp', line: 'green', minutes: 2 },
  { from: 'karrtorp', to: 'bagarmossen', line: 'green', minutes: 2 },
  { from: 'bagarmossen', to: 'skarpnack', line: 'green', minutes: 2 },

  // Green T18 Farsta strand
  { from: 'skarmarbrink', to: 'blasut', line: 'green', minutes: 2 },
  { from: 'blasut', to: 'sandsborg', line: 'green', minutes: 2 },
  { from: 'sandsborg', to: 'skogskyrkogarden', line: 'green', minutes: 2 },
  { from: 'skogskyrkogarden', to: 'tallkrogen', line: 'green', minutes: 2 },
  { from: 'tallkrogen', to: 'gubbangen', line: 'green', minutes: 2 },
  { from: 'gubbangen', to: 'hokarangen', line: 'green', minutes: 2 },
  { from: 'hokarangen', to: 'farsta', line: 'green', minutes: 2 },
  { from: 'farsta', to: 'farsta-strand', line: 'green', minutes: 2 },

  // Green T19 Hagsätra
  { from: 'gullmarsplan', to: 'globen', line: 'green', minutes: 2 },
  { from: 'globen', to: 'enskede-gard', line: 'green', minutes: 2 },
  { from: 'enskede-gard', to: 'sockenplan', line: 'green', minutes: 2 },
  { from: 'sockenplan', to: 'svedmyra', line: 'green', minutes: 2 },
  { from: 'svedmyra', to: 'stureby', line: 'green', minutes: 2 },
  { from: 'stureby', to: 'bandhagen', line: 'green', minutes: 2 },
  { from: 'bandhagen', to: 'hogdalen', line: 'green', minutes: 2 },
  { from: 'hogdalen', to: 'ragsved', line: 'green', minutes: 2 },
  { from: 'ragsved', to: 'hagsatra', line: 'green', minutes: 2 },

  // Blue Line Trunk (T10 & T11)
  { from: 'kungstradgarden', to: 't-centralen', line: 'blue', minutes: 2 },
  { from: 't-centralen', to: 'radhuset', line: 'blue', minutes: 2 },
  { from: 'radhuset', to: 'fridhemsplan', line: 'blue', minutes: 2 },
  { from: 'fridhemsplan', to: 'stadshagen', line: 'blue', minutes: 2 },
  { from: 'stadshagen', to: 'vastra-skogen', line: 'blue', minutes: 2 },

  // Blue T10 Hjulsta
  { from: 'vastra-skogen', to: 'huvudsta', line: 'blue', minutes: 2 },
  { from: 'huvudsta', to: 'solna-strand', line: 'blue', minutes: 2 },
  { from: 'solna-strand', to: 'sundbybergs-centrum', line: 'blue', minutes: 2 },
  { from: 'sundbybergs-centrum', to: 'duvbo', line: 'blue', minutes: 2 },
  { from: 'duvbo', to: 'rissne', line: 'blue', minutes: 2 },
  { from: 'rissne', to: 'rinkeby', line: 'blue', minutes: 3 },
  { from: 'rinkeby', to: 'tensta', line: 'blue', minutes: 2 },
  { from: 'tensta', to: 'hjulsta', line: 'blue', minutes: 2 },

  // Blue T11 Akalla
  { from: 'vastra-skogen', to: 'solna-centrum', line: 'blue', minutes: 3 },
  { from: 'solna-centrum', to: 'nackrosen', line: 'blue', minutes: 2 },
  { from: 'nackrosen', to: 'hallonbergen', line: 'blue', minutes: 2 },
  { from: 'hallonbergen', to: 'kista', line: 'blue', minutes: 4 },
  { from: 'kista', to: 'husby', line: 'blue', minutes: 2 },
  { from: 'husby', to: 'akalla', line: 'blue', minutes: 2 },
];
