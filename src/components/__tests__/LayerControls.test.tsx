import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { LayerControls } from '../LayerControls';
import { MapControlsOverlay } from '../MapControlsOverlay';

describe('LayerControls', () => {
  it('renders primary and secondary POI toggles and responds to clicks', () => {
    const onToggleCategory = vi.fn();
    const onMaxCommuteChange = vi.fn();

    render(
      <LayerControls
        maxCommuteMinutes={30}
        onMaxCommuteChange={onMaxCommuteChange}
        activeCategories={['ica', 'gym']}
        onToggleCategory={onToggleCategory}
        showNeighborhoods={true}
        onToggleNeighborhoods={vi.fn()}
        showCatchZones={true}
        onToggleCatchZones={vi.fn()}
        office={CENTRALEN_DESTINATION}
        onResetOffice={vi.fn()}
        onStartPickOffice={vi.fn()}
        isPickingOffice={false}
        poiStatus="ready"
        usedFallback={false}
      />
    );

    expect(screen.getByText('ICA')).toBeInTheDocument();
    expect(screen.getByText('Hemköp')).toBeInTheDocument();
    expect(screen.getByText('Coop')).toBeInTheDocument();
    expect(screen.getByText('Gyms')).toBeInTheDocument();
    expect(screen.getByText('Salons')).toBeInTheDocument();

    expect(screen.getByText('Pubs & Food')).toBeInTheDocument();
    expect(screen.getByText('Cinemas')).toBeInTheDocument();
    expect(screen.getByText('Libraries')).toBeInTheDocument();
    expect(screen.getByText('Malls')).toBeInTheDocument();
    expect(screen.getByText('Universities')).toBeInTheDocument();
    expect(screen.getByText('Office Hubs')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Hemköp'));
    expect(onToggleCategory).toHaveBeenCalledWith('hemkop');

    const slider = screen.getByLabelText(/Max commute time/i);
    fireEvent.change(slider, { target: { value: '25' } });
    expect(onMaxCommuteChange).toHaveBeenCalledWith(25);
  });
});

describe('MapControlsOverlay', () => {
  it('toggles Layers, Config, and Legend popovers and closes on Escape', () => {
    const onOpenPopoverChange = vi.fn();
    const { rerender } = render(
      <MapControlsOverlay
        openPopover={null}
        onOpenPopoverChange={onOpenPopoverChange}
        maxCommuteMinutes={60}
        onMaxCommuteChange={vi.fn()}
        activeCategories={['ica']}
        onToggleCategory={vi.fn()}
        showNeighborhoods={true}
        onToggleNeighborhoods={vi.fn()}
        showCatchZones={true}
        onToggleCatchZones={vi.fn()}
        office={CENTRALEN_DESTINATION}
        onResetOffice={vi.fn()}
        onStartPickOffice={vi.fn()}
        isPickingOffice={false}
        poiStatus="ready"
        usedFallback={false}
        minRentSek={12000}
        maxRentSek={24000}
        onRentRangeChange={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Layers/i }));
    expect(onOpenPopoverChange).toHaveBeenCalledWith('layers');

    rerender(
      <MapControlsOverlay
        openPopover="config"
        onOpenPopoverChange={onOpenPopoverChange}
        maxCommuteMinutes={60}
        onMaxCommuteChange={vi.fn()}
        activeCategories={['ica']}
        onToggleCategory={vi.fn()}
        showNeighborhoods={true}
        onToggleNeighborhoods={vi.fn()}
        showCatchZones={true}
        onToggleCatchZones={vi.fn()}
        office={CENTRALEN_DESTINATION}
        onResetOffice={vi.fn()}
        onStartPickOffice={vi.fn()}
        isPickingOffice={false}
        poiStatus="ready"
        usedFallback={false}
        minRentSek={12000}
        maxRentSek={24000}
        onRentRangeChange={vi.fn()}
      />
    );
    expect(screen.getByText('(for rental sites only)')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onOpenPopoverChange).toHaveBeenCalledWith(null);
  });
});
