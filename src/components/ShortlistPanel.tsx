import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Car,
  CheckSquare,
  ChevronDown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  TrainFront,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { buildGoogleMapsTransitUrl, computeCommute } from '../lib/commute';
import { buildGoogleMapsDrivingUrl, estimateStockholmDriving } from '../lib/driving';
import { getSafetyTierLabel } from '../lib/areaFilters';
import { findNeighborhoodForPoint } from '../lib/geo';
import { extractPropertyListing, hasExtractedFeatures } from '../lib/listingExtractor';
import { findNearestPoi } from '../lib/overpass';
import {
  buildGoogleStreetViewUrl,
  buildShortlistPrintHtml,
  detectListingSource,
  exportShortlistCsv,
  exportShortlistTsv,
  geocodeStockholmAddress,
  getHomeDisplayName,
  resolveTransitLinkOrigin,
  sanitizeHttpUrl,
} from '../lib/shortlist';
import {
  computeCommuteWeatherDelay,
  computeDrivingWeatherDelay,
  getSeasonalCommuteTip,
} from '../lib/weather';
import type {
  ContractType,
  ExtractionMethod,
  FurnishingStatus,
  HomeStatus,
  LatLng,
  ListingMode,
  LiveStockholmWeather,
  LocationSource,
  OfficeLocation,
  PoiItem,
  PropertyType,
  SafetyTier,
  SavedHome,
} from '../types';

export interface ShortlistPanelProps {
  homes: SavedHome[];
  office: OfficeLocation;
  maxCommuteMinutes: number;
  pois: PoiItem[];
  selectedHomeIds: string[];
  compareIds: string[];
  onAddHome: (home: SavedHome) => void;
  onUpdateHome: (home: SavedHome) => void;
  onDeleteHome: (id: string) => void;
  onSelectHome: (id: string) => void;
  onSelectAllHomes?: () => void;
  onClearSelectedHomes?: () => void;
  onToggleCompare: (id: string) => void;
  onOpenCompare: () => void;
  onClearSamples: () => void;
  onLoadSamples: () => void;
  onShare: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onStartPickHome: () => void;
  isPickingHome: boolean;
  pickedCoords: LatLng | null;
  onClearPickedCoords: () => void;
  liveWeather?: LiveStockholmWeather | null;
  onNotify?: (msg: string) => void;
  onOpenSuburbCard?: (neighborhoodId: string) => void;
}

const STATUSES: HomeStatus[] = [
  'New',
  'Applied',
  'Viewing',
  'Favorite',
  'Passed',
  'Not available',
];
const PROPERTY_TYPES: PropertyType[] = ['Apartment', 'Townhouse', 'House', 'Room'];
const CONTRACT_TYPES: ContractType[] = ['Second-hand', 'First-hand', 'Owned', 'Unknown'];

function getSafetyBadgeStyle(tier: SafetyTier): { bg: string; fg: string } {
  if (tier === 'high') {
    return { bg: 'rgba(23, 157, 77, 0.14)', fg: 'var(--sl-green)' };
  }
  if (tier === 'above-average') {
    return { bg: 'var(--accent-soft)', fg: 'var(--accent)' };
  }
  return { bg: 'var(--warning-soft)', fg: 'var(--warning)' };
}

function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(blobUrl);
}

function CardInlineEditor({
  customName,
  notes,
  nameLabel,
  namePlaceholder,
  notesLabel,
  notesPlaceholder,
  saveLabel,
  savedLabel,
  onSave,
}: {
  customName: string;
  notes: string;
  nameLabel: string;
  namePlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  saveLabel: string;
  savedLabel: string;
  onSave: (next: { customName?: string; notes: string }) => void;
}) {
  const [nameDraft, setNameDraft] = useState(customName);
  const [notesDraft, setNotesDraft] = useState(notes);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setNameDraft(customName);
  }, [customName]);

  useEffect(() => {
    setNotesDraft(notes);
  }, [notes]);

  const isDirty = nameDraft.trim() !== customName.trim() || notesDraft !== notes;

  function commitSave() {
    onSave({
      customName: nameDraft.trim() || undefined,
      notes: notesDraft,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  }

  return (
    <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
      <div className="space-y-1">
        <label className="text-[10px] font-medium uppercase tracking-wide block" style={{ color: 'var(--text-muted)' }}>
          {nameLabel}
        </label>
        <input
          type="text"
          value={nameDraft}
          onChange={(e) => {
            setNameDraft(e.target.value);
            if (justSaved) setJustSaved(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isDirty) {
              e.preventDefault();
              commitSave();
            }
          }}
          placeholder={namePlaceholder}
          className="w-full rounded-lg border px-2 py-1 text-xs"
          style={{
            backgroundColor: 'var(--bg-app)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[10px] font-medium uppercase tracking-wide block" style={{ color: 'var(--text-muted)' }}>
          {notesLabel}
        </label>
        <textarea
          rows={2}
          value={notesDraft}
          onChange={(e) => {
            setNotesDraft(e.target.value);
            if (justSaved) setJustSaved(false);
          }}
          placeholder={notesPlaceholder}
          className="w-full rounded-lg border px-2 py-1 text-xs leading-relaxed resize-y"
          style={{
            backgroundColor: 'var(--bg-app)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!isDirty}
          onClick={commitSave}
          className="rounded-md px-2.5 py-1 text-[11px] font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          style={{
            backgroundColor: isDirty ? 'var(--accent)' : 'var(--bg-muted)',
            borderColor: isDirty ? 'var(--accent)' : 'var(--border-subtle)',
            color: isDirty ? '#ffffff' : 'var(--text-secondary)',
          }}
        >
          {justSaved && !isDirty ? savedLabel : saveLabel}
        </button>
      </div>
    </div>
  );
}

export function ShortlistPanel({
  homes,
  office,
  maxCommuteMinutes,
  pois,
  selectedHomeIds,
  compareIds,
  onAddHome,
  onUpdateHome,
  onDeleteHome,
  onSelectHome,
  onSelectAllHomes,
  onClearSelectedHomes,
  onToggleCompare: _onToggleCompare,
  onOpenCompare,
  onClearSamples,
  onLoadSamples,
  onShare,
  onExportJson,
  onImportJson,
  onStartPickHome,
  isPickingHome,
  pickedCoords,
  onClearPickedCoords,
  liveWeather = null,
  onNotify,
  onOpenSuburbCard,
}: ShortlistPanelProps) {
  const { lang, localizeNeighborhood, t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const [url, setUrl] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [hasExtracted, setHasExtracted] = useState(false);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [extractionSource, setExtractionSource] = useState<ExtractionMethod>('manual');
  const [extractionWarning, setExtractionWarning] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [listingMode, setListingMode] = useState<ListingMode>('rent');
  const [rentSek, setRentSek] = useState('');
  const [askingPriceSek, setAskingPriceSek] = useState('');
  const [sizeSqm, setSizeSqm] = useState('');
  const [rooms, setRooms] = useState('');
  const [floor, setFloor] = useState('');
  const [hasElevator, setHasElevator] = useState<boolean | undefined>(undefined);
  const [hasBalcony, setHasBalcony] = useState<boolean | undefined>(undefined);
  const [hasParking, setHasParking] = useState<boolean | undefined>(undefined);
  const [parkingDetails, setParkingDetails] = useState('');
  const [furnished, setFurnished] = useState<FurnishingStatus | ''>('');
  const [moveInDate, setMoveInDate] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Apartment');
  const [contractType, setContractType] = useState<ContractType>('Second-hand');
  const [suburbId, setSuburbId] = useState<string | undefined>(undefined);
  const [municipality, setMunicipality] = useState<string | undefined>(undefined);
  const [safetyTier, setSafetyTier] = useState<SafetyTier | undefined>(undefined);
  const [locationSource, setLocationSource] = useState<LocationSource>('none');
  const [closestTransitName, setClosestTransitName] = useState('');
  const [closestTransitLat, setClosestTransitLat] = useState<number | undefined>(undefined);
  const [closestTransitLng, setClosestTransitLng] = useState<number | undefined>(undefined);
  const [extractedCoords, setExtractedCoords] = useState<LatLng | null>(null);
  const [customName, setCustomName] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [refreshingHomeId, setRefreshingHomeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasSamples = homes.some((h) => h.isSample);
  const detectedSource = detectListingSource(url);

  function resetFormState() {
    setUrl('');
    setHasExtracted(false);
    setIsEditingDetails(false);
    setExtractionSource('manual');
    setExtractionWarning(null);
    setTitle('');
    setAddress('');
    setListingMode('rent');
    setRentSek('');
    setAskingPriceSek('');
    setSizeSqm('');
    setRooms('');
    setFloor('');
    setHasElevator(undefined);
    setHasBalcony(undefined);
    setHasParking(undefined);
    setParkingDetails('');
    setFurnished('');
    setMoveInDate('');
    setPropertyType('Apartment');
    setContractType('Second-hand');
    setSuburbId(undefined);
    setMunicipality(undefined);
    setSafetyTier(undefined);
    setLocationSource('none');
    setClosestTransitName('');
    setClosestTransitLat(undefined);
    setClosestTransitLng(undefined);
    setExtractedCoords(null);
    setCustomName('');
    setNotes('');
    setFormError(null);
    onClearPickedCoords();
  }

  async function handleExtract() {
    if (!url.trim()) {
      setExtractionWarning(t('shortlist.extractEmpty'));
      setIsEditingDetails(true);
      return;
    }

    setExtracting(true);
    setFormError(null);
    setExtractionWarning(null);

    try {
      const data = await extractPropertyListing({
        url: url.trim(),
        lang,
      });

      setHasExtracted(true);
      setExtractionSource(data.extractionSource);
      setLocationSource(data.locationSource);
      if (data.title) setTitle(data.title);
      if (data.address) setAddress(data.address);
      if (data.closestTransitName) setClosestTransitName(data.closestTransitName);
      if (data.closestTransitLat !== undefined && data.closestTransitLng !== undefined) {
        setClosestTransitLat(data.closestTransitLat);
        setClosestTransitLng(data.closestTransitLng);
      }
      setListingMode(data.listingMode);
      if (data.rentSek !== undefined && Number.isFinite(data.rentSek)) {
        setRentSek(String(data.rentSek));
      }
      if (data.askingPriceSek !== undefined && Number.isFinite(data.askingPriceSek)) {
        setAskingPriceSek(String(data.askingPriceSek));
      }
      if (data.sizeSqm !== undefined && Number.isFinite(data.sizeSqm)) {
        setSizeSqm(String(data.sizeSqm));
      }
      if (data.rooms !== undefined && Number.isFinite(data.rooms)) {
        setRooms(String(data.rooms));
      }
      if (data.floor) setFloor(data.floor);
      if (data.hasElevator !== undefined) setHasElevator(data.hasElevator);
      if (data.hasBalcony !== undefined) setHasBalcony(data.hasBalcony);
      if (data.hasParking !== undefined) setHasParking(data.hasParking);
      if (data.parkingDetails) setParkingDetails(data.parkingDetails);
      if (data.furnished) setFurnished(data.furnished);
      if (data.moveInDate) setMoveInDate(data.moveInDate);
      setPropertyType(data.propertyType);
      setContractType(data.contractType);
      setSuburbId(data.suburbId);
      setMunicipality(data.municipality);
      setSafetyTier(data.safetyTier);
      if (
        data.lat !== undefined &&
        data.lng !== undefined &&
        Number.isFinite(data.lat) &&
        Number.isFinite(data.lng)
      ) {
        setExtractedCoords({ lat: data.lat, lng: data.lng });
      }

      if (data.pageNotFound) {
        setExtractionWarning(t('shortlist.extractNotFound'));
        setIsEditingDetails(true);
      } else if (!hasExtractedFeatures(data)) {
        setExtractionWarning(
          data.pageFetchBlocked
            ? t('shortlist.extractSiteBlocked')
            : t('shortlist.extractPartialFallback')
        );
        setIsEditingDetails(true);
      } else if (data.pageFetchBlocked) {
        setExtractionWarning(t('shortlist.extractSiteBlocked'));
        setIsEditingDetails(true);
      } else {
        setIsEditingDetails(false);
      }
    } catch {
      // Graceful degradation: never crash the import flow
      setHasExtracted(false);
      setExtractionSource('manual');
      setExtractionWarning(t('shortlist.extractPartialFallback'));
      setIsEditingDetails(true);
    } finally {
      setExtracting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    let coords = pickedCoords ?? extractedCoords;
    let finalLocationSource: LocationSource = pickedCoords ? 'pin' : locationSource;
    let finalAddress = address.trim();

    if (!coords) {
      if (!finalAddress) {
        setFormError(t('shortlist.errorNoAddress'));
        setIsEditingDetails(true);
        return;
      }
      setGeocoding(true);
      try {
        const geo = await geocodeStockholmAddress(finalAddress);
        if (geo && Number.isFinite(geo.lat) && Number.isFinite(geo.lng)) {
          coords = { lat: geo.lat, lng: geo.lng };
          finalLocationSource = 'geocoded';
          if (!finalAddress) finalAddress = geo.displayName;
        }
      } catch {
        coords = null;
      } finally {
        setGeocoding(false);
      }

      if (!coords) {
        setFormError(t('shortlist.errorNotFound'));
        setIsEditingDetails(true);
        return;
      }
    }

    const locatedHood = findNeighborhoodForPoint(coords);
    const parsedRent = rentSek ? Number(rentSek) : undefined;
    const parsedAsking = askingPriceSek ? Number(askingPriceSek) : undefined;
    const parsedSize = sizeSqm ? Number(sizeSqm) : undefined;
    const parsedRooms = rooms ? Number(rooms) : undefined;

    const newHome: SavedHome = {
      id: `home-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || finalAddress || t('shortlist.defaultHomeTitle'),
      customName: customName.trim() || undefined,
      address: finalAddress || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      lat: coords.lat,
      lng: coords.lng,
      url: sanitizeHttpUrl(url),
      sourceSite: detectedSource,
      listingMode,
      suburbId: suburbId ?? locatedHood?.id,
      municipality: municipality ?? locatedHood?.municipality,
      safetyTier: safetyTier ?? locatedHood?.safetyTier,
      locationSource: finalLocationSource,
      closestTransitName: closestTransitName.trim() || undefined,
      closestTransitLat,
      closestTransitLng,
      rentSek: parsedRent !== undefined && Number.isFinite(parsedRent) && parsedRent > 0 ? parsedRent : undefined,
      askingPriceSek:
        parsedAsking !== undefined && Number.isFinite(parsedAsking) && parsedAsking > 0
          ? parsedAsking
          : undefined,
      sizeSqm: parsedSize !== undefined && Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : undefined,
      rooms: parsedRooms !== undefined && Number.isFinite(parsedRooms) && parsedRooms > 0 ? parsedRooms : undefined,
      floor: floor.trim() || undefined,
      hasElevator,
      hasBalcony,
      hasParking,
      parkingDetails: parkingDetails.trim() || undefined,
      furnished: furnished || undefined,
      moveInDate: moveInDate.trim() || undefined,
      propertyType,
      contractType,
      status: 'New',
      notes: notes.trim(),
      extractionSource: hasExtracted ? extractionSource : 'manual',
      isSample: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onAddHome(newHome);
    resetFormState();
    setShowForm(false);
  }

  async function handleExportGoogleSheets() {
    setShowExportMenu(false);
    const ctx = { office, liveWeather, lang };
    const csv = exportShortlistCsv(homes, ctx);
    downloadTextFile(csv, 'stockholm-shortlist.csv', 'text/csv;charset=utf-8;');
    try {
      const tsv = exportShortlistTsv(homes, ctx);
      await navigator.clipboard?.writeText(tsv);
    } catch {
      // Clipboard may be unavailable or denied; CSV download still succeeded
    }
    onNotify?.(t('shortlist.exportSheetsToast'));
  }

  function handleExportPdf() {
    setShowExportMenu(false);
    const html = buildShortlistPrintHtml(homes, { office, liveWeather, lang });
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (!win) {
      onNotify?.(t('shortlist.exportPdfBlocked'));
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  async function handleRefreshHome(home: SavedHome) {
    const safeUrl = sanitizeHttpUrl(home.url);
    if (!safeUrl || refreshingHomeId) return;

    setRefreshingHomeId(home.id);
    try {
      const data = await extractPropertyListing({ url: safeUrl, lang });
      if (data.pageNotFound) {
        const updatedUnavailable: SavedHome = {
          ...home,
          status: 'Not available',
          updatedAt: new Date().toISOString(),
        };
        onUpdateHome(updatedUnavailable);
        onNotify?.(t('shortlist.refreshNotFound', { title: getHomeDisplayName(home) }));
        return;
      }
      if (!hasExtractedFeatures(data)) {
        onNotify?.(
          data.pageFetchBlocked
            ? t('shortlist.extractSiteBlocked')
            : t('shortlist.refreshFailed')
        );
        return;
      }

      const keepPin = home.locationSource === 'pin';
      const nextLat =
        !keepPin && data.lat !== undefined && Number.isFinite(data.lat) ? data.lat : home.lat;
      const nextLng =
        !keepPin && data.lng !== undefined && Number.isFinite(data.lng) ? data.lng : home.lng;
      const updated: SavedHome = {
        ...home,
        title: data.title || home.title,
        address: data.address || home.address,
        lat: nextLat,
        lng: nextLng,
        locationSource: keepPin
          ? 'pin'
          : data.locationSource !== 'none'
            ? data.locationSource
            : home.locationSource,
        listingMode: data.listingMode ?? home.listingMode,
        suburbId: data.suburbId ?? home.suburbId,
        municipality: data.municipality ?? home.municipality,
        safetyTier: data.safetyTier ?? home.safetyTier,
        closestTransitName: data.closestTransitName ?? home.closestTransitName,
        closestTransitLat: data.closestTransitLat ?? home.closestTransitLat,
        closestTransitLng: data.closestTransitLng ?? home.closestTransitLng,
        rentSek: data.rentSek ?? home.rentSek,
        askingPriceSek: data.askingPriceSek ?? home.askingPriceSek,
        sizeSqm: data.sizeSqm ?? home.sizeSqm,
        rooms: data.rooms ?? home.rooms,
        floor: data.floor ?? home.floor,
        hasElevator: data.hasElevator ?? home.hasElevator,
        hasBalcony: data.hasBalcony ?? home.hasBalcony,
        hasParking: data.hasParking ?? home.hasParking,
        parkingDetails: data.parkingDetails ?? home.parkingDetails,
        furnished: data.furnished ?? home.furnished,
        energyClass: data.energyClass ?? home.energyClass,
        moveInDate: data.moveInDate ?? home.moveInDate,
        propertyType: data.propertyType ?? home.propertyType,
        contractType: data.contractType !== 'Unknown' ? data.contractType : home.contractType,
        extractionSource: data.extractionSource,
        updatedAt: new Date().toISOString(),
      };
      onUpdateHome(updated);
      onNotify?.(t('shortlist.refreshSuccess', { title: getHomeDisplayName(updated) }));
    } catch {
      onNotify?.(t('shortlist.refreshFailed'));
    } finally {
      setRefreshingHomeId(null);
    }
  }

  return (
    <div data-tour="shortlist-panel">
      {/* Frozen Action Toolbar */}
      <div
        data-testid="shortlist-action-toolbar"
        className="sticky top-0 z-20 border-b px-4 py-2.5 flex flex-wrap items-center gap-1.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          {t('shortlist.addTitle')}
        </button>

        <button
          type="button"
          disabled={Math.max(selectedHomeIds.length, compareIds.length) < 2}
          onClick={onOpenCompare}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor:
              Math.max(selectedHomeIds.length, compareIds.length) >= 2
                ? 'var(--accent-soft)'
                : 'var(--bg-muted)',
            borderColor:
              Math.max(selectedHomeIds.length, compareIds.length) >= 2
                ? 'var(--accent)'
                : 'var(--border-subtle)',
            color:
              Math.max(selectedHomeIds.length, compareIds.length) >= 2
                ? 'var(--accent)'
                : 'var(--text-secondary)',
          }}
        >
          <Scale className="w-3.5 h-3.5" />
          {t('shortlist.compareBtn', {
            count: Math.max(selectedHomeIds.length, compareIds.length),
          })}
        </button>

        {homes.length > 0 && selectedHomeIds.length < homes.length && onSelectAllHomes && (
          <button
            type="button"
            onClick={onSelectAllHomes}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {t('shortlist.selectAllOnMap')}
          </button>
        )}

        {selectedHomeIds.length > 0 && onClearSelectedHomes && (
          <button
            type="button"
            onClick={onClearSelectedHomes}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--accent)',
              color: 'var(--accent)',
            }}
          >
            {t('shortlist.clearSelection', { count: selectedHomeIds.length })}
          </button>
        )}

        <button
          type="button"
          onClick={onShare}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title={t('shortlist.shareTitle')}
        >
          <Share2 className="w-3.5 h-3.5" />
          {t('shortlist.shareBtn')}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowExportMenu((open) => !open)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: showExportMenu ? 'var(--accent)' : 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            title={t('shortlist.exportBtn')}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('shortlist.exportBtn')}</span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {showExportMenu && (
            <div
              className="absolute right-0 mt-1 w-60 rounded-xl border p-1.5 shadow-lg z-30 space-y-1"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => void handleExportGoogleSheets()}
                className="w-full text-left rounded-lg px-2.5 py-2 hover:opacity-85 cursor-pointer flex items-start gap-2"
                style={{ backgroundColor: 'var(--bg-muted)' }}
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--sl-green)' }} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t('shortlist.exportSheets')}
                  </div>
                  <div className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {t('shortlist.exportSheetsDesc')}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="w-full text-left rounded-lg px-2.5 py-2 hover:opacity-85 cursor-pointer flex items-start gap-2"
                style={{ backgroundColor: 'var(--bg-muted)' }}
              >
                <FileText className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t('shortlist.exportPdf')}
                  </div>
                  <div className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {t('shortlist.exportPdfDesc')}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu(false);
                  onExportJson();
                }}
                className="w-full text-left rounded-lg px-2.5 py-1.5 hover:opacity-85 cursor-pointer flex items-center gap-2 text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{t('shortlist.exportJson')}</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title={t('shortlist.importJsonTitle')}
        >
          <Upload className="w-3.5 h-3.5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                onImportJson(reader.result);
              }
            };
            reader.readAsText(file);
            e.target.value = '';
          }}
        />
      </div>

      <div className="p-4 space-y-3">
        {/* Sample Banner */}
      {hasSamples ? (
        <div
          className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11px] border"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            {t('shortlist.sampleBanner')}
          </span>
          <button
            type="button"
            onClick={onClearSamples}
            className="font-semibold underline shrink-0 cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            {t('shortlist.clearSamples')}
          </button>
        </div>
      ) : (
        homes.length === 0 && (
          <div
            className="rounded-xl border p-4 text-center space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('shortlist.empty')}
            </p>
            <button
              type="button"
              onClick={onLoadSamples}
              className="text-xs font-semibold underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              {t('shortlist.loadSamples')}
            </button>
          </div>
        )
      )}

      {/* Add Home Form */}
      <AnimatePresence>
        {(showForm || pickedCoords) && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="overflow-hidden rounded-xl border p-3.5 space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--accent)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                {t('shortlist.saveFormTitle')}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  resetFormState();
                }}
                className="text-xs underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('shortlist.cancelBtn')}
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium block">
                {t('shortlist.urlLabel')}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t('shortlist.urlPlaceholder')}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
              {url.trim() && (
                <p className="text-[11px]" style={{ color: 'var(--accent)' }}>
                  {t('shortlist.detectedSource', { source: detectedSource })}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={extracting}
                onClick={() => void handleExtract()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-55"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                {extracting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : hasExtracted || extractionWarning ? (
                  <RefreshCw className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {extracting
                  ? t('shortlist.extractingBtn')
                  : hasExtracted || extractionWarning
                    ? t('shortlist.retryExtractBtn')
                    : t('shortlist.extractBtn')}
              </button>

              {hasExtracted && (
                <button
                  type="button"
                  onClick={() => setIsEditingDetails((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Pencil className="w-3 h-3" />
                  {isEditingDetails ? t('shortlist.doneEditing') : t('shortlist.editDetails')}
                </button>
              )}
            </div>

            {extractionWarning && (
              <div
                className="rounded-lg px-2.5 py-1.5 text-[11px] leading-snug flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
              >
                <span>{extractionWarning}</span>
                {url.trim() && (
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={() => void handleExtract()}
                    className="inline-flex items-center gap-1 font-semibold underline shrink-0 cursor-pointer disabled:opacity-55"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {t('shortlist.retryShort')}
                  </button>
                )}
              </div>
            )}

            {/* Read-only Extracted Property Preview */}
            {hasExtracted && !isEditingDetails && (() => {
              const previewCoords = pickedCoords ?? extractedCoords;
              const previewHoodRaw =
                previewCoords && Number.isFinite(previewCoords.lat) && Number.isFinite(previewCoords.lng)
                  ? findNeighborhoodForPoint(previewCoords)
                  : undefined;
              const previewHood = previewHoodRaw ? localizeNeighborhood(previewHoodRaw) : null;
              const previewSafetyTier = previewHood?.safetyTier ?? safetyTier;
              const previewCommute =
                previewCoords && Number.isFinite(previewCoords.lat) && Number.isFinite(previewCoords.lng)
                  ? computeCommute(previewCoords, office, maxCommuteMinutes)
                  : null;
              const previewShelter =
                previewHoodRaw?.weatherCommute.stationShelter === 'Underground' ||
                previewHoodRaw?.weatherCommute.stationShelter === 'Open-Air' ||
                previewHoodRaw?.weatherCommute.stationShelter === 'Mixed'
                  ? previewHoodRaw.weatherCommute.stationShelter
                  : undefined;
              const previewCommuteDelay = previewCommute
                ? computeCommuteWeatherDelay(previewCommute.legs ?? [], liveWeather ?? null, previewShelter)
                : null;
              const previewDrive =
                previewCoords && Number.isFinite(previewCoords.lat) && Number.isFinite(previewCoords.lng)
                  ? estimateStockholmDriving(previewCoords, office)
                  : null;
              const previewDriveDelay = previewDrive
                ? computeDrivingWeatherDelay(previewDrive.driveMinutes, liveWeather ?? null)
                : null;
              const previewTransitOrigin = previewCoords
                ? resolveTransitLinkOrigin(
                    {
                      lat: previewCoords.lat,
                      lng: previewCoords.lng,
                      locationSource: pickedCoords ? 'pin' : locationSource,
                      closestTransitLat,
                      closestTransitLng,
                    },
                    previewCommute?.originStation ?? null
                  )
                : null;
              const methodLabel = t(`shortlist.method.${extractionSource}` as TranslationKey);

              return (
                <div
                  className="rounded-xl border p-2.5 space-y-2 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                      {t('shortlist.previewTitle')}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      {t('shortlist.extractedVia', { method: methodLabel })}
                    </span>
                  </div>

                  <div>
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {title.trim() || address.trim() || t('shortlist.defaultHomeTitle')}
                    </div>
                    {address.trim() && (
                      <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {address.trim()}
                        {previewHood ? ` • ${previewHood.name}` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] tabular-nums">
                    {rentSek && Number.isFinite(Number(rentSek)) && Number(rentSek) > 0 && (
                      <span className="rounded-md px-1.5 py-0.5 font-semibold" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('compare.rentPerMo', { rent: Number(rentSek).toLocaleString() })}
                      </span>
                    )}
                    {askingPriceSek && Number.isFinite(Number(askingPriceSek)) && Number(askingPriceSek) > 0 && (
                      <span className="rounded-md px-1.5 py-0.5 font-semibold" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {Number(askingPriceSek).toLocaleString()} SEK
                      </span>
                    )}
                    {sizeSqm && Number.isFinite(Number(sizeSqm)) && Number(sizeSqm) > 0 && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {sizeSqm} m²
                      </span>
                    )}
                    {rooms && Number.isFinite(Number(rooms)) && Number(rooms) > 0 && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {rooms} {t('compare.rooms', { rooms: '' }).trim()}
                      </span>
                    )}
                    {floor.trim() && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.floorLabel')}: {floor.trim()}
                      </span>
                    )}
                    {hasElevator !== undefined && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.elevatorLabel')}: {hasElevator ? t('shortlist.yes') : t('shortlist.no')}
                      </span>
                    )}
                    {hasBalcony !== undefined && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.balconyLabel')}: {hasBalcony ? t('shortlist.yes') : t('shortlist.no')}
                      </span>
                    )}
                    {(hasParking !== undefined || parkingDetails.trim()) && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.parkingLabel')}:{' '}
                        {parkingDetails.trim()
                          ? parkingDetails.trim()
                          : hasParking
                            ? t('shortlist.yes')
                            : t('shortlist.no')}
                      </span>
                    )}
                    {furnished && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t(`shortlist.furnished.${furnished}` as TranslationKey)}
                      </span>
                    )}
                    {moveInDate.trim() && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.moveInLabel')}: {moveInDate.trim()}
                      </span>
                    )}
                    {closestTransitName.trim() && (
                      <span className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-surface)' }}>
                        {t('shortlist.closestTransitLabel')}: {closestTransitName.trim()}
                      </span>
                    )}
                  </div>

                  {previewSafetyTier && (
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span
                        className="rounded-full px-2 py-0.5 font-semibold"
                        style={{
                          backgroundColor: getSafetyBadgeStyle(previewSafetyTier).bg,
                          color: getSafetyBadgeStyle(previewSafetyTier).fg,
                        }}
                      >
                        {getSafetyTierLabel(previewSafetyTier, lang)}
                      </span>
                    </div>
                  )}

                  {previewCoords && previewCommute && previewDrive && (
                    <div className="space-y-1 pt-1 border-t text-[11px]" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <TrainFront className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                          <strong>{previewCommute.totalMinutes + (previewCommuteDelay?.totalExtra ?? 0)} min</strong>
                          {(closestTransitName.trim() || previewCommute.originStation?.name)
                            ? ` (${closestTransitName.trim() || previewCommute.originStation?.name})`
                            : ''}
                        </span>
                        {previewTransitOrigin && (
                          <a
                            href={buildGoogleMapsTransitUrl(previewTransitOrigin, office, lang)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 underline font-semibold"
                            style={{ color: 'var(--accent)' }}
                          >
                            {t('shortlist.transitRoute')} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Car className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
                          <strong>{previewDrive.driveMinutes + (previewDriveDelay?.extraMinutes ?? 0)} min</strong> ({previewDrive.distanceKm} km)
                        </span>
                        <a
                          href={buildGoogleMapsDrivingUrl(previewCoords, office, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 underline font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          {t('shortlist.drivingRoute')} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      {previewHood && (
                        <p className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                          {getSeasonalCommuteTip({
                            winterTip: previewHood.weatherCommute.tip,
                            stationShelter: previewHood.weatherCommute.stationShelter,
                            stationName: previewCommute.originStation?.name ?? previewHood.name,
                            liveWeather: liveWeather ?? null,
                            lang,
                          })}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Editable Canonical Fields (shown by default before extraction, or when Edit Details is toggled) */}
            {(!hasExtracted || isEditingDetails || Boolean(pickedCoords)) && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium block">{t('shortlist.titleLabel')}</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t('shortlist.titlePlaceholder')}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-medium">{t('shortlist.addressLabel')}</label>
                    <button
                      type="button"
                      onClick={onStartPickHome}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold underline cursor-pointer"
                      style={{ color: 'var(--accent)' }}
                    >
                      <MapPin className="w-3 h-3" />
                      {isPickingHome ? t('shortlist.clickMapNow') : t('shortlist.pickOnMap')}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t('shortlist.addressPlaceholder')}
                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {pickedCoords && (
                    <p className="text-[11px] tabular-nums" style={{ color: 'var(--sl-green)' }}>
                      {t('shortlist.pinSet', {
                        lat: pickedCoords.lat.toFixed(4),
                        lng: pickedCoords.lng.toFixed(4),
                      })}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.rentLabel')}</label>
                    <input
                      type="number"
                      value={rentSek}
                      onChange={(e) => setRentSek(e.target.value)}
                      placeholder={t('shortlist.rentExample')}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.sizeLabel')}</label>
                    <input
                      type="number"
                      value={sizeSqm}
                      onChange={(e) => setSizeSqm(e.target.value)}
                      placeholder={t('shortlist.sizeExample')}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.roomsLabel')}</label>
                    <input
                      type="number"
                      step="0.5"
                      value={rooms}
                      onChange={(e) => setRooms(e.target.value)}
                      placeholder={t('shortlist.roomsExample')}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.askingPriceLabel')}</label>
                    <input
                      type="number"
                      value={askingPriceSek}
                      onChange={(e) => setAskingPriceSek(e.target.value)}
                      placeholder="3950000"
                      className="w-full rounded-lg border px-2 py-1.5 text-xs tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.floorLabel')}</label>
                    <input
                      type="text"
                      value={floor}
                      onChange={(e) => setFloor(e.target.value)}
                      placeholder="3"
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.moveInLabel')}</label>
                    <input
                      type="text"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      placeholder="2026-09-01"
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                    className="rounded-lg border px-2 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {PROPERTY_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {t(`shortlist.propertyType.${pt}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value as ContractType)}
                    className="rounded-lg border px-2 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-app)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {CONTRACT_TYPES.map((c) => (
                      <option key={c} value={c}>
                        {t(`shortlist.contractType.${c}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.furnishedLabel')}</label>
                    <select
                      value={furnished}
                      onChange={(e) => setFurnished(e.target.value as FurnishingStatus | '')}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value="">—</option>
                      <option value="furnished">{t('shortlist.furnished.furnished')}</option>
                      <option value="partly">{t('shortlist.furnished.partly')}</option>
                      <option value="unfurnished">{t('shortlist.furnished.unfurnished')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.closestTransitLabel')}</label>
                    <input
                      type="text"
                      value={closestTransitName}
                      onChange={(e) => setClosestTransitName(e.target.value)}
                      placeholder="Telefonplan"
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-0.5">{t('shortlist.parkingLabel')}</label>
                    <input
                      type="text"
                      value={parkingDetails}
                      onChange={(e) => {
                        setParkingDetails(e.target.value);
                        if (e.target.value.trim()) setHasParking(true);
                      }}
                      placeholder={t('shortlist.parkingPlaceholder')}
                      className="w-full rounded-lg border px-2 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-app)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(hasElevator)}
                      onChange={(e) => setHasElevator(e.target.checked)}
                    />
                    {t('shortlist.elevatorLabel')}
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(hasBalcony)}
                      onChange={(e) => setHasBalcony(e.target.checked)}
                    />
                    {t('shortlist.balconyLabel')}
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(hasParking)}
                      onChange={(e) => setHasParking(e.target.checked)}
                    />
                    {t('shortlist.parkingLabel')}
                  </label>
                </div>
              </div>
            )}

            {/* Always-editable Home Name (map label) & Notes */}
            <div className="space-y-1">
              <label className="text-[11px] font-medium block">{t('shortlist.customNameLabel')}</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={t('shortlist.customNamePlaceholder')}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium block">{t('shortlist.notesLabel')}</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('shortlist.notesPlaceholder')}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-app)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {formError && (
              <p className="text-xs font-medium" style={{ color: 'var(--sl-red)' }}>
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={geocoding}
              className="w-full rounded-lg py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {geocoding ? t('shortlist.locating') : t('shortlist.findOnMap')}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Saved Home Cards */}
      <div className="space-y-2.5">
        {homes.map((home) => {
          const hasValidCoords = Number.isFinite(home.lat) && Number.isFinite(home.lng);
          const commute = hasValidCoords ? computeCommute(home, office, maxCommuteMinutes) : null;
          const rawHood = hasValidCoords ? findNeighborhoodForPoint(home) : undefined;
          const hood = rawHood ? localizeNeighborhood(rawHood) : null;
          const cardSafetyTier = hood?.safetyTier ?? home.safetyTier;
          const stationShelter =
            rawHood?.weatherCommute.stationShelter === 'Underground' ||
            rawHood?.weatherCommute.stationShelter === 'Open-Air' ||
            rawHood?.weatherCommute.stationShelter === 'Mixed'
              ? rawHood.weatherCommute.stationShelter
              : undefined;
          const commuteDelay = commute
            ? computeCommuteWeatherDelay(commute.legs ?? [], liveWeather ?? null, stationShelter)
            : null;
          const adjustedTransitMin = commute
            ? commute.totalMinutes + (commuteDelay?.totalExtra ?? 0)
            : null;
          const driveInfo = hasValidCoords ? estimateStockholmDriving(home, office) : null;
          const driveDelay = driveInfo
            ? computeDrivingWeatherDelay(driveInfo.driveMinutes, liveWeather ?? null)
            : null;
          const adjustedDriveMin = driveInfo
            ? driveInfo.driveMinutes + (driveDelay?.extraMinutes ?? 0)
            : null;
          const nearestIca = hasValidCoords ? findNearestPoi(home, pois, 'ica') : null;
          const nearestGym = hasValidCoords ? findNearestPoi(home, pois, 'gym') : null;
          const nearestSalon = hasValidCoords ? findNearestPoi(home, pois, 'salon') : null;
          const isSelected = selectedHomeIds.includes(home.id);
          const isUnavailable = home.status === 'Not available';
          const displayName = getHomeDisplayName(home);
          const safeHomeUrl = sanitizeHttpUrl(home.url);

          return (
            <motion.article
              key={home.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => onSelectHome(home.id)}
              className="rounded-xl border p-3.5 space-y-2.5 cursor-pointer transition-shadow"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                boxShadow: isSelected ? 'var(--shadow-card)' : undefined,
                opacity: isUnavailable ? 0.85 : 1,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-semibold truncate">{displayName}</h3>
                    {isSelected && (
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {t('shortlist.selectedOnMap')}
                      </span>
                    )}
                    {isUnavailable && (
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: 'rgba(100, 116, 139, 0.16)', color: '#64748B' }}
                      >
                        {t('shortlist.status.Not available')}
                      </span>
                    )}
                  </div>
                  {home.customName?.trim() && home.customName.trim() !== home.title && (
                    <p className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {home.title}
                    </p>
                  )}
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {home.address} •{' '}
                    {t(`shortlist.propertyType.${home.propertyType}` as TranslationKey)} •{' '}
                    {t(`shortlist.contractType.${home.contractType}` as TranslationKey)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {safeHomeUrl && (
                    <button
                      type="button"
                      disabled={refreshingHomeId === home.id}
                      onClick={() => void handleRefreshHome(home)}
                      className="p-1 rounded hover:opacity-80 cursor-pointer disabled:opacity-50"
                      style={{ color: 'var(--text-muted)' }}
                      title={t('shortlist.refreshTitle')}
                      aria-label={t('shortlist.refreshTitle')}
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${refreshingHomeId === home.id ? 'animate-spin' : ''}`}
                      />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectHome(home.id)}
                    className="p-1 rounded hover:opacity-80 cursor-pointer"
                    style={{ color: isSelected ? 'var(--accent)' : 'var(--text-muted)' }}
                    title={t('shortlist.mapSelectTitle')}
                    aria-label={t('shortlist.mapSelectTitle')}
                  >
                    {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHome(home.id)}
                    className="p-1 rounded hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    title={t('shortlist.removeTitle')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Commute & Rent Metrics */}
              <div className="space-y-1.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {commute && adjustedTransitMin !== null && (
                    <span
                      className="rounded-full px-2 py-0.5 font-bold tabular-nums"
                      style={{
                        backgroundColor: commute.withinLimit
                          ? 'rgba(23, 157, 77, 0.14)'
                          : 'var(--warning-soft)',
                        color: commute.withinLimit ? 'var(--sl-green)' : 'var(--warning)',
                      }}
                    >
                      {t('shortlist.totalMin', { min: adjustedTransitMin })}
                    </span>
                  )}
                  {driveInfo && adjustedDriveMin !== null && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums"
                      style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
                    >
                      <Car className="w-3 h-3" />
                      {adjustedDriveMin}m ({driveInfo.distanceKm} km)
                    </span>
                  )}
                  {commute?.isWinterWalkWarning && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                      style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {t('shortlist.winterWarnShort')}
                    </span>
                  )}
                  {home.rentSek !== undefined && Number.isFinite(home.rentSek) && (
                    <span className="font-semibold tabular-nums ml-auto">
                      {t('compare.rentPerMo', { rent: home.rentSek.toLocaleString() })}
                    </span>
                  )}
                  {home.rentSek === undefined &&
                    home.askingPriceSek !== undefined &&
                    Number.isFinite(home.askingPriceSek) && (
                      <span className="font-semibold tabular-nums ml-auto">
                        {home.askingPriceSek.toLocaleString()} SEK
                      </span>
                    )}
                </div>

                {/* Canonical Property Spec Chips (gracefully omit missing fields) */}
                {(home.sizeSqm !== undefined ||
                  home.rooms !== undefined ||
                  home.floor ||
                  home.hasElevator !== undefined ||
                  home.hasBalcony !== undefined ||
                  home.hasParking !== undefined ||
                  home.parkingDetails ||
                  home.furnished ||
                  home.energyClass ||
                  home.moveInDate ||
                  home.closestTransitName) && (
                  <div className="flex flex-wrap gap-1 text-[10px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {home.sizeSqm !== undefined && Number.isFinite(home.sizeSqm) && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {home.sizeSqm} m²
                      </span>
                    )}
                    {home.rooms !== undefined && Number.isFinite(home.rooms) && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {home.rooms} {t('compare.rooms', { rooms: '' }).trim()}
                      </span>
                    )}
                    {home.floor && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.floorLabel')}: {home.floor}
                      </span>
                    )}
                    {home.hasElevator !== undefined && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.elevatorLabel')}: {home.hasElevator ? t('shortlist.yes') : t('shortlist.no')}
                      </span>
                    )}
                    {home.hasBalcony !== undefined && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.balconyLabel')}: {home.hasBalcony ? t('shortlist.yes') : t('shortlist.no')}
                      </span>
                    )}
                    {(home.hasParking !== undefined || home.parkingDetails) && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.parkingLabel')}:{' '}
                        {home.parkingDetails
                          ? home.parkingDetails
                          : home.hasParking
                            ? t('shortlist.yes')
                            : t('shortlist.no')}
                      </span>
                    )}
                    {home.furnished && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t(`shortlist.furnished.${home.furnished}` as TranslationKey)}
                      </span>
                    )}
                    {home.energyClass && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {home.energyClass}
                      </span>
                    )}
                    {home.moveInDate && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.moveInLabel')}: {home.moveInDate}
                      </span>
                    )}
                    {home.closestTransitName && (
                      <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: 'var(--bg-muted)' }}>
                        {t('shortlist.closestTransitLabel')}: {home.closestTransitName}
                      </span>
                    )}
                  </div>
                )}

                {/* Explicit Station-to-Station Commute Breakdown */}
                {commute && (
                  <div
                    className="rounded-lg px-2.5 py-1.5 tabular-nums leading-snug space-y-1"
                    style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
                  >
                    {commute.isDirectWalk ? (
                      <span>
                        {t('shortlist.directWalk', { hub: office.name })}
                        <strong>{adjustedTransitMin ?? commute.totalMinutes} min</strong>
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>
                          {t('shortlist.walkHomeStation')}
                          <strong>{commute.originStation?.name}</strong>: {commute.walkToStationMinutes}m
                        </span>
                        <span>•</span>
                        <span>
                          {t('shortlist.trainTo')}
                          <strong>{commute.destStation?.name}</strong>: {commute.trainMinutes}m
                          {commute.transferStation
                            ? t('shortlist.viaTransfer', { station: commute.transferStation.name })
                            : ''}
                        </span>
                        <span>•</span>
                        <span>
                          {t('shortlist.stationToOffice', { min: commute.walkFromStationMinutes })}
                        </span>
                      </div>
                    )}
                    {hood && (
                      <p className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                        {getSeasonalCommuteTip({
                          winterTip: hood.weatherCommute.tip,
                          stationShelter: hood.weatherCommute.stationShelter,
                          stationName: commute.originStation?.name ?? hood.name,
                          liveWeather: liveWeather ?? null,
                          lang,
                        })}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Nearest Amenities + Safety */}
              <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                <div className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{t('shortlist.ica')}</div>
                  <div className="font-medium truncate">
                    {nearestIca ? `${(nearestIca.distanceKm * 1000).toFixed(0)}m` : '—'}
                  </div>
                </div>
                <div className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{t('shortlist.gym')}</div>
                  <div className="font-medium truncate">
                    {nearestGym ? `${(nearestGym.distanceKm * 1000).toFixed(0)}m` : '—'}
                  </div>
                </div>
                <div className="rounded-lg px-2 py-1" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{t('shortlist.salon')}</div>
                  <div className="font-medium truncate">
                    {nearestSalon ? `${(nearestSalon.distanceKm * 1000).toFixed(0)}m` : '—'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                <div className="flex items-start gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  {hood ? (
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{hood.name}:</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: getSafetyBadgeStyle(hood.safetyTier).bg,
                            color: getSafetyBadgeStyle(hood.safetyTier).fg,
                          }}
                        >
                          {getSafetyTierLabel(hood.safetyTier, lang)}
                        </span>
                      </div>
                      <p className="leading-snug">
                        <strong style={{ color: 'var(--text-secondary)' }}>{t('compare.rationale')}</strong> {hood.safetyNote}
                      </p>
                      {onOpenSuburbCard && (
                        <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onOpenSuburbCard(hood.id)}
                            className="font-semibold underline cursor-pointer"
                            style={{ color: 'var(--accent)' }}
                          >
                            {t('shortlist.viewSuburbCard', { name: hood.name })}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {cardSafetyTier && (
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: getSafetyBadgeStyle(cardSafetyTier).bg,
                            color: getSafetyBadgeStyle(cardSafetyTier).fg,
                          }}
                        >
                          {getSafetyTierLabel(cardSafetyTier, lang)}
                        </span>
                      )}
                      <span>
                        {t('shortlist.noAreaGuide')}{' '}
                        <a
                          href={
                            lang === 'sv'
                              ? 'https://polisen.se/om-polisen/polisens-arbete/utsatta-omraden/'
                              : 'https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fpolisen.se%2Fom-polisen%2Fpolisens-arbete%2Futsatta-omraden%2F'
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                          style={{ color: 'var(--accent)' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {lang === 'sv' ? 'Polisen' : 'Swedish Police (EN)'}
                        </a>
                        {' / '}
                        <a
                          href={lang === 'sv' ? 'https://bra.se/' : 'https://bra.se/english'}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                          style={{ color: 'var(--accent)' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {lang === 'sv' ? 'Brå' : 'Brå (EN)'}
                        </a>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <CardInlineEditor
                customName={home.customName ?? ''}
                notes={home.notes}
                nameLabel={t('shortlist.customNameLabel')}
                namePlaceholder={t('shortlist.customNamePlaceholder')}
                notesLabel={t('shortlist.notesLabel')}
                notesPlaceholder={t('shortlist.notesPlaceholder')}
                saveLabel={t('shortlist.saveCardChanges')}
                savedLabel={t('shortlist.savedCardChanges')}
                onSave={({ customName: nextName, notes: nextNotes }) => {
                  onUpdateHome({
                    ...home,
                    customName: nextName,
                    notes: nextNotes,
                    updatedAt: new Date().toISOString(),
                  });
                  onNotify?.(t('shortlist.savedChangesToast'));
                }}
              />

              {/* Status & External Links */}
              <div
                className="pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  aria-label={t('shortlist.statusFor', { title: displayName })}
                  value={home.status}
                  onChange={(e) =>
                    onUpdateHome({
                      ...home,
                      status: e.target.value as HomeStatus,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="rounded-md border px-2 py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {t(`shortlist.status.${s}` as TranslationKey)}
                    </option>
                  ))}
                </select>

                <div className="flex flex-wrap items-center gap-3">
                  {safeHomeUrl && (
                    <a
                      href={safeHomeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {home.sourceSite} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {hasValidCoords && (() => {
                    const transitOrigin = resolveTransitLinkOrigin(home, commute?.originStation ?? null);
                    return (
                      <>
                        {transitOrigin && (
                          <a
                            href={buildGoogleMapsTransitUrl(transitOrigin, office, lang)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline"
                            style={{ color: 'var(--accent)' }}
                          >
                            {t('shortlist.transitRoute')} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <a
                          href={buildGoogleMapsDrivingUrl(home, office, lang)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold underline"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {t('shortlist.drivingRoute')} <ExternalLink className="w-3 h-3" />
                        </a>
                        <a
                          href={buildGoogleStreetViewUrl(home)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          {t('shortlist.streetView')} <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    );
                  })()}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
      </div>
    </div>
  );
}
