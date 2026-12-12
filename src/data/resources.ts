import type { ResourceLink } from '../types';

export const RENTAL_SITES: ResourceLink[] = [
  {
    name: 'Qasa (incl. Blocket Bostad)',
    url: 'https://qasa.se/en/find-home?minMonthlyCost=20000&maxMonthlyCost=40000',
    category: 'rental',
    tag: 'Second-hand (EN)',
    description: 'Sweden’s largest English-friendly sublet platform (Blocket Bostad merged into Qasa) with deposit protection.',
  },
  {
    name: 'Samtrygg',
    url: 'https://www.samtrygg.se/RentalObject/NewSearch?place=Stockholm%2C+Sverige&lat=59.3293&lng=18.0686',
    category: 'rental',
    tag: 'Second-hand (EN)',
    description: 'Verified second-hand rentals with safe viewing process and monthly rent guarantee.',
  },
  {
    name: 'Bostadsförmedlingen i Stockholm',
    url: 'https://bostad.stockholm.se/en/',
    category: 'rental',
    tag: 'First-hand queue (EN)',
    description: 'Official municipal housing queue for long-term first-hand contracts in Stockholm.',
  },
  {
    name: 'HomeQ',
    url: 'https://www.homeq.se/en',
    category: 'rental',
    tag: 'First-hand (EN)',
    description: 'Marketplace for private landlords offering first-hand contracts across Stockholm.',
  },
  {
    name: 'Wåhlin Fastigheter',
    url: 'https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fwahlinfastigheter.se%2F',
    category: 'rental',
    tag: 'First-hand (EN)',
    description: 'Private Stockholm landlord releasing first-hand apartments via short daily application windows.',
  },
  {
    name: 'Residensportalen',
    url: 'https://www.residensportalen.com/',
    category: 'rental',
    tag: 'Expat & Corporate (EN)',
    description: 'Curated apartments, villas, and townhouses for international relocations in Stockholm.',
  },
  {
    name: 'Renthia',
    url: 'https://renthia.com/',
    category: 'rental',
    tag: 'Expat & Furnished (EN)',
    description: 'Furnished and unfurnished Stockholm rentals tailored to newcomers moving to Sweden.',
  },
  {
    name: 'Hemnet',
    url: 'https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fwww.hemnet.se%2F',
    category: 'rental',
    tag: 'Area Research (EN)',
    description: 'Sweden’s main property sales portal — great for checking building photos and neighborhood feel.',
  },
];

export const OFFICIAL_CITATIONS: ResourceLink[] = [
  {
    name: 'SL — Stockholm Public Transport (EN)',
    url: 'https://sl.se/en',
    category: 'citation',
    tag: 'Transit',
    description: 'Official English timetables and live journey planner for Stockholm Tunnelbana, buses, and commuter rail.',
  },
  {
    name: 'City of Stockholm — Trygghetsmätningen Safety Survey (EN)',
    url: 'https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fstart.stockholm%2Fom-stockholms-stad%2Fstockholmarnas-fokus%2Ftrygghet%2Ftrygghetsmatningen%2F',
    category: 'citation',
    tag: 'Safety Survey',
    description: 'Stockholm City’s official district-level resident safety survey (auto-translated to English) used to ground area safety ratings.',
  },
  {
    name: 'Swedish Police — Vulnerable Areas Report (EN)',
    url: 'https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fpolisen.se%2Fom-polisen%2Fpolisens-arbete%2Futsatta-omraden%2F',
    category: 'citation',
    tag: 'Official Police List',
    description: 'Official Swedish Police situational reports on vulnerable areas in Polisregion Stockholm (English translation).',
  },
  {
    name: 'Swedish Police — Official English Portal',
    url: 'https://polisen.se/en/',
    category: 'citation',
    tag: 'Police Portal',
    description: 'Official English website of the Swedish Police Authority.',
  },
  {
    name: 'Brå — Swedish National Council for Crime Prevention (EN)',
    url: 'https://bra.se/english',
    category: 'citation',
    tag: 'National Stats',
    description: 'Official English Swedish Crime Survey (NTU) and municipal statistics, including towns outside Stockholms stad.',
  },
  {
    name: 'OpenStreetMap & Overpass API',
    url: 'https://www.openstreetmap.org/',
    category: 'citation',
    tag: 'Map & POIs',
    description: 'Free open map tiles and place data powering ICA, Hemköp, Coop, gyms, salons, parks, schools, and lifestyle layers.',
  },
];
