import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckSquare,
  Download,
  ExternalLink,
  MapPin,
  Plus,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { buildGoogleMapsTransitUrl, computeCommute } from '../lib/commute';
import { findNeighborhoodForPoint } from '../lib/geo';
import { findNearestPoi } from '../lib/overpass';
import { detectListingSource, geocodeStockholmAddress, sanitizeHttpUrl } from '../lib/shortlist';
import type {
  ContractType,
  HomeStatus,
  LatLng,
  OfficeLocation,
  PoiItem,
  PropertyType,
  SavedHome,
} from '../types';

export interface ShortlistPanelProps {
  homes: SavedHome[];
  office: OfficeLocation;
  maxCommuteMinutes: number;
  pois: PoiItem[];
  selectedHomeId: string | null;
  compareIds: string[];
  onAddHome: (home: SavedHome) => void;
  onUpdateHome: (home: SavedHome) => void;
  onDeleteHome: (id: string) => void;
  onSelectHome: (id: string) => void;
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
}

const STATUSES: HomeStatus[] = ['New', 'Applied', 'Viewing', 'Favorite', 'Passed'];
const PROPERTY_TYPES: PropertyType[] = ['Apartment', 'Townhouse', 'House'];
const CONTRACT_TYPES: ContractType[] = ['Second-hand', 'First-hand', 'Unknown'];

export function ShortlistPanel({
  homes,
  office,
  maxCommuteMinutes,
  pois,
  selectedHomeId,
  compareIds,
  onAddHome,
  onUpdateHome,
  onDeleteHome,
  onSelectHome,
  onToggleCompare,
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
}: ShortlistPanelProps) {
  const { lang, localizeNeighborhood, t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [rentSek, setRentSek] = useState('');
  const [sizeSqm, setSizeSqm] = useState('');
  const [rooms, setRooms] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Apartment');
  const [contractType, setContractType] = useState<ContractType>('Second-hand');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hasSamples = homes.some((h) => h.isSample);
  const detectedSource = detectListingSource(url);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    let coords = pickedCoords;
    let finalAddress = address.trim();

    if (!coords) {
      if (!finalAddress) {
        setFormError(t('shortlist.errorNoAddress'));
        return;
      }
      setGeocoding(true);
      const geo = await geocodeStockholmAddress(finalAddress);
      setGeocoding(false);
      if (!geo) {
        setFormError(t('shortlist.errorNotFound'));
        return;
      }
      coords = { lat: geo.lat, lng: geo.lng };
      if (!finalAddress) finalAddress = geo.displayName;
    }

    const newHome: SavedHome = {
      id: `home-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim() || finalAddress || t('shortlist.defaultHomeTitle'),
      address: finalAddress || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      lat: coords.lat,
      lng: coords.lng,
      url: sanitizeHttpUrl(url),
      sourceSite: detectedSource,
      rentSek: rentSek ? Number(rentSek) : undefined,
      sizeSqm: sizeSqm ? Number(sizeSqm) : undefined,
      rooms: rooms ? Number(rooms) : undefined,
      propertyType,
      contractType,
      status: 'New',
      notes: notes.trim(),
      isSample: false,
      createdAt: new Date().toISOString(),
    };

    onAddHome(newHome);
    setUrl('');
    setTitle('');
    setAddress('');
    setRentSek('');
    setSizeSqm('');
    setRooms('');
    setNotes('');
    onClearPickedCoords();
    setShowForm(false);
  }

  return (
    <div className="p-4 space-y-3" data-tour="shortlist-panel">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5">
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
          disabled={compareIds.length < 2}
          onClick={onOpenCompare}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          style={{
            backgroundColor: compareIds.length >= 2 ? 'var(--accent-soft)' : 'var(--bg-muted)',
            borderColor: compareIds.length >= 2 ? 'var(--accent)' : 'var(--border-subtle)',
            color: compareIds.length >= 2 ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <Scale className="w-3.5 h-3.5" />
          {t('shortlist.compareBtn', { count: compareIds.length })}
        </button>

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

        <button
          type="button"
          onClick={onExportJson}
          className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs border cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          title={t('shortlist.exportJsonTitle')}
        >
          <Download className="w-3.5 h-3.5" />
        </button>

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
                  onClearPickedCoords();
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
          const commute = computeCommute(home, office, maxCommuteMinutes);
          const rawHood = findNeighborhoodForPoint(home);
          const hood = rawHood ? localizeNeighborhood(rawHood) : null;
          const nearestIca = findNearestPoi(home, pois, 'ica');
          const nearestGym = findNearestPoi(home, pois, 'gym');
          const nearestSalon = findNearestPoi(home, pois, 'salon');
          const isCompared = compareIds.includes(home.id);
          const isSelected = home.id === selectedHomeId;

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
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold truncate">{home.title}</h3>
                  </div>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {home.address} •{' '}
                    {t(`shortlist.propertyType.${home.propertyType}` as TranslationKey)} •{' '}
                    {t(`shortlist.contractType.${home.contractType}` as TranslationKey)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(home.id)}
                    className="p-1 rounded hover:opacity-80 cursor-pointer"
                    style={{ color: isCompared ? 'var(--accent)' : 'var(--text-muted)' }}
                    title={t('shortlist.compareSelectTitle')}
                  >
                    {isCompared ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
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
                  <span
                    className="rounded-full px-2 py-0.5 font-bold tabular-nums"
                    style={{
                      backgroundColor: commute.withinLimit
                        ? 'rgba(23, 157, 77, 0.14)'
                        : 'var(--warning-soft)',
                      color: commute.withinLimit ? 'var(--sl-green)' : 'var(--warning)',
                    }}
                  >
                    {t('shortlist.totalMin', { min: commute.totalMinutes })}
                  </span>
                  {commute.isWinterWalkWarning && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                      style={{ backgroundColor: 'var(--warning-soft)', color: 'var(--warning)' }}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {t('shortlist.winterWarnShort')}
                    </span>
                  )}
                  {home.rentSek && (
                    <span className="font-semibold tabular-nums ml-auto">
                      {t('compare.rentPerMo', { rent: home.rentSek.toLocaleString() })}
                    </span>
                  )}
                </div>

                {/* Explicit Station-to-Station Commute Breakdown */}
                <div
                  className="rounded-lg px-2.5 py-1.5 tabular-nums leading-snug"
                  style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}
                >
                  {commute.isDirectWalk ? (
                    <span>
                      {t('shortlist.directWalk', { hub: office.name })}
                      <strong>{commute.totalMinutes} min</strong>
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
                </div>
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
                      <div>
                        {hood.name}: <strong style={{ color: 'var(--text-primary)' }}>{hood.safetyLabel}</strong>
                      </div>
                      <p className="leading-snug">
                        <strong style={{ color: 'var(--text-secondary)' }}>{t('compare.rationale')}</strong> {hood.safetyNote}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-0.5" onClick={(e) => e.stopPropagation()}>
                        {hood.citations.map((c) => (
                          <a
                            key={c.url}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                            style={{ color: 'var(--accent)' }}
                          >
                            {c.label}
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : (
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
                  )}
                </div>
              </div>

              {home.notes && (
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {home.notes}
                </p>
              )}

              {/* Status & External Links */}
              <div
                className="pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  aria-label={t('shortlist.statusFor', { title: home.title })}
                  value={home.status}
                  onChange={(e) =>
                    onUpdateHome({ ...home, status: e.target.value as HomeStatus })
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

                <div className="flex items-center gap-3">
                  {sanitizeHttpUrl(home.url) && (
                    <a
                      href={sanitizeHttpUrl(home.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {home.sourceSite} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <a
                    href={buildGoogleMapsTransitUrl(home, office)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    {t('shortlist.verifyRoute')} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
