import type { SvContentPack } from '../../types';
import { NEIGHBORHOOD_EXTRAS_SV } from './neighborhoodExtrasSv';
import { NEIGHBORHOODS_SV } from './neighborhoodsSv';
import { OFFICIAL_CITATIONS_SV, RENTAL_SITES_SV } from './resourcesSv';
import { STATION_DETAILS_SV } from './stationDetailsSv';

export const SV_CONTENT_PACK: SvContentPack = {
  neighborhoods: NEIGHBORHOODS_SV,
  neighborhoodExtras: NEIGHBORHOOD_EXTRAS_SV,
  stationDetails: STATION_DETAILS_SV,
  rentalSites: RENTAL_SITES_SV,
  officialCitations: OFFICIAL_CITATIONS_SV,
};
