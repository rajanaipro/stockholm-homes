import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import { NEIGHBORHOODS } from '../../data/neighborhoods';
import {
  filterNeighborhoods,
  getDirectToCentralenInfo,
  getTimeBandForMinutes,
  type CentralenTimeBandId,
  type CorridorOption,
  type PoiFilterGroupId,
} from '../../lib/areaFilters';
import { AreasPanel } from '../AreasPanel';
import { SuburbFilterBar } from '../SuburbFilterBar';
import type { Neighborhood, PoiCategory } from '../../types';

vi.mock('../../lib/weather', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/weather')>();
  return {
    ...actual,
    fetchStockholmWeather: vi.fn().mockResolvedValue(null),
  };
});

function TestHarness() {
  const [search, setSearch] = useState('');
  const [selectedCorridors, setSelectedCorridors] = useState<CorridorOption[]>([]);
  const [selectedTimeBands, setSelectedTimeBands] = useState<CentralenTimeBandId[]>([]);
  const [selectedPoiGroups, setSelectedPoiGroups] = useState<PoiFilterGroupId[]>([]);
  const [selectedPoiCategories, setSelectedPoiCategories] = useState<PoiCategory[]>([]);
  const [minRentSek, setMinRentSek] = useState(20000);
  const [maxRentSek, setMaxRentSek] = useState(40000);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredAreas = filterNeighborhoods({
    search,
    selectedCorridors,
    lineFilter: 'all',
    selectedTimeBands,
    selectedPoiGroups,
    selectedPoiCategories,
    pois: FALLBACK_POIS,
    office: CENTRALEN_DESTINATION,
    maxCommuteMinutes: 30,
  });

  return (
    <div>
      <SuburbFilterBar
        search={search}
        onSearchChange={setSearch}
        selectedCorridors={selectedCorridors}
        onToggleCorridor={(c) =>
          setSelectedCorridors((prev) =>
            prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
          )
        }
        onClearCorridors={() => setSelectedCorridors([])}
        selectedTimeBands={selectedTimeBands}
        onToggleTimeBand={(b) =>
          setSelectedTimeBands((prev) =>
            prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
          )
        }
        onClearTimeBands={() => setSelectedTimeBands([])}
        selectedPoiGroups={selectedPoiGroups}
        onTogglePoiGroup={(id) =>
          setSelectedPoiGroups((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
          )
        }
        onClearPoiGroups={() => setSelectedPoiGroups([])}
        selectedPoiCategories={selectedPoiCategories}
        onTogglePoiCategory={(cat) =>
          setSelectedPoiCategories((prev) =>
            prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
          )
        }
        onClearPoiCategories={() => setSelectedPoiCategories([])}
        minRentSek={minRentSek}
        maxRentSek={maxRentSek}
        onRentRangeChange={(min, max) => {
          setMinRentSek(min);
          setMaxRentSek(max);
        }}
      />
      <AreasPanel
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        minRentSek={minRentSek}
        maxRentSek={maxRentSek}
        pois={FALLBACK_POIS}
        selectedNeighborhoodIds={selectedIds}
        totalCount={NEIGHBORHOODS.length}
        filteredAreas={filteredAreas}
        onToggleNeighborhood={(hood: Neighborhood, source?: 'card' | 'compass') => {
          const nextIds = selectedIds.includes(hood.id)
            ? selectedIds.filter((id) => id !== hood.id)
            : [...selectedIds, hood.id];
          setSelectedIds(nextIds);
          if (source === 'compass') {
            const selectedHoods = NEIGHBORHOODS.filter((h) => nextIds.includes(h.id));
            if (selectedHoods.length >= 2) {
              setSelectedCorridors(Array.from(new Set(selectedHoods.map((h) => h.corridor))));
              setSelectedTimeBands(
                Array.from(
                  new Set(
                    selectedHoods.map((h) =>
                      getTimeBandForMinutes(getDirectToCentralenInfo(h).totalMinutes)
                    )
                  )
                )
              );
            }
          }
        }}
        onSelectAllNeighborhoods={(ids) => setSelectedIds(ids)}
        onClearSelectedNeighborhoods={() => setSelectedIds([])}
      />
    </div>
  );
}

describe('SuburbFilterBar + AreasPanel', () => {
  it('filters by multi-select Transit corridors & Time bands to T-Centralen, shows fixed selection count pane, and lists adjacent suburbs', { timeout: 30000 }, () => {
    render(<TestHarness />);

    expect(screen.getByRole('region', { name: 'Suburb filters' })).toBeInTheDocument();
    expect(screen.getByText(/Transit:/i)).toBeInTheDocument();
    expect(screen.getByText(`${NEIGHBORHOODS.length} areas`)).toBeInTheDocument();
    expect(screen.getAllByText('Adjacent suburbs').length).toBe(NEIGHBORHOODS.length);

    // Multi-select corridors (Blue Line + Inner City) AND multi-select time bands (<=10m + 11-15m)
    fireEvent.click(screen.getByRole('button', { name: 'Filter by transit' }));
    fireEvent.click(screen.getByLabelText('Blue Line'));
    fireEvent.click(screen.getByLabelText('Inner City'));
    fireEvent.click(screen.getByRole('button', { name: 'Filter by time to T-Centralen' }));
    fireEvent.click(screen.getByLabelText('≤10m'));
    fireEvent.click(screen.getByLabelText('11–15m'));
    expect(screen.getByRole('heading', { name: 'Kungsholmen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vasastan' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Akalla' })).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(`/ ${NEIGHBORHOODS.length} areas`))).toBeInTheDocument();

    // Select all filtered areas and verify focused count + Clear button in fixed pane
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    expect(screen.getByText(/focused/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/focused/i)).not.toBeInTheDocument();

    // Multi-select POI filter: Grocery + Mall (across all corridors & all times)
    fireEvent.click(screen.getByRole('button', { name: 'Clear times' }));
    fireEvent.click(screen.getByRole('button', { name: 'Filter by transit' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Select transit' })).getByRole('button', {
        name: 'Clear',
      })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Filter by POI categories' }));
    fireEvent.click(screen.getByLabelText('Grocery'));
    fireEvent.click(screen.getByLabelText('Mall'));
    expect(screen.getByRole('heading', { name: 'Liljeholmen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kista' })).toBeInTheDocument();

    // Category-level Amenities filter: ICA + Gyms
    fireEvent.click(screen.getByRole('button', { name: 'Clear POIs' }));
    fireEvent.click(screen.getByRole('button', { name: 'Filter by amenity categories' }));
    fireEvent.click(screen.getByLabelText('ICA'));
    fireEvent.click(screen.getByLabelText('Gyms'));
    expect(screen.getByRole('heading', { name: 'Vasastan' })).toBeInTheDocument();

    // Expandable Rentals & Social section links
    fireEvent.click(screen.getAllByRole('button', { name: /Rentals/i })[0]);
    expect(screen.getAllByRole('link', { name: /Qasa/i }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /Social/i })[0]);
    const instagramLinks = screen.getAllByRole('link', { name: /Instagram/i });
    const youtubeLinks = screen.getAllByRole('link', { name: /YouTube/i });
    expect(instagramLinks.length).toBeGreaterThan(0);
    expect(youtubeLinks.length).toBeGreaterThan(0);
    expect(instagramLinks[0].getAttribute('href')).toMatch(
      /^https:\/\/www\.instagram\.com\/explore\/search\/keyword\/\?q=/
    );
    expect(youtubeLinks[0].getAttribute('href')).toMatch(/^https:\/\/www\.youtube\.com\/results\?search_query=/);

    // Compass multi-select syncs top Transit corridors & To T-Centralen filters
    fireEvent.click(screen.getByRole('button', { name: 'Clear amenities' }));
    fireEvent.click(screen.getByTitle('Toggle Vasastan'));
    fireEvent.click(screen.getAllByTitle(/^Toggle Kungsholmen \(/)[0]);
    expect(screen.getByRole('button', { name: 'Filter by transit' })).toHaveTextContent(
      'Inner City'
    );
    expect(screen.getByRole('button', { name: 'Filter by time to T-Centralen' })).not.toHaveTextContent(
      'Any time'
    );
  });
});
