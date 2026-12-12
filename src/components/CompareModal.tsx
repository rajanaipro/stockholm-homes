import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, X } from 'lucide-react';
import { buildGoogleMapsTransitUrl, computeCommute } from '../lib/commute';
import { findNeighborhoodForPoint } from '../lib/geo';
import { findNearestPoi } from '../lib/overpass';
import { sanitizeHttpUrl } from '../lib/shortlist';
import type { OfficeLocation, PoiItem, SavedHome } from '../types';

export interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  homes: SavedHome[];
  office: OfficeLocation;
  maxCommuteMinutes: number;
  pois: PoiItem[];
}

export function CompareModal({
  isOpen,
  onClose,
  homes,
  office,
  maxCommuteMinutes,
  pois,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[88vh] overflow-auto rounded-2xl border p-5 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <h2 id="compare-modal-title" className="text-lg font-bold">Side-by-Side Home Comparison</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Commute target: {maxCommuteMinutes} min to {office.name}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                aria-label="Close comparison"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                    <th className="py-2.5 pr-4 font-semibold" style={{ color: 'var(--text-muted)' }}>
                      Metric
                    </th>
                    {homes.map((h) => (
                      <th key={h.id} className="py-2.5 px-3 font-bold text-sm min-w-[190px]">
                        <div>{h.title}</div>
                        <div className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                          {h.address}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Rent &amp; SEK/sqm
                    </td>
                    {homes.map((h) => {
                      const perSqm =
                        h.rentSek && h.sizeSqm ? Math.round(h.rentSek / h.sizeSqm) : null;
                      return (
                        <td key={h.id} className="py-2.5 px-3 tabular-nums font-semibold">
                          {h.rentSek ? `${h.rentSek.toLocaleString()} SEK/mo` : '—'}
                          {perSqm && (
                            <span className="block text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                              {perSqm} SEK/sqm
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Size &amp; Type
                    </td>
                    {homes.map((h) => (
                      <td key={h.id} className="py-2.5 px-3 tabular-nums">
                        {h.sizeSqm ? `${h.sizeSqm} sqm` : '—'}
                        {h.rooms ? ` • ${h.rooms} rm` : ''}
                        <span className="block text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {h.propertyType} ({h.contractType})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Total Commute
                    </td>
                    {homes.map((h) => {
                      const c = computeCommute(h, office, maxCommuteMinutes);
                      return (
                        <td key={h.id} className="py-2.5 px-3 tabular-nums">
                          <span
                            className="font-bold"
                            style={{ color: c.withinLimit ? 'var(--sl-green)' : 'var(--warning)' }}
                          >
                            {c.totalMinutes} min total
                          </span>
                          <div className="text-[11px] space-y-0.5 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {c.isDirectWalk ? (
                              <div>Direct walk to {office.name}</div>
                            ) : (
                              <>
                                <div>Home → {c.originStation?.name}: {c.walkToStationMinutes}m walk</div>
                                <div>T-bana → {c.destStation?.name}: {c.trainMinutes}m</div>
                                <div>{c.destStation?.name} → Office: {c.walkFromStationMinutes}m walk</div>
                              </>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Nearest ICA
                    </td>
                    {homes.map((h) => {
                      const p = findNearestPoi(h, pois, 'ica');
                      return (
                        <td key={h.id} className="py-2.5 px-3 tabular-nums">
                          {p ? `${p.poi.name} (${Math.round(p.distanceKm * 1000)}m)` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Nearest Gym
                    </td>
                    {homes.map((h) => {
                      const p = findNearestPoi(h, pois, 'gym');
                      return (
                        <td key={h.id} className="py-2.5 px-3 tabular-nums">
                          {p ? `${p.poi.name} (${Math.round(p.distanceKm * 1000)}m)` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Nearest Salon
                    </td>
                    {homes.map((h) => {
                      const p = findNearestPoi(h, pois, 'salon');
                      return (
                        <td key={h.id} className="py-2.5 px-3 tabular-nums">
                          {p ? `${p.poi.name} (${Math.round(p.distanceKm * 1000)}m)` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Area Safety
                    </td>
                    {homes.map((h) => {
                      const hood = findNeighborhoodForPoint(h);
                      return (
                        <td key={h.id} className="py-2.5 px-3">
                          {hood ? (
                            <div className="space-y-1">
                              <div className="font-semibold">{hood.safetyLabel}</div>
                              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                {hood.name}
                              </div>
                              <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                                <strong>Rationale:</strong> {hood.safetyNote}
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {hood.citations.map((c) => (
                                  <a
                                    key={c.url}
                                    href={c.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] underline"
                                    style={{ color: 'var(--accent)' }}
                                  >
                                    {c.label}
                                  </a>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1" style={{ color: 'var(--text-muted)' }}>
                              <div>No curated guide</div>
                              <div className="flex gap-2">
                                <a
                                  href="https://translate.google.com/translate?sl=sv&tl=en&u=https%3A%2F%2Fpolisen.se%2Fom-polisen%2Fpolisens-arbete%2Futsatta-omraden%2F"
                                  target="_blank"
                                  rel="noreferrer"
                                  className="underline"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  Swedish Police (EN)
                                </a>
                                <a
                                  href="https://bra.se/english"
                                  target="_blank"
                                  rel="noreferrer"
                                  className="underline"
                                  style={{ color: 'var(--accent)' }}
                                >
                                  Brå (EN)
                                </a>
                              </div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Status &amp; Notes
                    </td>
                    {homes.map((h) => (
                      <td key={h.id} className="py-2.5 px-3">
                        <div className="font-semibold">{h.status}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          {h.notes || '—'}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium" style={{ color: 'var(--text-muted)' }}>
                      Links
                    </td>
                    {homes.map((h) => (
                      <td key={h.id} className="py-2.5 px-3 space-x-3">
                        {sanitizeHttpUrl(h.url) && (
                          <a
                            href={sanitizeHttpUrl(h.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline"
                            style={{ color: 'var(--accent)' }}
                          >
                            {h.sourceSite} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <a
                          href={buildGoogleMapsTransitUrl(h, office)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Google Maps <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
