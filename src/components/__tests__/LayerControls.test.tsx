import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { LayerControls } from '../LayerControls';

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
